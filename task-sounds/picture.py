"""Draws every base sound as it comes out of a small speaker, 0 to 3.2 s across, 200 to 9000 Hz upwards: python3 picture.py out.png"""
import sys, subprocess, numpy as np
from make import SR, SETS, speaker, filt
from measure import read, W
def pic(x, w=380, h=190):
    x = np.concatenate([filt(x, speaker), np.zeros(4 * SR)]); n = 1536; win = np.hanning(n); hop = int(3.2 * SR / w); f = np.geomspace(9000, 200, h) * 4096 / SR; o = np.zeros((h, w))
    for i in range(w): p = np.abs(np.fft.rfft(x[i * hop:i * hop + n] * win, 4096)); o[:, i] = np.interp(f, np.arange(len(p)), p)
    return np.clip(1 + np.log10(o / o.max() + 1e-9) * 20 / 60, 0, 1)
rows = [np.hstack([np.pad(pic(read((s, w))), 3, constant_values=.5) for w in W]) for s in SETS]; a = (np.vstack(rows) * 255).astype(np.uint8)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'gray', '-s', f'{a.shape[1]}x{a.shape[0]}', '-i', '-', '-frames:v', '1', sys.argv[1]], input=a.tobytes(), check=True)
