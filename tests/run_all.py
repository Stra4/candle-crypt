# Runs every test against the game in the repo root. Usage (from repo root):  python3 tests/run_all.py
import subprocess,sys,os,time,http.server,threading,functools
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));PORT=8765
h=functools.partial(http.server.SimpleHTTPRequestHandler,directory=ROOT)
http.server.SimpleHTTPRequestHandler.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORT),h);threading.Thread(target=srv.serve_forever,daemon=True).start()
env=dict(os.environ,BASE=f'http://localhost:{PORT}/');fails=[]
for t in ['t31.py','t32.py','t33.py','t34.py','t35.py','t36.py','t37.py','t38.py','t39.py','t40.py','t41.py','t42.py','t43.py','t44.py','t45.py','t46.py','t47.py','t48.py','t49.py','t50.py','t51.py','t52.py','t53.py','t54.py','t55.py','t56.py','fuzz32.py']:
    print(f'\n===== {t} =====',flush=True)
    r=subprocess.run([sys.executable,os.path.join(ROOT,'tests',t)],env=env,capture_output=True,text=True)
    out=r.stdout+r.stderr;print(out[-3000:])
    if r.returncode!=0 or 'FAIL ' in out:fails.append(t)
srv.shutdown()
print('\nALL PASSED' if not fails else f'\nFAILED: {fails}');sys.exit(1 if fails else 0)
