#!/bin/bash
# Prints small copies of the pictures, so that they can also be read from the log
python3 -m venv "$RUNNER_TEMP/v" && "$RUNNER_TEMP/v/bin/pip" -q install pillow==11.3.0
"$RUNNER_TEMP/v/bin/python" - <<'P'
import base64, glob, io
from PIL import Image
for f in sorted(glob.glob("pictures/*.png")):
    b = io.BytesIO(); Image.open(f).convert("RGB").resize((360, 800), Image.LANCZOS).save(b, "WEBP", quality=60)
    print("PICTURE", f.split("/")[-1], base64.b64encode(b.getvalue()).decode())
P
