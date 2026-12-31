package web

// Settings of the site, its service worker, and WebDAV.

import (
	"bytes"
	"encoding/base64"
	"fmt"
	"image/png"
	"io/fs"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/gtsteffaniak/filebrowser/backend/internal/icons"
	"github.com/gtsteffaniak/filebrowser/backend/internal/state"
	"github.com/gtsteffaniak/filebrowser/backend/internal/utils"
	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
)

func filesSiteRoutes(api *http.ServeMux) {
	api.HandleFunc("GET /settings/site", withAdmin(filesSiteGetHandler))
	api.HandleFunc("PUT /settings/site", withAdmin(filesSitePutHandler))
	api.HandleFunc("GET /dav", withUser(filesDavGetHandler))
	api.HandleFunc("PUT /dav", withAdmin(filesDavPutHandler))
	api.HandleFunc("POST /dav/passwords", withUser(filesDavPostHandler))
	api.HandleFunc("DELETE /dav/passwords", withUser(filesDavDeleteHandler))
}

func filesSiteGetHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	s, _ := state.GetFilesSite()
	s.Name, s.Description = settings.Config.Frontend.Name, settings.Config.Frontend.Description
	return RenderJSON(w, r, s)
}

var filesColor = regexp.MustCompile(`^#[0-9a-f]{6}$`)

func filesText(text string, most int) (string, error) {
	text = strings.TrimSpace(strings.Map(func(c rune) rune {
		if unicode.IsControl(c) {
			return -1
		}
		return c
	}, text))
	if utf8.RuneCountInString(text) > most {
		return "", fmt.Errorf("this text is too long: %d characters at most", most)
	}
	return text, nil
}

func filesSitePutHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	var body struct {
		state.FilesSite
		Icon *string `json:"icon"` // PNG as a data: address, already drawn by the interface; absent: no change
	}
	if err := filesBodyMax(w, r, &body, 3<<20); err != nil {
		return http.StatusBadRequest, err
	}
	var err error
	s := body.FilesSite
	if s.Name, err = filesText(s.Name, 40); err != nil {
		return http.StatusBadRequest, err
	}
	if s.Description, err = filesText(s.Description, 200); err != nil {
		return http.StatusBadRequest, err
	}
	if s.Accent = strings.ToLower(s.Accent); s.Accent != "" && !filesColor.MatchString(s.Accent) {
		return http.StatusBadRequest, fmt.Errorf("this color cannot be used")
	}
	if s.Theme != "" && s.Theme != "light" && s.Theme != "dark" {
		return http.StatusBadRequest, fmt.Errorf("this theme does not exist")
	}
	var icon []byte
	if body.Icon != nil {
		data, _ := strings.CutPrefix(*body.Icon, "data:image/png;base64,")
		icon, err = base64.StdEncoding.DecodeString(data)
		if err != nil {
			return http.StatusBadRequest, fmt.Errorf("this picture cannot be used")
		}
		// Size first: a small file can hold a picture that fills the memory.
		size, sizeErr := png.DecodeConfig(bytes.NewReader(icon))
		if sizeErr != nil || size.Width != size.Height || size.Width < 192 || size.Width > 1024 {
			return http.StatusBadRequest, fmt.Errorf("the icon must be a square PNG of 192 to 1024 pixels")
		}
		if _, err = png.Decode(bytes.NewReader(icon)); err != nil {
			return http.StatusBadRequest, fmt.Errorf("this picture cannot be used")
		}
	}
	if err = state.SaveFilesSite(s, icon); err != nil {
		return http.StatusInternalServerError, err
	}
	if icon != nil {
		icons.Custom = icon
		if err = icons.GeneratePWAIcons(); err != nil {
			return http.StatusInternalServerError, err
		}
	}
	icons.InitializePWAManifest()
	return filesSiteGetHandler(w, r, d)
}

// filesSiteVars is what the page needs before it is painted.
func filesSiteVars() map[string]any {
	s, icon := state.GetFilesSite()
	return map[string]any{"accent": s.Accent, "theme": s.Theme, "v": s.Version,
		"customIcon": (s.CustomIcon && len(icon) > 0) || (len(icon) == 0 && settings.Env.FaviconIsCustom)}
}

