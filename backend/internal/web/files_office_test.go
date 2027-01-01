package web

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
)

// OnlyOffice on another server: the private name of this server is another machine there, so the next address is used.
func TestOfficeBaseFindsAnAddressOnlyOfficeCanRead(t *testing.T) {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/office/probe/{secret}", func(w http.ResponseWriter, r *http.Request) {
		if code, err := filesProbeHandler(w, r, nil); err != nil {
			w.WriteHeader(code)
		}
	})
	files := httptest.NewServer(mux)
	defer files.Close()
	other := httptest.NewServer(http.NotFoundHandler())
	defer other.Close()
	var asked atomic.Int32
	office := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		asked.Add(1)
		var ask struct{ URL, Token string }
		if json.NewDecoder(r.Body).Decode(&ask) != nil || ask.Token == "" {
			t.Error("the request is not signed")
		}
		if res, err := http.Get(ask.URL); err == nil {
			res.Body.Close()
		}
	}))
	defer office.Close()

	before := settings.Config.Http
	defer func() { settings.Config.Http = before }()
	settings.Config.Http.BaseURL, settings.Config.Http.ExternalUrl, settings.Config.Http.InternalUrl = "/", "", other.URL
	o := &settings.OnlyOffice{Url: office.URL, Secret: "secret"}
	r := httptest.NewRequest(http.MethodGet, files.URL+"/", nil)

	base, tried := officeBase(r, o, false)
	if strings.TrimRight(base, "/") != files.URL || len(tried) != 0 {
		t.Fatalf("got %q after %v", base, tried)
	}
	if n := asked.Load(); n != 2 {
		t.Fatalf("asked %d times", n)
	}
	if again, _ := officeBase(r, o, false); again != base || asked.Load() != 2 {
		t.Fatal("the address found is not kept")
	}
	r = httptest.NewRequest(http.MethodGet, other.URL+"/", nil)
	if base, tried = officeBase(r, o, false); base != "" || len(tried) != 1 || !strings.HasSuffix(tried[0], "(refused)") {
		t.Fatalf("no address works, got %q and %v", base, tried)
	}
}
