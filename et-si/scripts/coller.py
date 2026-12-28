"""Colle rendu/m*.mp4 et remplace, image par image, celles des retouches rendu/r<début>-<fin>.mp4 -> rendu/colle.mp4 (bt709, quasi sans perte)."""
import glob, re, subprocess
T = 1080*1920*3//2
def images(f):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", f, "-vf", "scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-fps_mode", "passthrough", "-f", "rawvideo", "-"], stdout=subprocess.PIPE)
    while len(b := p.stdout.read(T)) == T: yield b
    assert p.wait() == 0, f
R = sorted((int(a), int(b), f) for f in glob.glob("rendu/r[0-9]*.mp4") for a, b in [re.findall(r"r(\d+)-(\d+)", f)[0]])
e = subprocess.Popen("ffmpeg -v error -y -f rawvideo -pix_fmt yuv420p -s 1080x1920 -r 30 -i - -c:v libx264 -preset ultrafast -crf 6 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv rendu/colle.mp4".split(), stdin=subprocess.PIPE)
n = rem = 0; g = None
for f in sorted(glob.glob("rendu/m*.mp4")):
    assert int(re.findall(r"m(\d+)", f)[0]) == n, (f, n)
    for im in images(f):
        if R and n == R[0][0]: g = images(R[0][2])
        if g: im = next(g); rem += 1
        if g and n == R[0][1]: assert next(g, None) is None; g = None; R.pop(0)
        e.stdin.write(im); n += 1
e.stdin.close(); assert e.wait() == 0 and not R; print(n, "images dont", rem, "remplacées")