// filesWorkerHandler serves the service worker from the root of the site, because it only controls what is below its address.
func filesWorkerHandler(w http.ResponseWriter, r *http.Request) {
	code, err := fs.ReadFile(assetFs, "drive/sw.js")
	if err != nil {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
	w.Header().Set("Cache-Control", "no-cache")
	_, _ = w.Write(code)
}

/* ---- WebDAV ---- */

type filesDavEntry struct {
	state.FilesDavPassword
	Username string `json:"username"`
}

func filesDavGetHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	user := d.User.ID
	if d.User.Permissions.Admin && r.URL.Query().Get("all") == "true" {
		user = 0
	}
	list, names := []filesDavEntry{}, map[uint64]string{}
	for _, p := range state.FilesDavPasswords(user) {
		if _, known := names[p.UserID]; !known {
			if u, err := state.GetUserByID(p.UserID); err == nil {
				names[p.UserID] = u.Username
			}
		}
		list = append(list, filesDavEntry{p, names[p.UserID]})
	}
	base := strings.TrimSuffix(requestPageFullURL(r), r.URL.Path) + settings.Config.Http.BaseURL + "dav/"
	return RenderJSON(w, r, map[string]any{"enabled": state.FilesDavEnabled(), "url": base, "passwords": list,
		"allowed": d.User.Permissions.Admin || d.User.Permissions.Api})
}

func filesDavPutHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	var body struct {
		Enabled bool `json:"enabled"`
	}
	if err := filesBody(w, r, &body); err != nil {
		return http.StatusBadRequest, err
	}
	if err := state.SetFilesDav(body.Enabled); err != nil {
		return http.StatusInternalServerError, err
	}
	return http.StatusNoContent, nil
}

func filesDavPostHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	if !d.User.Permissions.Admin && !d.User.Permissions.Api {
		return http.StatusForbidden, fmt.Errorf("you are not allowed to connect other programs")
	}
	var body struct {
		Name, Folder string
		ReadOnly     bool
		Days         int64 // 0: never expires
	}
	if err := filesBody(w, r, &body); err != nil {
		return http.StatusBadRequest, err
	}
	p := state.FilesDavPassword{UserID: d.User.ID, ReadOnly: body.ReadOnly}
	var err error
	if p.Name, err = filesText(body.Name, 60); err != nil || p.Name == "" {
		return http.StatusBadRequest, fmt.Errorf("give it a name of 60 characters at most")
	}
	if folder := strings.Trim(body.Folder, "/ "); folder != "" {
		if p.Folder, err = utils.SanitizePath("/" + folder); err != nil {
			return http.StatusBadRequest, fmt.Errorf("this folder cannot be used")
		}
	}
	if body.Days < 0 || body.Days > 36500 {
		return http.StatusBadRequest, fmt.Errorf("this duration cannot be used")
	}
	if body.Days > 0 {
		p.Expires = time.Now().AddDate(0, 0, int(body.Days)).Unix()
	}
	password, err := state.AddFilesDavPassword(p)
	if err != nil {
		return http.StatusInternalServerError, err
	}
	return RenderJSON(w, r, map[string]string{"username": d.User.Username, "password": password})
}

func filesDavDeleteHandler(w http.ResponseWriter, r *http.Request, d *Context) (int, error) {
	user := d.User.ID
	if d.User.Permissions.Admin {
		user = 0
	}
	if err := state.DeleteFilesDavPassword(r.URL.Query().Get("id"), user); err != nil {
		return http.StatusNotFound, fmt.Errorf("this password no longer exists")
	}
	return http.StatusNoContent, nil
}

// filesDavHandler accepts the WebDAV passwords made in the settings, or an access key.
func filesDavHandler() http.HandlerFunc {
	withKey := withBasicAuthHelper(webDAVHandler)
	return wrapHandlerBasicAuth(func(w http.ResponseWriter, r *http.Request, d *requestContext) (int, error) {
		if !state.FilesDavEnabled() {
			return http.StatusNotFound, fmt.Errorf("webdav is turned off")
		}
		_, password, _ := r.BasicAuth()
		user, readOnly, ok := state.FilesDavUser(password)
		if !ok {
			return withKey(w, r, d)
		}
		if readOnly && isWebDAVWriteMethod(r.Method) {
			return http.StatusForbidden, fmt.Errorf("this password can only read")
		}
		d.User = &user
		SetUserInResponseWriter(w, d.User)
		return webDAVHandler(w, r, d)
	})
}
