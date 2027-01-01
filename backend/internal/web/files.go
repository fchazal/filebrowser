package web

// Additions of the "Files" interface: rename a user, photo and display name, office connection.

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/golang-jwt/jwt/v4"
	"github.com/gtsteffaniak/filebrowser/backend/internal/activity"
	activitydb "github.com/gtsteffaniak/filebrowser/backend/internal/database/activity"
	"github.com/gtsteffaniak/filebrowser/backend/internal/database/users"
	"github.com/gtsteffaniak/filebrowser/backend/internal/errors"
	"github.com/gtsteffaniak/filebrowser/backend/internal/state"
	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
)

func filesRoutes(api *http.ServeMux) {
	filesSiteRoutes(api)
	api.HandleFunc("GET /office/probe/{secret}", withoutUser(filesProbeHandler))
	api.HandleFunc("GET /office/users", withUser(filesOfficeUsersHandler))
	api.HandleFunc("POST /users/rename", withUser(filesRenameHandler))
	api.HandleFunc("GET /users/profiles", withUser(filesProfilesHandler))
	api.HandleFunc("PATCH /users/profile", withUser(filesProfilePatchHandler))
	api.HandleFunc("GET /settings/office", withAdmin(filesOfficeGetHandler))
	api.HandleFunc("PUT /settings/office", withAdmin(filesOfficePutHandler))
	api.HandleFunc("DELETE /settings/office", withAdmin(filesOfficeDeleteHandler))
	api.HandleFunc("POST /settings/office/test", withAdmin(filesOfficeTestHandler))
}

func filesBody(w http.ResponseWriter, r *http.Request, to any) error {
	return filesBodyMax(w, r, to, 400<<10)
}

func filesBodyMax(w http.ResponseWriter, r *http.Request, to any, most int64) error {
	return json.NewDecoder(http.MaxBytesReader(w, r.Body, most)).Decode(to)
}

// filesTarget is the account named by ?username=: oneself, or anyone for an administrator.
func filesTarget(r *http.Request, d *Context) (users.User, int, error) {
	name := r.URL.Query().Get("username")
	if d.User.Username == users.AnonymousUserName || (name != d.User.Username && !d.User.Permissions.Admin) {
		return users.User{}, http.StatusForbidden, fmt.Errorf("this is not your account")
	}
	u, err := state.GetUserByUsername(name)
	if err != nil {
		return u, http.StatusNotFound, fmt.Errorf("user not found: %s", name)
	}
	return u, 0, nil
}

func filesRenameHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	before, status, err := filesTarget(r, d)
	if err != nil {
		return status, err
	}
	var body struct {
		Username string `json:"username"`
	}
	if err = filesBody(w, r, &body); err != nil {
		return http.StatusBadRequest, err
	}
	if !d.User.Permissions.Admin && (before.LockPassword || before.DisableSettings) {
		return http.StatusForbidden, fmt.Errorf("only an administrator can change this account")
	}
	if before.LoginMethod != users.LoginMethodPassword {
		return http.StatusBadRequest, fmt.Errorf("this user name comes from another sign-in service")
	}
	// At startup the engine gives the rights of an administrator to the account named in its configuration.
	if strings.EqualFold(body.Username, settings.PasswordAdminUsername()) && !before.Permissions.Admin {
		return http.StatusForbidden, fmt.Errorf("this user name is reserved for an administrator")
	}
	if status, err = verifyActorPasswordForUserActions(r, d); err != nil {
		return status, err
	}
	if err = state.RenameUser(before.ID, body.Username); err != nil {
		if err == errors.ErrExist {
			return http.StatusConflict, fmt.Errorf("this user name is already taken")
		}
		return http.StatusBadRequest, err
	}
	if after, getErr := state.GetUserByID(before.ID); getErr == nil {
		activity.RecordUserMutation(r, toActor(d), activitydb.EventUserUpdate, &after, activity.UserUpdateChanges(&before, &after, []string{"username"}, false))
	}
	return http.StatusNoContent, nil
}

func filesProfilesHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	list := []users.User{*d.User}
	if d.User.Permissions.Admin {
		all, err := state.GetAllUsers()
		if err != nil {
			return http.StatusInternalServerError, err
		}
		list = all
	}
	out := map[string]state.FilesProfile{}
	for i := range list {
		p, err := state.GetFilesProfile(list[i].ID)
		if err != nil {
			return http.StatusInternalServerError, err
		}
		if p != (state.FilesProfile{}) {
			out[list[i].Username] = p
		}
	}
	return RenderJSON(w, r, out)
}

