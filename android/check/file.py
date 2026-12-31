"""Reads the finished app file: signed, for Android 15, only the intended permissions, and the repo's current design inside."""
import hashlib, os, re, subprocess, sys, zipfile
from pathlib import Path

apk = sys.argv[1]; root = Path(__file__).resolve().parents[2]
tools = sorted((Path(os.environ["ANDROID_HOME"]) / "build-tools").iterdir(), key=lambda p: [int(x) for x in re.findall(r"\d+", p.name)])[-1]
run = lambda *a: subprocess.run(a, check=True, capture_output=True, text=True).stdout
badging = run(str(tools / "aapt2"), "dump", "badging", apk)
signed = run(str(tools / "apksigner"), "verify", "--verbose", "--print-certs", apk)
WANTED = {"VIBRATE", "WAKE_LOCK", "USE_FULL_SCREEN_INTENT", "SYSTEM_ALERT_WINDOW", "FOREGROUND_SERVICE", "FOREGROUND_SERVICE_SPECIAL_USE", "POST_NOTIFICATIONS", "USE_EXACT_ALARM", "RECEIVE_BOOT_COMPLETED", "ACCESS_NOTIFICATION_POLICY",
          "INTERNET", "ACCESS_NETWORK_STATE", "REQUEST_INSTALL_PACKAGES", "UPDATE_PACKAGES_WITHOUT_USER_ACTION"}  # the last four are the updater's
has = set(re.findall(r"uses-permission: name='([^']+)'", badging))
bad = []
def check(what, ok, more=""):
    print("ok  " if ok else "FAIL", what, more); ok or bad.append(what)
check("permissions", has == {"android.permission." + p for p in WANTED} | {"com.android.alarm.permission.SET_ALARM"}, sorted(p.rsplit(".", 1)[1] for p in has))
check("name", "package: name='com.sotbom.struct.test'" in badging, re.search(r"versionName='([^']+)'", badging)[1])
check("Android 11 to 15", re.search(r"inSdkVersion:'30'", badging, re.I) and "targetSdkVersion:'35'" in badging)
check("not debuggable", "application-debuggable" not in badging)
check("updates only over https", "usesCleartextTraffic(0x010104ec)=false" in run(str(tools / "aapt2"), "dump", "xmltree", "--file", "AndroidManifest.xml", apk).replace(" ", ""))
check("signed", "v2 scheme (APK Signature Scheme v2): true" in signed, re.search(r"certificate SHA-256 digest: (\w+)", signed)[1])
z = zipfile.ZipFile(apk)
for p in sorted((root / "prototype").rglob("*")):
    f = p.relative_to(root / "prototype")
    if p.is_file() and f.parts[0] not in ("tests", "look") and p.suffix != ".md" and not p.name.startswith("."):
        name = f"assets/prototype/{f.as_posix()}"
        check(f"current design, {f}", name in z.namelist() and hashlib.sha256(z.read(name)).digest() == hashlib.sha256(p.read_bytes()).digest())
sys.exit(f"{len(bad)} failed" if bad else 0)
