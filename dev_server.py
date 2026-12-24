"""Run the whole project: python dev_server.py  ->  http://localhost:8000
Uses Node 18+ for the site and API. Without Node the site still runs (the engine works in the browser); only /api is missing."""
import http.server, os, shutil, subprocess, sys
PORT = int(os.environ.get("PORT", 8000)); ROOT = os.path.dirname(os.path.abspath(__file__))
if shutil.which("node"):
    print(f"Swaroop on http://localhost:{PORT}")
    try: sys.exit(subprocess.call(["node", os.path.join(ROOT, "server.js")], env={**os.environ, "PORT": str(PORT)}))
    except KeyboardInterrupt: sys.exit(0)
os.chdir(os.path.join(ROOT, "web")); http.server.SimpleHTTPRequestHandler.extensions_map.update({".js": "text/javascript", ".webp": "image/webp"})
print(f"Node not found: site only, on http://localhost:{PORT}"); http.server.ThreadingHTTPServer(("", PORT), http.server.SimpleHTTPRequestHandler).serve_forever()
