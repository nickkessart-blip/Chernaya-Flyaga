import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import threading
import webbrowser
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def log_message(self, format, *args):
        if len(args)>1 and str(args[1]) != '200':
            super().log_message(format, *args)
def main():
    parser=argparse.ArgumentParser(description='Черная Фляга — локальный сервер')
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--no-browser', action='store_true')
    args=parser.parse_args()
    root=Path(__file__).resolve().parent
    handler=functools.partial(Handler, directory=str(root))
    try:
        server=ThreadingHTTPServer(('127.0.0.1',args.port),handler)
    except OSError as e:
        print(f'Не удалось открыть порт {args.port}: {e}')
        print('Закройте предыдущий сервер игры или укажите другой --port.')
        return 1
    url=f'http://localhost:{args.port}'
    print(f'ЧЕРНАЯ ФЛЯГА · v8.0\n{url}\nНе закрывайте это окно во время игры. Ctrl+C — остановить.')
    if not args.no_browser:
        timer=threading.Timer(.4,lambda:webbrowser.open(url));timer.daemon=True;timer.start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0
if __name__=='__main__':
    sys.exit(main())
