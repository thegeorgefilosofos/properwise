# v4.3: απόδειξη ακινησίας από τα ίδια τα MP4, σε ΚΑΘΕ καρέ (60 fps).
#   python3 motion.py <video.mp4> <916|45> <journey.json>
# Κινητό: άκρες του πλαισίου (σκούρα εικονοστοιχεία) αριστερά/δεξιά στη μέση του ύψους, πάνω/κάτω στη μέση του
# αριστερού πλαισίου, σε όσα καρέ είναι πλήρως ορατό. Αρχικό σήμα και κάρτα τέλους: κουτί όλου του μελανιού και μέγιστη
# διαφορά εικονοστοιχείων ανάμεσα στα καρέ πλήρους αδιαφάνειας.
import subprocess, sys, json
video, fmt, jpath = sys.argv[1], sys.argv[2], sys.argv[3]
J = json.load(open(jpath)); FPS = 60
W = 1080; H = 1920 if fmt == '916' else 1350
SB, HI = 47, 34
scrW, BEZ, PY = (536, 14, 553) if fmt == '916' else (404, 12, 300)
scrH = round(scrW * (SB + J['vh'] + HI) / J['vw']); PW, PH = scrW + 2 * BEZ, scrH + 2 * BEZ
INTRO, T0 = 1.8, 3.0
tEnd = T0 + len(J['frames']) / FPS; T_EXIT = tEnd - 0.15; T_END = tEnd + 0.35
win_phone = (INTRO - 0.3 + 0.5, T_EXIT - 0.02); win_end = (T_END + 1.05 + 0.5, 99); win_intro = (0.65, INTRO - 0.35)
import numpy as np
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', video, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
def inkbox(a):
    s = a.astype(np.int16); m = (s.sum(2) < 3 * 200) | ((s.max(2) - s.min(2)) > 40)
    ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
    return (int(xs[0]), int(ys[0]), int(xs[-1]), int(ys[-1])) if len(ys) else None
ph, endb, introb = [], [], []
prev = {'end': None, 'intro': None}; maxdiff = {'end': 0, 'intro': 0}
n = 0; mid = PY + PH // 2; cx = W // 2
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    a = np.frombuffer(b, np.uint8).reshape(H, W, 3); t = n / FPS; n += 1
    if win_phone[0] <= t <= win_phone[1]:
        dk = a.astype(np.int16).sum(2) < 3 * 60
        row = np.where(dk[mid])[0]; xl = int(row[0]) + BEZ // 2; col = np.where(dk[PY - 30:, xl])[0] + PY - 30
        ph.append((int(row[0]), int(row[-1]), int(col[0]), int(col[-1])))
    for key, win, acc in (('end', win_end, endb), ('intro', win_intro, introb)):
        if win[0] <= t <= win[1]:
            acc.append(inkbox(a))
            if prev[key] is not None: maxdiff[key] = max(maxdiff[key], int(np.abs(a.astype(np.int16) - prev[key]).max()))
            prev[key] = a.astype(np.int16)
def span(rows): return [max(c) - min(c) for c in zip(*rows)] if rows else None
print(json.dumps({'video': video.split('/')[-1], 'καρέ': n,
  'κινητό': {'καρέ': len(ph), 'L,R,πάνω,κάτω': ph[0] if ph else None, 'μετατόπιση px (L,R,πάνω,κάτω)': span(ph),
             'περιθώρια L/R/κάτω': (ph[0][0], W - 1 - ph[0][1], H - 1 - ph[0][3]) if ph else None},
  'σήμα αρχής': {'καρέ': len(introb), 'κουτί': introb[0] if introb else None, 'μετατόπιση px': span(introb), 'μέγ. διαφορά εικονοστοιχείου': maxdiff['intro']},
  'κάρτα τέλους': {'καρέ': len(endb), 'κουτί': endb[0] if endb else None, 'μετατόπιση px': span(endb), 'μέγ. διαφορά εικονοστοιχείου': maxdiff['end']}}, ensure_ascii=False))
