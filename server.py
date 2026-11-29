import http.server
import socketserver
import os
import urllib.parse

PORT = 3000
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

class NoCacheHTTPRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def translate_path(self, path):
        # Strip query strings and fragments so style.css?v=2 resolves to style.css
        parsed = urllib.parse.urlsplit(path)
        clean_path = parsed.path
        return super().translate_path(clean_path)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

socketserver.TCPServer.allow_reuse_address = True

if __name__ == '__main__':
    with socketserver.TCPServer(('0.0.0.0', PORT), NoCacheHTTPRequestHandler) as httpd:
        print(f"Serving Murphlad at http://localhost:{PORT}")
        httpd.serve_forever()
