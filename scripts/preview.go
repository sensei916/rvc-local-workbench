// Vela Studio 3.0 offline static preview. This program never accepts uploads,
// installs services, opens a network model source, or accesses microphone data.
// Build with scripts/launchers.mjs to pin the two top-level integrity files.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"runtime"
	"strings"
	"time"
)

const address = "127.0.0.1:41872"
const prefix = "/studio-3/"
const url = "http://" + address + prefix

var manifestSHA, workerSHA string

type entry struct {
	Name   string
	Bytes  int64
	SHA256 string
}
type manifest struct {
	Release string
	Entries []entry
}
type assets map[string][]byte

func read(root *os.Root, name string, size int64, expected string) ([]byte, error) {
	if !fs.ValidPath(name) || strings.ContainsAny(name, "\\:") || len(expected) != 64 || size <= 0 || size > 64*1024*1024 {
		return nil, fmt.Errorf("invalid release entry %q", name)
	}
	f, err := root.Open(filepath.FromSlash(name))
	if err != nil {
		return nil, err
	}
	defer f.Close()
	fi, err := f.Stat()
	if err != nil || !fi.Mode().IsRegular() || fi.Size() > size {
		return nil, fmt.Errorf("invalid asset size %q", name)
	}
	b, err := io.ReadAll(io.LimitReader(f, size+1))
	if err != nil {
		return nil, err
	}
	got := sha256.Sum256(b)
	if hex.EncodeToString(got[:]) != expected {
		return nil, fmt.Errorf("archive integrity check failed for %q", name)
	}
	return b, nil
}

func openSite() (assets, error) {
	exe, err := os.Executable()
	if err != nil {
		return nil, err
	}
	root, err := os.OpenRoot(filepath.Join(filepath.Dir(exe), "studio-3"))
	if err != nil {
		return nil, err
	}
	defer root.Close()
	data, err := read(root, "offline-assets.json", 2048*1024, manifestSHA)
	if err != nil {
		return nil, err
	}
	sw, err := read(root, "sw.js", 2048*1024, workerSHA)
	if err != nil {
		return nil, err
	}
	var m manifest
	if err = json.Unmarshal(data, &m); err != nil {
		return nil, err
	}
	if len(m.Release) != 22 || len(m.Entries) > 4096 {
		return nil, fmt.Errorf("invalid release")
	}
	a := assets{"offline-assets.json": data, "sw.js": sw}
	for _, e := range m.Entries {
		if _, exists := a[e.Name]; exists {
			return nil, fmt.Errorf("duplicate file %q", e.Name)
		}
		b, err := read(root, e.Name, e.Bytes, e.SHA256)
		if err != nil {
			return nil, err
		}
		if int64(len(b)) != e.Bytes {
			return nil, fmt.Errorf("wrong length %q", e.Name)
		}
		a[e.Name] = b
	}
	fmt.Println("Vela Studio 3.0  /  Release", m.Release)
	return a, nil
}
func (site assets) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Host != address || r.URL.IsAbs() || r.URL.RawPath != "" {
		http.Error(w, "Local preview only", http.StatusForbidden)
		return
	}
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		http.Error(w, "Read only", http.StatusMethodNotAllowed)
		return
	}
	if r.URL.Path == "/" || r.URL.Path == strings.TrimSuffix(prefix, "/") {
		http.Redirect(w, r, prefix, http.StatusFound)
		return
	}
	if !strings.HasPrefix(r.URL.Path, prefix) {
		http.NotFound(w, r)
		return
	}
	name := strings.TrimPrefix(r.URL.Path, prefix)
	if strings.HasSuffix(name, "/") || name == "" {
		name += "index.html"
	}
	data, ok := site[name]
	if !ok {
		http.NotFound(w, r)
		return
	}
	h := w.Header()
	h.Set("Cache-Control", "no-cache")
	if strings.HasSuffix(name, ".afm") { h.Set("ETag", fmt.Sprintf("\"%x\"", sha256.Sum256(data))) }
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("X-Frame-Options", "DENY")
	h.Set("Referrer-Policy", "no-referrer")
	h.Set("Cross-Origin-Resource-Policy", "same-origin")
	h.Set("Permissions-Policy", "camera=(), geolocation=(), microphone=(self)")
	types := map[string]string{
		".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
		".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
		".json": "application/json", ".webmanifest": "application/manifest+json",
		".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2",
		".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
		".wasm": "application/wasm",
	}
	kind := types[path.Ext(name)]
	if kind == "" {
		kind = "application/octet-stream"
	}
	h.Set("Content-Type", kind)
	http.ServeContent(w, r, name, time.Time{}, bytes.NewReader(data))
}

func start() error {
	site, err := openSite()
	if err != nil {
		return err
	}
	listener, err := net.Listen("tcp4", address)
	if err != nil {
		return err
	}
	defer listener.Close()
	fmt.Println("\n  在此电脑的浏览器打开 / Open on this computer\n  " + url)
	fmt.Println("\n  请保留这个窗口。按 Ctrl+C 停止。\n  Keep this window open. Press Ctrl+C to stop.")
	if len(os.Args) == 1 {
		var cmd *exec.Cmd
		switch runtime.GOOS {
		case "darwin":
			cmd = exec.Command("/usr/bin/open", url)
		case "windows":
			cmd = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url)
		default:
			cmd = exec.Command("xdg-open", url)
		}
		go func() { _ = cmd.Run() }()
	}
	server := http.Server{Handler: site, ReadHeaderTimeout: 6 * time.Second, ReadTimeout: 15 * time.Second, WriteTimeout: 90 * time.Second, IdleTimeout: 45 * time.Second, MaxHeaderBytes: 16 * 1024}
	return server.Serve(listener)
}
func main() {
	if err := start(); err != nil {
		fmt.Fprintln(os.Stderr, "无法启动。请先完整解压，或关闭正在运行的预览。\nExtract the whole ZIP. Check whether another preview is running.\n", err)
		if len(os.Args) == 1 {
			fmt.Println("按回车关闭 / Press Enter")
			_, _ = fmt.Scanln()
		}
		os.Exit(1)
	}
}
