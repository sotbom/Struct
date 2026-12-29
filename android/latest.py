"""Writes latest.json, the small file the app reads to learn about a new version. Usage: latest.py app.apk address-of-the-app [old latest.json]
Stops if the signature isn't the one of the version before, because Android would refuse that update on every phone."""
import hashlib, json, os, re, subprocess, sys
from pathlib import Path

apk, url = Path(sys.argv[1]), sys.argv[2]
tools = sorted((Path(os.environ["ANDROID_HOME"]) / "build-tools").iterdir(), key=lambda p: [int(x) for x in re.findall(r"\d+", p.name)])[-1]
run = lambda *a: subprocess.run([str(tools / a[0]), *a[1:], str(apk)], check=True, capture_output=True, text=True).stdout
version, name = re.search(r"versionCode='(\d+)' versionName='([^']+)'", run("aapt2", "dump", "badging")).groups()
certificate = re.search(r"certificate SHA-256 digest: (\w+)", run("apksigner", "verify", "--print-certs"))[1]
if len(sys.argv) > 3 and Path(sys.argv[3]).exists():
    old = json.loads(Path(sys.argv[3]).read_text())
    if old["certificate"] != certificate: sys.exit("This build is signed with another key than the last version. Was TEST_KEY changed?")
    if old["version"] >= int(version): sys.exit("The last version has the same or a higher number.")
notes = os.environ.get("NOTES", "").strip() or (Path(__file__).parent / "WHATS_NEW.md").read_text().strip()
print(json.dumps({"version": int(version), "name": name, "size": apk.stat().st_size, "sha256": hashlib.sha256(apk.read_bytes()).hexdigest(),
                  "url": url, "notes": notes, "certificate": certificate}, ensure_ascii=False, indent=1))
