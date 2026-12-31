package state

// Settings of the site made from the interface: name, accent color, theme, icon, and the WebDAV service with its passwords.

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base32"
	"encoding/hex"
	"encoding/json"
	stderrors "errors"
	"fmt"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/gtsteffaniak/filebrowser/backend/internal/database/sqldb"
	"github.com/gtsteffaniak/filebrowser/backend/internal/database/users"
	"github.com/gtsteffaniak/filebrowser/backend/internal/errors"
	"github.com/gtsteffaniak/filebrowser/backend/internal/utils"
	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
)

const (
	filesSiteKey     = "files.site"
	filesSiteIconKey = "files.site.icon"
	filesDavKey      = "files.dav"
)

// FilesSite is how the site looks. Empty fields mean "as in config.yaml".
type FilesSite struct {
	Name        string `json:"name"`
	Description string `json:"description"`
	Accent      string `json:"accent"`     // #rrggbb
	Theme       string `json:"theme"`      // light, dark, or empty: same as the device
	CustomIcon  bool   `json:"customIcon"` // a picture chosen by the administrator, not our folder
	Version     int64  `json:"version"`    // changes with each save, so that browsers fetch the icons again
}

var (
	filesMu         sync.RWMutex
	filesSite       FilesSite
	filesSiteIcon   []byte
	filesConfigName [2]string // name and description of config.yaml
)

