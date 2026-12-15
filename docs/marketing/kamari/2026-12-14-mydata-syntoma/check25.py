# Κάθε 0,25″: το κινητό ολόκληρο μέσα στο κάδρο (σκελετός πλαισίου), περιθώρια L/R/κάτω. Χρήση: check25.py video 916|45 t_from t_to
import subprocess, sys
video, fmt, a, b = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
W = 1080; H = 1920 if fmt == '916' else 1350
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
n = 0; bad = 0; worst = (9999, 9999, 9999)
while True:
    buf = p.stdout.read(W * H * 3)
    if len(buf) < W * H * 3: break
    t = n / 4; n += 1
    if t < a or t > b: continue
    dark = lambda x, y: sum(buf[(y * W + x) * 3:(y * W + x) * 3 + 3]) < 3 * 70
    mid = H * 2 // 3
    xs = [x for x in range(W) if dark(x, mid)]
    col = xs[0] + 4 if xs else W // 2
    ys = [y for y in range(H) if dark(col, y)]
    if not xs or not ys: print(f'{t:6.2f}″ δεν βρέθηκε κινητό'); bad += 1; continue
    L, R, top, bot = xs[0], W - 1 - xs[-1], ys[0], H - 1 - ys[-1]
    worst = (min(worst[0], L), min(worst[1], R), min(worst[2], bot))
    if L < 64 or R < 64 or bot < 60 or abs(L - R) > 2: print(f'{t:6.2f}″ L/R/πάνω/κάτω {L}/{R}/{top}/{bot}'); bad += 1
print(f'{video.split("/")[-1]}: {n} καρέ στα 0,25″, ελέγχθηκαν {a}–{b}″, προβλήματα {bad}, ελάχιστα L/R/κάτω {worst}')
