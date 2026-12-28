"""isolees.py video.mp4 : images différentes de leurs deux voisines alors que celles-ci se ressemblent (couche manquante). Compatible avec les coupes franches."""
import subprocess, sys, numpy as np
W, H = 54, 96; n = W*H*3
p = subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-vf", f"scale={W}:{H}:flags=area", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(p, np.uint8).reshape(-1, n).astype(float); d1 = abs(x[1:]-x[:-1]).mean(1); d2 = abs(x[2:]-x[:-2]).mean(1)
m = [(i+1, round(d1[i], 1), round(d1[i+1], 1), round(d2[i], 1)) for i in range(len(d2)) if min(d1[i], d1[i+1]) > 3 and d2[i] < .6*min(d1[i], d1[i+1])]
c = [i+1 for i in range(len(d1)) if d1[i] > 25]; print(len(x), "images ; suspectes", m); print(len(c), "coupes ; plans de moins de 10 images :", [(a, b-a) for a, b in zip(c, c[1:]) if b-a < 10])
