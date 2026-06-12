import subprocess
import re
import time
import sys

OUTPUT_FILE = r"C:\Users\24307\Desktop\网站制作\tunnel_url.txt"


def main():
    while True:
        try:
            print("[Tunnel] Starting SSH tunnel...", flush=True)

            proc = subprocess.Popen(
                [
                    "ssh",
                    "-o", "StrictHostKeyChecking=no",
                    "-o", "ConnectTimeout=10",
                    "-R", "80:localhost:8080",
                    "nokey@localhost.run",
                ],
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                bufsize=1,
            )

            url = None
            start_time = time.time()

            for line in proc.stdout:
                line = line.strip()
                print(f"[Tunnel] {line}", flush=True)

                if not url:
                    match = re.search(r"https://[^\s]+\.lhr\.life", line)
                    if match:
                        url = match.group(0)
                        with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
                            f.write(url)
                        print(f"\n{'='*60}", flush=True)
                        print(f"  公网地址: {url}", flush=True)
                        print(f"  分享给同学即可访问！", flush=True)
                        print(f"{'='*60}\n", flush=True)

                if url and time.time() - start_time > 30:
                    break

            proc.wait()
            print("[Tunnel] SSH disconnected, reconnecting in 3s...", flush=True)
            time.sleep(3)

        except KeyboardInterrupt:
            print("[Tunnel] Stopped")
            break
        except Exception as e:
            print(f"[Tunnel] Error: {e}, retrying in 5s...", flush=True)
            time.sleep(5)


if __name__ == "__main__":
    main()
