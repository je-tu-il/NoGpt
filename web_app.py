# -*- coding: utf-8 -*-
"""Ouvre NoGpt sur ce PC. Avec --telephone, l'ouvre aussi aux appareils du même Wi-Fi."""
import functools
import http.server
import os
import socket
import sys
import webbrowser

PORT = 8088
WWW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "www")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".webmanifest": "application/manifest+json"}

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *args):
        pass


def lan_ip():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))      # adresse de documentation : rien n'est envoyé
            return s.getsockname()[0]
        except OSError:
            return None


def main():
    phone = "--telephone" in sys.argv
    handler = functools.partial(Handler, directory=WWW)
    server = http.server.ThreadingHTTPServer(("0.0.0.0" if phone else "127.0.0.1", PORT), handler)
    print(f"NoGpt : http://localhost:{PORT}")
    if phone and lan_ip():
        print(f"Sur le téléphone (même Wi-Fi) : http://{lan_ip()}:{PORT}")
    print("Ctrl+C pour arrêter.")
    if "--no-browser" not in sys.argv:
        webbrowser.open(f"http://localhost:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
