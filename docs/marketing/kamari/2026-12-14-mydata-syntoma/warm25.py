# v4.4: κόκκινα ή πορτοκαλί εικονοστοιχεία μέσα στην οθόνη του κινητού, κάθε 0,25″, από τα ίδια τα MP4.
#   python3 warm25.py <video.mp4> <916|45>
# Θερμό = απόχρωση < 50° ή > 335°, κορεσμός > 0,35, φωτεινότητα > 0,3 (τα tokens --negative #a83434 και
# --warning #7a510f πέφτουν μέσα). Γράφει τα καρέ με > 20 θερμά εικονοστοιχεία και τη μέγιστη ομάδα τους.
import subprocess, sys, numpy as np
video, fmt = sys.argv[1], sys.argv[2]
W = 1080; H = 1920 if fmt == '916' else 1350
x0, x1, y0, y1 = (272, 808, 567, 1838) if fmt == '916' else (338, 742, 312, 1270)
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-vf', 'fps=4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
n = 0; hits = []
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    a = np.frombuffer(b, np.uint8).reshape(H, W, 3)[y0:y1, x0:x1].astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2); d = mx - mn + 1e-6; r, g, bb = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, (60 * ((g - bb) / d)) % 360, np.where(mx == g, 60 * ((bb - r) / d) + 120, 60 * ((r - g) / d) + 240))
    warm = ((h < 50) | (h > 335)) & (d / (mx + 1e-6) > 0.35) & (mx > 0.3) & (d > 0.12)
    c = int(warm.sum())
    if c > 20: ys, xs = np.where(warm); hits.append((n / 4, c, int(xs.min()) + x0, int(ys.min()) + y0, int(xs.max()) + x0, int(ys.max()) + y0))
    n += 1
print(video.split('/')[-1], f'{n} καρέ στα 0,25″, με θερμά εικονοστοιχεία: {len(hits)}')
for t, c, a1, b1, a2, b2 in hits: print(f'  {t:6.2f}″ {c} εικ. στο κουτί ({a1},{b1})–({a2},{b2})')
