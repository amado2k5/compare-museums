from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
class Static(SimpleHTTPRequestHandler):
 def list_directory(self,path): self.send_error(404)
 def send_head(self):
  if any(x.startswith('.') for x in Path(self.translate_path(self.path)).relative_to(Path.cwd()).parts):return self.send_error(404)
  return super().send_head()
 def end_headers(self):
  self.send_header('Referrer-Policy','no-referrer')
  self.send_header('Cache-Control','no-cache')
  self.send_header('X-Content-Type-Options','nosniff')
  super().end_headers()
ThreadingHTTPServer(('127.0.0.1',4173),Static).serve_forever()
