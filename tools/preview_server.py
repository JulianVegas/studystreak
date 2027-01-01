"""Run an extracted StudyStreak preview locally; no services or data collection."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys

root = Path(__file__).resolve().parent / "site"
if not (root / "studystreak" / "index.html").is_file():
    raise SystemExit("Extract the entire preview ZIP before starting the server.")
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
try:
    with ThreadingHTTPServer(("127.0.0.1", port),
                             partial(SimpleHTTPRequestHandler, directory=str(root))) as server:
        print(f"Open http://127.0.0.1:{server.server_port}/studystreak/ in your browser.", flush=True)
        print("Private local preview; Ctrl+C stops the server. Export a backup before changing ports.", flush=True)
        server.serve_forever()
except KeyboardInterrupt:
    pass
except OSError as error:
    raise SystemExit(f"Unable to start the local server: {error}. Try another port.")
