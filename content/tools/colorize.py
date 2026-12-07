"""Colour the book's line drawings: gap-closed flood fill from seed points, multiplied under the original lines.
usage: python3 colorize.py seeds.json src_dir out_dir [name ...]
seeds.json: {"fig-355": [[x, y, "shirt"], ...], ...}
"""
import json, os, struct, subprocess, sys, tempfile
from collections import deque

PAL = {
    'skin': (236, 190, 152), 'skin2': (226, 176, 138),
    'hair': (92, 64, 48),
    'shirt': (120, 152, 186), 'shirt2': (176, 112, 96), 'vest': (122, 140, 102),
    'pants': (86, 92, 112), 'pants2': (120, 104, 88),
    'shroud': (244, 236, 216), 'cloth': (238, 226, 200), 'sheet': (232, 236, 240),
    'wood': (196, 152, 104), 'wood2': (168, 124, 84),
    'water': (156, 200, 224), 'metal': (182, 190, 196), 'copper': (200, 132, 84),
    'earth': (186, 156, 118), 'earth2': (160, 128, 92), 'pit': (120, 94, 70),
    'grass': (168, 186, 128), 'shoe': (90, 70, 60), 'red': (176, 60, 56), 'cap': (176, 60, 56),
    'label': (255, 255, 255), 'floor': (232, 222, 206),
}
PAPER = (251, 250, 248)
INK_T = 150      # gray below this = line
GAP = 5          # dilation radius used to close gaps in sketchy lines


def read_bmp(path):
    b = open(path, 'rb').read()
    off = struct.unpack_from('<I', b, 10)[0]
    w, h = struct.unpack_from('<ii', b, 18)
    bpp = struct.unpack_from('<H', b, 28)[0]
    bot = h > 0; h = abs(h)
    step = bpp // 8
    stride = (w * step + 3) & ~3
    g = bytearray(w * h)
    for y in range(h):
        row = off + (h - 1 - y if bot else y) * stride
        for x in range(w):
            p = row + x * step
            g[y * w + x] = (b[p] * 29 + b[p + 1] * 150 + b[p + 2] * 77) >> 8
    return w, h, g


def write_bmp(path, w, h, rgb):
    stride = (w * 3 + 3) & ~3
    out = bytearray(b'BM' + struct.pack('<IHHI', 54 + stride * h, 0, 0, 54) +
                    struct.pack('<IiiHHIIiiII', 40, w, h, 1, 24, 0, stride * h, 2835, 2835, 0, 0))
    pad = b'\0' * (stride - w * 3)
    for y in range(h - 1, -1, -1):
        r = rgb[y * w * 3:(y + 1) * w * 3]
        row = bytearray(w * 3)
        row[0::3] = r[2::3]; row[1::3] = r[1::3]; row[2::3] = r[0::3]
        out += row + pad
    open(path, 'wb').write(out)


def dilate(w, h, mask, r):
    rows = []
    for y in range(h):
        m = int.from_bytes(bytes(mask[y * w:(y + 1) * w]).replace(b'\x01', b'\x01'), 'little') if False else 0
        bits = 0
        seg = mask[y * w:(y + 1) * w]
        for x in range(w):
            if seg[x]:
                bits |= 1 << x
        acc = bits
        for k in range(1, r + 1):
            acc |= (bits << k) | (bits >> k)
        rows.append(acc & ((1 << w) - 1))
    out = []
    for y in range(h):
        acc = 0
        for k in range(-r, r + 1):
            if 0 <= y + k < h:
                acc |= rows[y + k]
        out.append(acc)
    res = bytearray(w * h)
    for y in range(h):
        v = out[y]
        for x in range(w):
            if (v >> x) & 1:
                res[y * w + x] = 1
    return res


DEBUG = os.environ.get('DEBUG')
FONT = {'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001',
        '5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111'}