// filesOfficeUser is how a user appears in the documents: displayed name and photo, as in the interface.
func filesOfficeUser(u *users.User) map[string]any {
	out := map[string]any{"id": strconv.FormatUint(u.ID, 10), "name": u.Username}
	if u.Username == "anonymous" {
		out["name"] = "Guest"
		return out
	}
	if p, err := state.GetFilesProfile(u.ID); err == nil {
		if p.Name != "" {
			out["name"] = p.Name
		}
		if p.Photo != "" {
			out["image"] = p.Photo
		}
	}
	return out
}

// filesOfficeUsersHandler gives the names and photos of the people who can open the documents of a source.
func filesOfficeUsersHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	source := r.URL.Query().Get("source")
	if _, err := d.User.GetScopeForSourceName(source); err != nil {
		return http.StatusForbidden, err
	}
	all, err := state.GetAllUsers()
	if err != nil {
		return http.StatusInternalServerError, err
	}
	out := []map[string]any{}
	for i := range all {
		if _, err := all[i].GetScopeForSourceName(source); err != nil {
			continue
		}
		if u := filesOfficeUser(&all[i]); u["image"] != nil {
			out = append(out, u)
		}
	}
	return RenderJSON(w, r, out)
}

// filesPhotoOK accepts only the small pictures the interface makes. SVG is refused: it can hold scripts.
func filesPhotoOK(photo string) bool {
	if photo == "" {
		return true
	}
	for _, kind := range []string{"jpeg", "png", "webp"} {
		if data, ok := strings.CutPrefix(photo, "data:image/"+kind+";base64,"); ok {
			raw, err := base64.StdEncoding.DecodeString(data)
			return err == nil && len(raw) <= 200<<10 && http.DetectContentType(raw) == "image/"+kind
		}
	}
	return false
}

func filesProfilePatchHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	u, status, err := filesTarget(r, d)
	if err != nil {
		return status, err
	}
	var body struct{ Name, Photo *string }
	if err = filesBody(w, r, &body); err != nil {
		return http.StatusBadRequest, err
	}
	p, err := state.GetFilesProfile(u.ID)
	if err != nil {
		return http.StatusInternalServerError, err
	}
	if body.Name != nil {
		p.Name = strings.TrimSpace(strings.Map(func(c rune) rune {
			if unicode.IsControl(c) {
				return -1
			}
			return c
		}, *body.Name))
		if utf8.RuneCountInString(p.Name) > 80 {
			return http.StatusBadRequest, fmt.Errorf("this name is too long")
		}
	}
	if body.Photo != nil {
		if !filesPhotoOK(*body.Photo) {
			return http.StatusBadRequest, fmt.Errorf("this picture cannot be used")
		}
		p.Photo = *body.Photo
	}
	if err = state.SaveFilesProfile(u.ID, p); err != nil {
		return http.StatusInternalServerError, err
	}
	return RenderJSON(w, r, p)
}

/* ---- office connection ---- */

type filesOffice struct {
	Url         string `json:"url"`
	InternalUrl string `json:"internalUrl"`
	Secret      string `json:"secret,omitempty"` // never sent back
	ViewOnly    bool   `json:"viewOnly"`
	HasSecret   bool   `json:"hasSecret"`
	Saved       bool   `json:"saved"`     // set from the interface, not from config.yaml
	ConfigUrl   string `json:"configUrl"` // what config.yaml says
}

func filesOfficeGetHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	now, config, saved := state.FilesOffice()
	return RenderJSON(w, r, filesOffice{Url: now.Url, InternalUrl: now.InternalUrl, ViewOnly: now.ViewOnly, HasSecret: now.Secret != "", Saved: saved, ConfigUrl: config.Url})
}

// The host ends up in the page's security policy: nothing but a plain host is accepted.
var filesHost = regexp.MustCompile(`^[A-Za-z0-9.\-_:\[\]]+$`)

func filesAddress(raw string) (string, error) {
	raw = strings.TrimRight(strings.TrimSpace(raw), "/")
	u, err := url.Parse(raw)
	if err != nil || (u.Scheme != "http" && u.Scheme != "https") || !filesHost.MatchString(u.Host) || u.User != nil || u.RawQuery != "" || u.Fragment != "" {
		return "", fmt.Errorf("%q is not a valid address: it starts with https:// or http://", raw)
	}
	return raw, nil
}