func filesLoad(key string, to any) error {
	raw, err := sqlDb.GetSetting(key)
	if stderrors.Is(err, sqldb.ErrSettingNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	if err = json.Unmarshal(raw, to); err != nil {
		return fmt.Errorf("parse %s: %w", key, err)
	}
	return nil
}

// InitFiles reads everything the interface has saved.
func InitFiles() error {
	if err := InitFilesOffice(); err != nil {
		return err
	}
	filesMu.Lock()
	defer filesMu.Unlock()
	filesSite, filesSiteIcon, filesDav = FilesSite{}, nil, filesDavData{}
	filesConfigName = [2]string{settings.Config.Frontend.Name, settings.Config.Frontend.Description}
	if err := filesLoad(filesSiteKey, &filesSite); err != nil {
		return err
	}
	if err := filesLoad(filesSiteIconKey, &filesSiteIcon); err != nil {
		return err
	}
	if err := filesLoad(filesDavKey, &filesDav); err != nil {
		return err
	}
	filesApplyName()
	return nil
}

func filesApplyName() {
	settings.Config.Frontend.Name, settings.Config.Frontend.Description = filesConfigName[0], filesConfigName[1]
	if filesSite.Name != "" {
		settings.Config.Frontend.Name = filesSite.Name
	}
	if filesSite.Description != "" {
		settings.Config.Frontend.Description = filesSite.Description
	}
}

// GetFilesSite returns the look of the site, and its icon as PNG when one was saved.
func GetFilesSite() (FilesSite, []byte) {
	filesMu.RLock()
	defer filesMu.RUnlock()
	return filesSite, filesSiteIcon
}

// SaveFilesSite stores and applies the look of the site. A nil icon keeps the current one, an empty one removes it.
func SaveFilesSite(s FilesSite, icon []byte) error {
	filesMu.Lock()
	defer filesMu.Unlock()
	s.Version = time.Now().Unix()
	if icon != nil {
		if err := sqlDb.SaveSetting(filesSiteIconKey, icon); err != nil {
			return err
		}
		filesSiteIcon = icon
	}
	if err := sqlDb.SaveSetting(filesSiteKey, s); err != nil {
		return err
	}
	filesSite = s
	filesApplyName()
	return nil
}

/* ---- WebDAV ---- */

// FilesDavPassword lets a program open the files of a user over WebDAV, and nothing else.
type FilesDavPassword struct {
	ID       string `json:"id"`
	UserID   uint64 `json:"userId"`
	Name     string `json:"name"`
	Hash     string `json:"hash,omitempty"`   // SHA-256 of a random password: it cannot be guessed, a slow hash is not needed
	Folder   string `json:"folder,omitempty"` // inside the folder of the user; empty: everything
	ReadOnly bool   `json:"readOnly"`
	Created  int64  `json:"created"`
	Expires  int64  `json:"expires,omitempty"` // 0: never
	LastUsed int64  `json:"lastUsed,omitempty"`
}

type filesDavData struct {
	Enabled   *bool              `json:"enabled,omitempty"` // nil: as in config.yaml
	Passwords []FilesDavPassword `json:"passwords,omitempty"`
}

var filesDav filesDavData

// FilesDavEnabled tells whether WebDAV answers.
func FilesDavEnabled() bool {
	filesMu.RLock()
	defer filesMu.RUnlock()
	if filesDav.Enabled != nil {
		return *filesDav.Enabled
	}
	return !settings.Config.Http.DisableWebDAV
}

func filesDavChange(change func(*filesDavData) error) error {
	filesMu.Lock()
	defer filesMu.Unlock()
	next := filesDavData{Enabled: filesDav.Enabled, Passwords: slices.Clone(filesDav.Passwords)}
	if err := change(&next); err != nil {
		return err
	}
	if err := sqlDb.SaveSetting(filesDavKey, next); err != nil {
		return err
	}
	filesDav = next
	return nil
}

// SetFilesDav turns WebDAV on or off, without a restart. The passwords are kept.
func SetFilesDav(on bool) error {
	return filesDavChange(func(d *filesDavData) error { d.Enabled = &on; return nil })
}

// FilesDavPasswords lists the passwords of a user, or all of them for user 0, without their hash.
func FilesDavPasswords(user uint64) []FilesDavPassword {
	filesMu.RLock()
	defer filesMu.RUnlock()
	out := []FilesDavPassword{}
	for _, p := range filesDav.Passwords {
		if user == 0 || p.UserID == user {
			p.Hash = ""
			out = append(out, p)
		}
	}
	return out
}

func filesDavHash(password string) string {
	sum := sha256.Sum256([]byte(strings.ToLower(strings.NewReplacer("-", "", " ", "").Replace(password))))
	return hex.EncodeToString(sum[:])
}

// AddFilesDavPassword creates a password and returns it: it is not kept and cannot be shown again.
func AddFilesDavPassword(p FilesDavPassword) (string, error) {
	raw := make([]byte, 15)
	if _, err := rand.Read(raw); err != nil {
		return "", err
	}
	text := strings.ToLower(base32.StdEncoding.EncodeToString(raw)) // 24 characters, 120 random bits
	parts := []string{}
	for i := 0; i < len(text); i += 6 {
		parts = append(parts, text[i:i+6])
	}
	password := strings.Join(parts, "-")
	p.Hash, p.Created, p.LastUsed = filesDavHash(password), time.Now().Unix(), 0
	p.ID = p.Hash[:16]
	return password, filesDavChange(func(d *filesDavData) error { d.Passwords = append(d.Passwords, p); return nil })
}

// DeleteFilesDavPassword removes a password. User 0 may remove any of them.
func DeleteFilesDavPassword(id string, user uint64) error {
	return filesDavChange(func(d *filesDavData) error {
		n := len(d.Passwords)
		d.Passwords = slices.DeleteFunc(d.Passwords, func(p FilesDavPassword) bool { return p.ID == id && (user == 0 || p.UserID == user) })
		if len(d.Passwords) == n {
			return errors.ErrNotExist
		}
		return nil
	})
}

func dropFilesDavUser(user uint64) {
	if len(FilesDavPasswords(user)) > 0 {
		_ = filesDavChange(func(d *filesDavData) error {
			d.Passwords = slices.DeleteFunc(d.Passwords, func(p FilesDavPassword) bool { return p.UserID == user })
			return nil
		})
	}
}

// FilesDavUser finds who a WebDAV password belongs to. The user is limited to the folder of that password.
func FilesDavUser(password string) (user users.User, readOnly, ok bool) {
	hash, now := []byte(filesDavHash(password)), time.Now().Unix()
	var found FilesDavPassword
	filesMu.RLock()
	for _, p := range filesDav.Passwords {
		if subtle.ConstantTimeCompare([]byte(p.Hash), hash) == 1 {
			found = p
		}
	}
	filesMu.RUnlock()
	if found.ID == "" || (found.Expires > 0 && found.Expires < now) {
		return user, false, false
	}
	user, err := GetUserByID(found.UserID)
	if err != nil {
		return user, false, false
	}
	if found.Folder != "" {
		user.BackendScopes = slices.Clone(user.BackendScopes)
		for i := range user.BackendScopes {
			user.BackendScopes[i].Scope = utils.JoinScopedIndexPath(user.BackendScopes[i].Scope, found.Folder)
		}
	}
	if now-found.LastUsed > 600 { // written at most every ten minutes
		_ = filesDavChange(func(d *filesDavData) error {
			for i := range d.Passwords {
				if d.Passwords[i].ID == found.ID {
					d.Passwords[i].LastUsed = now
				}
			}
			return nil
		})
	}
	return user, found.ReadOnly, true
}
