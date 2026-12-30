"""Makes the signing key of a test build out of one long secret text, always the same key for the same text.

The repo is public, so the key itself is never stored in it. With the repo secret TEST_KEY set, every test build
has the same signature and installs over the last one. Without it, each build gets a throwaway key.
This is only for test builds. The finished app gets a real key, which its owner keeps.

A second key signs the design's own pages, see pages.py. It comes from the same text, but neither key says anything about the other.

Usage: TEST_KEY=... python3 key.py out.p12 password pages.pem
The last line it prints is the public half of the pages key, which goes into the app.
"""
import datetime, hashlib, os, secrets, sys
from cryptography import x509
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import BestAvailableEncryption, Encoding, NoEncryption, PrivateFormat, PublicFormat, pkcs12

text = os.environ.get("TEST_KEY", "").strip()
if text and len(text) < 40:
    sys.exit("TEST_KEY is too short. The app is public, so use at least 40 random characters.")
print("Signing with the lasting test key." if text else "No TEST_KEY secret yet, so this build gets a throwaway key.")

ORDER = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551  # of the curve P-256
text = text or secrets.token_hex(32)
def made(salt):
    seed = hashlib.scrypt(text.encode(), salt=salt, n=2**15, r=8, p=1, maxmem=2**26, dklen=48)
    return ec.derive_private_key(int.from_bytes(seed, "big") % (ORDER - 1) + 1, ec.SECP256R1())
key = made(b"com.sotbom.struct.test")
name = x509.Name([x509.NameAttribute(x509.NameOID.COMMON_NAME, "Struct test builds only")])
# Android compares whole certificates, so nothing in this one may change from build to build
cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key()).serial_number(1)
        .not_valid_before(datetime.datetime(2026, 1, 1)).not_valid_after(datetime.datetime(2056, 1, 1))
        .sign(key, hashes.SHA256(), ecdsa_deterministic=True))
with open(sys.argv[1], "wb") as f:
    f.write(pkcs12.serialize_key_and_certificates(b"test", key, cert, None, BestAvailableEncryption(sys.argv[2].encode())))
print("Certificate SHA-256:", cert.fingerprint(hashes.SHA256()).hex())
if len(sys.argv) > 3:
    import base64
    pages = made(b"com.sotbom.struct.test/pages")
    with open(os.open(sys.argv[3], os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "wb") as f:
        f.write(pages.private_bytes(Encoding.PEM, PrivateFormat.PKCS8, NoEncryption()))
    print(base64.b64encode(pages.public_key().public_bytes(Encoding.DER, PublicFormat.SubjectPublicKeyInfo)).decode())