func filesReadOffice(w http.ResponseWriter, r *http.Request) (settings.OnlyOffice, error) {
	var body filesOffice
	o, config, _ := state.FilesOffice()
	if err := filesBody(w, r, &body); err != nil {
		return o, err
	}
	var err error
	if o.Url, err = filesAddress(body.Url); err != nil {
		return o, err
	}
	if o.InternalUrl = ""; strings.TrimSpace(body.InternalUrl) != "" {
		if o.InternalUrl, err = filesAddress(body.InternalUrl); err != nil {
			return o, err
		}
	}
	o.ViewOnly = body.ViewOnly
	if s := strings.TrimSpace(body.Secret); s != "" {
		o.Secret = s
	} else if o.Secret == "" {
		o.Secret = config.Secret // after a removal
	}
	if o.Secret == "" {
		return o, fmt.Errorf("the secret key is required")
	}
	return o, nil
}

func filesOfficePutHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	o, err := filesReadOffice(w, r)
	if err != nil {
		return http.StatusBadRequest, err
	}
	if status, pwErr := verifyActorPasswordForUserActions(r, d); pwErr != nil {
		return status, pwErr
	}
	if err = state.SaveFilesOffice(o); err != nil {
		return http.StatusInternalServerError, err
	}
	return filesOfficeGetHandler(w, r, d)
}

// filesOfficeDeleteHandler removes the connection, or with ?config=true goes back to the one of config.yaml.
func filesOfficeDeleteHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	if status, err := verifyActorPasswordForUserActions(r, d); err != nil {
		return status, err
	}
	var err error
	if r.URL.Query().Get("config") == "true" {
		err = state.ResetFilesOffice()
	} else {
		err = state.SaveFilesOffice(settings.OnlyOffice{})
	}
	if err != nil {
		return http.StatusInternalServerError, err
	}
	return filesOfficeGetHandler(w, r, d)
}

// filesOfficeTestHandler checks, from the server, that OnlyOffice answers and that both share the same key.
func filesOfficeTestHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	o, err := filesReadOffice(w, r)
	if err != nil {
		return http.StatusBadRequest, err
	}
	at := officeServer(&o)
	say := func(ok bool, message string) (int, error) {
		return RenderJSON(w, r, map[string]any{"ok": ok, "message": message})
	}
	client := &http.Client{Timeout: 8 * time.Second}
	res, err := client.Get(at + "/healthcheck")
	if err != nil {
		return say(false, "This server cannot reach "+at)
	}
	text, _ := io.ReadAll(io.LimitReader(res.Body, 100))
	res.Body.Close()
	if res.StatusCode != http.StatusOK || strings.TrimSpace(string(text)) != "true" {
		return say(false, at+" answers, but it is not a working OnlyOffice")
	}
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"c": "version"}).SignedString([]byte(o.Secret))
	if err != nil {
		return http.StatusInternalServerError, err
	}
	ask, _ := json.Marshal(map[string]string{"c": "version", "token": token})
	for _, path := range []string{"/command", "/coauthoring/CommandService.ashx"} { // the second one before version 8.3
		res, err = client.Post(at+path, "application/json", bytes.NewReader(ask))
		if err != nil {
			return say(false, "OnlyOffice stopped answering")
		}
		var answer struct {
			Error   *int   `json:"error"`
			Version string `json:"version"`
		}
		err = json.NewDecoder(io.LimitReader(res.Body, 4096)).Decode(&answer)
		res.Body.Close()
		if err != nil || answer.Error == nil {
			continue
		}
		switch *answer.Error {
		case 0:
			if base, tried := officeBase(r, &o, true); base == "" {
				return say(false, "OnlyOffice answers, but it cannot open the files of this server at "+strings.Join(tried, " or ")+". The server of OnlyOffice must be able to open one of these addresses. If it can, set ALLOW_PRIVATE_IP_ADDRESS=true there")
			}
			return say(true, strings.TrimSpace("OnlyOffice "+answer.Version)+" is connected, and can open your files")
		case 6:
			return say(false, "OnlyOffice answers, but the secret key is not the right one")
		}
		return say(false, fmt.Sprintf("OnlyOffice answers with error %d", *answer.Error))
	}
	return say(false, "OnlyOffice answers, but the secret key could not be checked")
}
