#!/usr/bin/env python3
"""Serve only the generated private gallery directory on loopback."""
import argparse
import http.server
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("directory", type=Path, nargs="?", default=Path("artifacts/discord-gallery"))
parser.add_argument("--port", type=int, default=8766)
args = parser.parse_args()
directory = args.directory.resolve()
if not directory.is_dir():
    raise SystemExit(f"Directory does not exist: {directory}")
handler = lambda *a, **kw: http.server.SimpleHTTPRequestHandler(*a, directory=str(directory), **kw)
with http.server.ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
    print(f"Serving {directory} at http://127.0.0.1:{args.port}/ (Ctrl-C to stop)")
    server.serve_forever()
