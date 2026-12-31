package state

// Additions of the "Files" interface: the office connection and the public profile of each user.
// Both are kept in the settings table of the engine's own database.

import (
	"encoding/json"
	stderrors "errors"
	"fmt"
	"strconv"
	"strings"

	"github.com/gtsteffaniak/filebrowser/backend/internal/database/sqldb"
	"github.com/gtsteffaniak/filebrowser/backend/internal/database/users"
	"github.com/gtsteffaniak/filebrowser/backend/internal/errors"
	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
)

const (
	filesOfficeKey  = "files.office"
	filesProfileKey = "files.profile."
)

// What config.yaml says, before anything saved from the interface is applied.
var filesConfigOffice settings.OnlyOffice

// InitFilesOffice applies the connection saved from the interface, which wins over config.yaml.
func InitFilesOffice() error {
	filesConfigOffice = settings.Config.Integrations.OnlyOffice
	raw, err := sqlDb.GetSetting(filesOfficeKey)
	if stderrors.Is(err, sqldb.ErrSettingNotFound) {
		return nil
	}
	if err != nil {
		return err
	}
	var saved settings.OnlyOffice
	if err := json.Unmarshal(raw, &saved); err != nil {
		return fmt.Errorf("parse %s: %w", filesOfficeKey, err)
	}
	settings.Config.Integrations.OnlyOffice = saved
	return nil
}

// FilesOffice returns the connection in use, the one of config.yaml, and whether the first was saved from the interface.
func FilesOffice() (current, config settings.OnlyOffice, saved bool) {
	_, err := sqlDb.GetSetting(filesOfficeKey)
	return settings.Config.Integrations.OnlyOffice, filesConfigOffice, err == nil
}

// SaveFilesOffice stores and applies a connection. An empty one turns the editor off.
func SaveFilesOffice(o settings.OnlyOffice) error {
	if err := sqlDb.SaveSetting(filesOfficeKey, o); err != nil {
		return err
	}
	settings.Config.Integrations.OnlyOffice = o
	return nil
}

// ResetFilesOffice goes back to the connection of config.yaml.
func ResetFilesOffice() error {
	if _, _, saved := FilesOffice(); saved {
		if err := sqlDb.DeleteSetting(filesOfficeKey); err != nil {
			return err
		}
	}
	settings.Config.Integrations.OnlyOffice = filesConfigOffice
	return nil
}

// FilesProfile is what other people see of a user.
type FilesProfile struct {
	Name  string `json:"name,omitempty"`
	Photo string `json:"photo,omitempty"` // data: address of a small picture
}

// GetFilesProfile returns an empty profile when the user has none.
func GetFilesProfile(id uint64) (FilesProfile, error) {
	var p FilesProfile
	if sqlDb == nil {
		return p, nil
	}
	raw, err := sqlDb.GetSetting(filesProfileKey + strconv.FormatUint(id, 10))
	if stderrors.Is(err, sqldb.ErrSettingNotFound) {
		return p, nil
	}
	if err != nil {
		return p, err
	}
	return p, json.Unmarshal(raw, &p)
}

// SaveFilesProfile replaces the profile of a user.
func SaveFilesProfile(id uint64, p FilesProfile) error {
	return sqlDb.SaveSetting(filesProfileKey+strconv.FormatUint(id, 10), p)
}

// DropFilesProfile forgets the profile and the WebDAV passwords of a deleted user.
func DropFilesProfile(id uint64) {
	dropFilesDavUser(id)
	_ = sqlDb.DeleteSetting(filesProfileKey + strconv.FormatUint(id, 10)) // it may have none
}

// RenameUser changes the name a user signs in with. Share links, groups and access rules follow.
func RenameUser(id uint64, name string) error {
	if err := users.ValidateUsername(name); err != nil {
		return err
	}
	all, err := GetAllUsers()
	if err != nil {
		return err
	}
	for i := range all {
		if all[i].ID != id && strings.EqualFold(all[i].Username, name) {
			return errors.ErrExist
		}
	}
	return UpdateUser(&users.User{ID: id, FrontendUser: users.FrontendUser{Username: name}}, "", "username")
}
