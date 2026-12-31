package web

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestExpireUploadRemovesAbandonedPieces(t *testing.T) {
	before := uploadKeep
	uploadKeep = 50 * time.Millisecond
	defer func() { uploadKeep = before }()
	p := uploadTempPath(filepath.Join(t.TempDir(), "film.mp4"), "one")
	if !strings.HasPrefix(filepath.Base(p), ".") {
		t.Fatalf("%s would be shown", p)
	}
	if err := os.WriteFile(p, []byte("x"), 0o600); err != nil {
		t.Fatal(err)
	}
	expireUpload(p)
	for i := 0; i < 40; i++ {
		if _, err := os.Stat(p); os.IsNotExist(err) {
			return
		}
		time.Sleep(25 * time.Millisecond)
	}
	t.Fatal("the pieces are still there")
}
