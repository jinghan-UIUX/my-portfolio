#!/usr/bin/env python3
"""Static dev server with live reload. No dependencies required."""

import http.server
import json
import os
import re
import socketserver
import threading
import webbrowser
from pathlib import Path
from typing import Optional

ROOT = Path(__file__).parent.resolve()
PORT = 5173
WATCH_EXTENSIONS = {".html", ".css", ".js", ".svg"}

LIVERELOAD_SNIPPET = """
<script>
(function () {
  var last = null;
  setInterval(function () {
    fetch("/__livereload")
      .then(function (r) { return r.text(); })
      .then(function (sig) {
        if (last !== null && last !== sig) location.reload();
        last = sig;
      })
      .catch(function () {});
  }, 400);
})();
</script>
"""


def file_signature() -> str:
    mtimes = []
    for path in ROOT.rglob("*"):
        if path.is_file() and path.suffix.lower() in WATCH_EXTENSIONS:
            if path.name == "dev.py":
                continue
            try:
                mtimes.append((str(path.relative_to(ROOT)), path.stat().st_mtime))
            except OSError:
                pass
    mtimes.sort()
    return json.dumps(mtimes)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, format, *args):
        print(f"[dev] {args[0]}")

    def do_GET(self):
        if self.path == "/__livereload":
            body = file_signature().encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return

        html_path = self._resolve_html_path()
        if html_path and html_path.exists():
            html = html_path.read_text(encoding="utf-8")
            if "</body>" in html and LIVERELOAD_SNIPPET not in html:
                html = html.replace("</body>", LIVERELOAD_SNIPPET + "\n</body>")
            body = html.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        super().do_GET()

    def _resolve_html_path(self) -> Optional[Path]:
        path = self.path.split("?", 1)[0]
        if path in ("/", ""):
            return ROOT / "index.html"
        if path.endswith("/"):
            candidate = ROOT / path[1:] / "index.html"
            return candidate if candidate.exists() else None
        if path.endswith(".html"):
            candidate = ROOT / path.lstrip("/")
            return candidate if candidate.exists() else None
        return None


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def main():
    os.chdir(ROOT)
    with ReusableTCPServer(("", PORT), Handler) as httpd:
        url = f"http://localhost:{PORT}"
        print(f"Dev server running at {url}")
        print("Save HTML/CSS to auto-refresh the browser.")
        print("Press Ctrl+C to stop.")

        threading.Timer(0.5, lambda: webbrowser.open(url)).start()

        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
