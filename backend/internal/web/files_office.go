package web

// Finds the address at which OnlyOffice can read the files of this server. Both can be on one private network, or on two
// different servers: OnlyOffice itself is asked to read a small page, and the first address that works is used.

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync"
	"time"

	jwt "github.com/golang-jwt/jwt/v4"
	"github.com/gtsteffaniak/filebrowser/backend/pkg/settings"
	"github.com/gtsteffaniak/go-logger/logger"
)

type filesReach struct {
	base  string   // empty: no address works
	tried []string // the addresses, with what happened at each one
	until time.Time
}

var (
	filesProbes   sync.Map // secret of a check in progress -> chan struct{}
	filesReached  sync.Map // connection and addresses -> filesReach
	filesReachOne sync.Mutex
)

func officeServer(o *settings.OnlyOffice) string {
	if o.InternalUrl != "" {
		return strings.TrimRight(o.InternalUrl, "/")
	}
	return strings.TrimRight(o.Url, "/")
}

// filesProbeHandler is the page that OnlyOffice reads during a check. It gives nothing, and only answers to a secret of a
// check in progress: another copy of Files that has the same name on the other server is not taken for this one.
func filesProbeHandler(w http.ResponseWriter, r *http.Request, _ *Context) (int, error) {
	hit, ok := filesProbes.LoadAndDelete(r.PathValue("secret"))
	if !ok {
		return http.StatusNotFound, fmt.Errorf("no check in progress")
	}
	close(hit.(chan struct{}))
	w.Header().Set("Content-Type", "text/plain")
	_, err := w.Write([]byte("Files"))
	return 0, err
}

// officeReads asks OnlyOffice to convert the page above. It returns nothing when OnlyOffice came to read it, or else what
// happened: a connection that is dropped on the way is not the same problem as one that is refused.
func officeReads(ctx context.Context, o *settings.OnlyOffice, base string) string {
	raw := make([]byte, 20)
	if _, err := rand.Read(raw); err != nil {
		return "not checked"
	}
	secret := hex.EncodeToString(raw)
	hit := make(chan struct{})
	filesProbes.Store(secret, hit)
	defer filesProbes.Delete(secret)
	ctx, stop := context.WithTimeout(ctx, 8*time.Second)
	defer stop()
	done := make(chan struct{})
	go func() {
		defer close(done)
		ask := map[string]any{"async": false, "filetype": "txt", "outputtype": "docx", "key": secret, "title": "check.txt", "url": joinOnlyOfficeAPIURL(base, "api/office/probe/"+secret)}
		token, signErr := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims(ask)).SignedString([]byte(o.Secret))
		if signErr != nil {
			return
		}
		ask["token"] = token
		body, _ := json.Marshal(ask)
		for _, path := range []string{"/converter", "/ConvertService.ashx"} { // the second one before version 8.3
			req, reqErr := http.NewRequestWithContext(ctx, http.MethodPost, officeServer(o)+path, bytes.NewReader(body))
			if reqErr != nil {
				return
			}
			req.Header.Set("Content-Type", "application/json")
			req.Header.Set("Accept", "application/json")
			res, doErr := http.DefaultClient.Do(req)
			if doErr != nil {
				return
			}
			_, _ = io.Copy(io.Discard, io.LimitReader(res.Body, 1<<20))
			res.Body.Close()
			if res.StatusCode != http.StatusNotFound {
				return
			}
		}
	}()
	why := "refused"
	select {
	case <-hit:
		return ""
	case <-ctx.Done():
		why = "no answer"
	case <-done:
	}
	select {
	case <-hit:
		return ""
	default:
		return why
	}
}

// officeBases lists the addresses of this server to try: those of config.yaml, then the one the browser uses.
func officeBases(r *http.Request) []string {
	sub := strings.Trim(settings.Config.Http.BaseURL, "/")
	if sub != "" {
		sub += "/"
	}
	list := []string{}
	for _, a := range []string{settings.Config.Http.InternalUrl, settings.Config.Http.ExternalUrl, requestSchemeForPublicURL(r) + "://" + requestHost(r)} {
		if a = strings.TrimRight(a, "/"); a == "" {
			continue
		}
		if a += "/" + sub; len(list) == 0 || list[len(list)-1] != a {
			list = append(list, a)
		}
	}
	return list
}

// officeFirst checks all the addresses together. The first one of the list that works is preferred: once another one works,
// those before it have one more second.
func officeFirst(o *settings.OnlyOffice, list []string) filesReach {
	ctx, stop := context.WithCancel(context.Background())
	defer stop()
	type answer struct {
		at  int
		why string
	}
	answers := make(chan answer, len(list))
	for i, b := range list {
		go func() { answers <- answer{i, officeReads(ctx, o, b)} }()
	}
	best, tried := -1, append([]string{}, list...)
	var late <-chan time.Time
	for range list {
		select {
		case a := <-answers:
			if a.why != "" {
				tried[a.at] += " (" + a.why + ")"
			} else if best < 0 || a.at < best {
				best = a.at
			}
		case <-late:
			return filesReach{base: list[best]}
		}
		if best == 0 {
			break
		}
		if best > 0 && late == nil {
			late = time.After(time.Second)
		}
	}
	if best < 0 {
		return filesReach{tried: tried}
	}
	return filesReach{base: list[best]}
}

// officeBase returns the address that OnlyOffice can read, or else what happened at each one. The answer is kept for each
// set of addresses, so the address of one person's browser is never used for somebody else who came by another one.
func officeBase(r *http.Request, o *settings.OnlyOffice, again bool) (base string, tried []string) {
	list := officeBases(r)
	key := strings.Join(append([]string{officeServer(o), o.Secret}, list...), "\n")
	known := func() (filesReach, bool) {
		v, ok := filesReached.Load(key)
		if !ok || again || time.Now().After(v.(filesReach).until) {
			return filesReach{}, false
		}
		return v.(filesReach), true
	}
	if f, ok := known(); ok {
		return f.base, f.tried
	}
	filesReachOne.Lock()
	defer filesReachOne.Unlock()
	if f, ok := known(); ok {
		return f.base, f.tried
	}
	filesReached.Range(func(k, v any) bool {
		if time.Now().After(v.(filesReach).until) {
			filesReached.Delete(k)
		}
		return true
	})
	f := officeFirst(o, list)
	f.until = time.Now().Add(12 * time.Hour)
	if f.base == "" {
		f.until = time.Now().Add(10 * time.Second)
		logger.Warningf("OnlyOffice cannot read the files of this server: %s", strings.Join(f.tried, ", "))
	}
	filesReached.Store(key, f)
	return f.base, f.tried
}
