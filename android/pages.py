"""Packs the design's pages and signs them, so installed apps can open them without an install. See Pages.kt for the other side.

Usage: python3 pages.py key.pem version oldest-app-version address-of-the-zip out-folder [folder with the pages]
Writes pages-<version>.zip and pages.json. The app takes them only with this signature, a higher version than it has, and an app that is new enough.
"""
import base64, hashlib, io, json, os, sys, zipfile
from pathlib import Path
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec

key, version, needs, url, out = Path(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], Path(sys.argv[5])
here = Path(__file__).resolve().parent; root = Path(sys.argv[6]) if len(sys.argv) > 6 else here.parent / "prototype"
b = io.BytesIO()
with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in sorted(root.rglob("*")):
        f = p.relative_to(root)  # the same files as in the app, see build.gradle.kts
        if p.is_file() and f.parts[0] not in ("tests", "look") and p.suffix != ".md" and not any(x.startswith(".") for x in f.parts):
            z.writestr(zipfile.ZipInfo(f.as_posix(), (2026, 1, 1, 0, 0, 0)), p.read_bytes(), zipfile.ZIP_DEFLATED)
data = b.getvalue(); out.mkdir(parents=True, exist_ok=True); (out / f"pages-{version}.zip").write_bytes(data)
notes = os.environ.get("NOTES", "").strip() or (here / "WHATS_NEW.md").read_text().strip()
signed = json.dumps({"version": version, "needs": needs, "size": len(data), "sha256": hashlib.sha256(data).hexdigest(), "url": url, "notes": notes}, ensure_ascii=False)
signature = serialization.load_pem_private_key(key.read_bytes(), None).sign(signed.encode(), ec.ECDSA(hashes.SHA256()))
(out / "pages.json").write_text(json.dumps({"signed": signed, "signature": base64.b64encode(signature).decode()}, ensure_ascii=False))
print(f"Pages {version}, {len(data) // 1024} KB, for app {needs} and later")
