from pathlib import Path
import re
import subprocess
import time

ROOT = Path(__file__).resolve().parent
URL_FILE = ROOT / "public_url.txt"

while True:
    print("[Farm] Starting tunnel to localhost.run...", flush=True)
    proc = subprocess.Popen(
        ["ssh", "-o", "StrictHostKeyChecking=no",
         "-o", "ServerAliveInterval=30",
         "-o", "ServerAliveCountMax=3",
         "-o", "TCPKeepAlive=yes",
         "-R", "80:127.0.0.1:8080", "nokey@localhost.run"],
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
    )

    url = None
    for line in proc.stdout:
        line = line.rstrip()
        if line and not url:
            m = re.search(r"(https://[^\s]+\.lhr\.life)", line)
            if m:
                url = m.group(1)
                URL_FILE.write_text(url, encoding="utf-8")
                print(f"\n{'='*60}", flush=True)
                print(f"  >>> 公网地址: {url}", flush=True)
                print(f"  >>> 分享这个链接给同学！", flush=True)
                print(f"  >>> 地址已保存到: {URL_FILE}", flush=True)
                print(f"  >>> 不要关闭此窗口！", flush=True)
                print(f"{'='*60}\n", flush=True)

    proc.wait()
    print("[Farm] 隧道断开，3秒后重连...", flush=True)
    time.sleep(3)