def debug(w, h, g, comps, order, dst):
    import colorsys
    rgb = bytearray(w * h * 3)
    for i in range(w * h):
        v = g[i]; rgb[i*3:i*3+3] = bytes((v, v, v))
    for rank, k in enumerate(order):
        r, gg, b = colorsys.hsv_to_rgb((rank * 0.137) % 1, .45, 1)
        for n in comps[k]:
            rgb[n*3:n*3+3] = bytes((int(r*255), int(gg*255), int(b*255)))
    for rank, k in enumerate(order):
        pix = comps[k]
        cx = sum(p % w for p in pix) // len(pix); cy = sum(p // w for p in pix) // len(pix)
        # snap centroid into the region
        best = min(pix[::max(1, len(pix)//400)], key=lambda p: (p % w - cx) ** 2 + (p // w - cy) ** 2)
        cx, cy = best % w, best // w
        txt = str(rank); sc = 2
        x0 = cx - len(txt) * 4 * sc // 2
        for j, ch in enumerate(txt):
            for bi, bit in enumerate(FONT[ch]):
                if bit == '1':
                    for dy in range(sc):
                        for dx in range(sc):
                            x = x0 + j * 4 * sc + (bi % 3) * sc + dx; y = cy - 5 + (bi // 3) * sc + dy
                            if 0 <= x < w and 0 <= y < h:
                                rgb[(y*w+x)*3:(y*w+x)*3+3] = b'\xc0\x00\x00'
    tmp = tempfile.mkdtemp(); out = os.path.join(tmp, 'd.bmp')
    write_bmp(out, w, h, rgb)
    subprocess.run(['sips', '-s', 'format', 'jpeg', out, '--out', dst], check=True, capture_output=True)


def blur(w, h, a, r):
    def pass_(a, w, h, stride_in_row):
        out = [0] * len(a)
        for y in range(h):
            row = a[y * w:(y + 1) * w]
            pre = [0]
            for v in row: pre.append(pre[-1] + v)
            for x in range(w):
                lo, hi = max(0, x - r), min(w, x + r + 1)
                out[y * w + x] = (pre[hi] - pre[lo]) // (hi - lo)
        return out
    a = pass_(a, w, h, 1)
    t = [a[y * w + x] for x in range(w) for y in range(h)]  # transpose
    t = pass_(t, h, w, 1)
    return [t[x * h + y] for y in range(h) for x in range(w)]


def colorize(src, seeds, dst, gap=GAP):
    tmp = tempfile.mkdtemp()
    bmp = os.path.join(tmp, 'a.bmp')
    subprocess.run(['sips', '-s', 'format', 'bmp', src, '--out', bmp], check=True, capture_output=True)
    w, h, g = read_bmp(bmp)
    ink = bytearray(1 if v < INK_T else 0 for v in g)
    closed = dilate(w, h, ink, gap)
    label = bytearray(w * h)
    # outside of the drawing: reachable from the border through a heavily closed line mask
    big = dilate(w, h, ink, gap + 3)
    bg = bytearray(w * h)
    q = deque(i for i in list(range(w)) + list(range((h - 1) * w, h * w)) + list(range(0, w * h, w)) + list(range(w - 1, w * h, w)) if not big[i])
    for i in q: bg[i] = 1
    while q:
        p = q.popleft(); px = p % w
        for n in (p - 1 if px else -1, p + 1 if px < w - 1 else -1, p - w, p + w):
            if 0 <= n < w * h and not bg[n] and not big[n]:
                bg[n] = 1; q.append(n)
    for _ in range(gap + 3):
        add = [n for p in range(w * h) if bg[p] for n in (p - 1, p + 1, p - w, p + w) if 0 <= n < w * h and not bg[n] and not ink[n]]
        for n in add: bg[n] = 1
    names = [None]
    polys = [sd for sd in seeds if sd[0] == 'poly']
    regs = [sd for sd in seeds if sd[0] == 'r']
    seeds = [sd for sd in seeds if sd[0] not in ('poly', 'r')]
    comp = [0] * (w * h); comps = []
    for i in range(w * h):
        if closed[i] or bg[i] or comp[i]:
            continue
        cid = len(comps) + 1; q = deque([i]); comp[i] = cid; pix = [i]
        while q:
            p = q.popleft(); px = p % w
            for n in (p - 1 if px else -1, p + 1 if px < w - 1 else -1, p - w, p + w):
                if 0 <= n < w * h and not comp[n] and not closed[n] and not bg[n]:
                    comp[n] = cid; q.append(n); pix.append(n)
        comps.append(pix)
    order = sorted(range(len(comps)), key=lambda k: -len(comps[k]))
    order = [k for k in order if len(comps[k]) >= 250]
    if DEBUG:
        debug(w, h, g, comps, order, dst)
        return
    for _, idx, name in regs:
        names.append(name); lid = len(names) - 1
        for n in comps[order[idx]]:
            label[n] = lid
    for x, y, name, *opt in seeds:
        names.append(name)
        lid = len(names) - 1
        x, y = int(x), int(y)
        i = y * w + x
        if closed[i]:  # nudge to nearest open pixel
            best = None
            for dy in range(-8, 9):
                for dx in range(-8, 9):
                    j = (y + dy) * w + x + dx
                    if 0 <= y + dy < h and 0 <= x + dx < w and not closed[j] and (best is None or dx * dx + dy * dy < best[0]):
                        best = (dx * dx + dy * dy, j)
            if not best:
                print('  seed on line', name, x, y); continue
            i = best[1]
        if label[i]:
            continue
        q = deque([i]); label[i] = lid; got = [i]; edge = False
        while q:
            p = q.popleft()
            px = p % w
            if px < 2 or px > w - 3 or p < 2 * w or p >= (h - 2) * w:
                edge = True
            for n in (p - 1 if px else -1, p + 1 if px < w - 1 else -1, p - w, p + w):
                if 0 <= n < w * h and not label[n] and not closed[n]:
                    label[n] = lid; q.append(n); got.append(n)
        if edge and not opt:
            print('  LEAK', os.path.basename(src), name, x, y, len(got))
            for n in got: label[n] = 0
    for _, pts, name in polys:
        names.append(name); lid = len(names) - 1
        ys = [p[1] for p in pts]
        for y in range(max(0, min(ys)), min(h, max(ys) + 1)):
            xs = []
            for k in range(len(pts)):
                (x1, y1), (x2, y2) = pts[k], pts[(k + 1) % len(pts)]
                if (y1 <= y < y2) or (y2 <= y < y1):
                    xs.append(x1 + (y - y1) * (x2 - x1) / (y2 - y1))
            xs.sort()
            for a, b in zip(xs[0::2], xs[1::2]):
                for x in range(max(0, int(a)), min(w, int(b) + 1)):
                    if not bg[y * w + x]:
                        label[y * w + x] = lid
    # grow labels through the dilated band up to the real lines
    front = deque(i for i in range(w * h) if label[i])
    dist = {}
    for _ in range(gap + 2):
        nxt = deque()
        while front:
            p = front.popleft(); px = p % w
            for n in (p - 1 if px else -1, p + 1 if px < w - 1 else -1, p - w, p + w):
                if 0 <= n < w * h and not label[n] and not ink[n]:
                    label[n] = label[p]; nxt.append(n)
        front = nxt
    lay = [[0] * (w * h) for _ in range(3)]
    for i in range(w * h):
        c = PAL[names[label[i]]] if label[i] else PAPER
        lay[0][i], lay[1][i], lay[2][i] = c
    lay = [blur(w, h, ch, 3) for ch in lay]
    rgb = bytearray(w * h * 3)
    for i in range(w * h):
        c = (lay[0][i], lay[1][i], lay[2][i])
        t = min(255, g[i] * 1.08) / 255
        t = t ** 1.8
        # lines go warm dark brown rather than pure black
        rgb[i * 3] = int(c[0] * t + 46 * (1 - t))
        rgb[i * 3 + 1] = int(c[1] * t + 30 * (1 - t))
        rgb[i * 3 + 2] = int(c[2] * t + 26 * (1 - t))
    out = os.path.join(tmp, 'b.bmp')
    write_bmp(out, w, h, rgb)
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '88', out, '--out', dst], check=True, capture_output=True)


if __name__ == '__main__':
    seeds = json.load(open(sys.argv[1]))
    src, out = sys.argv[2], sys.argv[3]
    only = sys.argv[4:]
    for name, sd in seeds.items():
        if only and name not in only:
            continue
        gap = GAP
        if sd and sd[0] and sd[0][0] == 'gap':
            gap = sd[0][1]; sd = sd[1:]
        colorize(os.path.join(src, name + '.jpg'), sd, os.path.join(out, name + '.jpg'), gap)
        print('done', name)
