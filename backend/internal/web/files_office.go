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
	base  string // empty: no address works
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

// officeReads asks OnlyOffice to convert the page above, and tells whether it came to read it.
func officeReads(o *settings.OnlyOffice, base string) bool {
	raw := make([]byte, 20)
	if _, err := rand.Read(raw); err != nil {
		return false
	}
	secret := hex.EncodeToString(raw)
	hit := make(chan struct{})
	filesProbes.Store(secret, hit)
	defer filesProbes.Delete(secret)
	ctx, stop := context.WithTimeout(context.Background(), 8*time.Second)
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
	select {
	case <-hit:
		return true
	case <-ctx.Done():
	case <-done:
	}
	select {
	case <-hit:
		return true
	default:
		return false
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

// officeBase returns the first address that OnlyOffice can read. The answer is kept for each set of addresses, so the
// address of one person's browser is never used for somebody else who came by another one.
func officeBase(r *http.Request, o *settings.OnlyOffice, again bool) (base string, tried []string) {
	tried = officeBases(r)
	key := strings.Join(append([]string{officeServer(o), o.Secret}, tried...), "\n")
	known := func() (string, bool) {
		v, ok := filesReached.Load(key)
		if !ok || time.Now().After(v.(filesReach).until) {
			return "", false
		}
		return v.(filesReach).base, true
	}
	if b, ok := known(); ok && !again {
		return b, tried
	}
	filesReachOne.Lock()
	defer filesReachOne.Unlock()
	if b, ok := known(); ok && !again {
		return b, tried
	}
	filesReached.Range(func(k, v any) bool {
		if time.Now().After(v.(filesReach).until) {
			filesReached.Delete(k)
		}
		return true
	})
	for _, b := range tried {
		if officeReads(o, b) {
			filesReached.Store(key, filesReach{b, time.Now().Add(12 * time.Hour)})
			return b, tried
		}
	}
	logger.Warningf("OnlyOffice cannot read the files of this server at any of these addresses: %s", strings.Join(tried, ", "))
	filesReached.Store(key, filesReach{"", time.Now().Add(time.Minute)})
	return "", tried
}
