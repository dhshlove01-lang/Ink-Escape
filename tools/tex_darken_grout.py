"""바닥 텍스처의 금색 줄눈만 어둡게 한다 (궁전 조명에서 흰 격자선처럼 뜨던 것 — 2026-11-29).

사용: python tools/tex_darken_grout.py <입력.webp> <출력.webp> [--gain 0.35] [--sat 0.6]
- 금색 = R ≥ G ≥ B 이고 따뜻한(R-B ≥ 18) 밝은 픽셀. 대리석(검정·보라 결)은 B 가 높아 건드리지 않는다.
- 빨간 마름모 장식(R 이 G 보다 훨씬 큼)은 남긴다.
- gain: 줄눈 밝기 배율, sat: 줄눈 채도 배율 (금색 → 어두운 청동).
"""
import sys

from PIL import Image


def darken(src, dst, gain=0.35, sat=0.6):
    im = Image.open(src).convert('RGB')
    px = im.load()
    w, h = im.size
    n = 0
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            lum = 0.3 * r + 0.59 * g + 0.11 * b
            # 따뜻한 밝은 색(금색 줄눈과 그 하이라이트). 대리석 보라 결은 B 가 높아 빠진다
            gold = r >= g >= b and r - b >= 18 and lum > 50 and r - g < 70
            if not gold:
                continue
            k = min(1.0, (lum - 50) / 40.0)  # 밝을수록 많이 (경계는 부드럽게)
            gray = lum
            nr = gray + (r - gray) * sat
            ng = gray + (g - gray) * sat
            nb = gray + (b - gray) * sat
            m = 1 - (1 - gain) * k
            px[x, y] = (round(r + (nr * m - r) * k), round(g + (ng * m - g) * k), round(b + (nb * m - b) * k))
            n += 1
    im.save(dst, 'WEBP', quality=90)
    print(f'{n} px ({n * 100 / (w * h):.1f}%) darkened')


if __name__ == '__main__':
    args = sys.argv[1:]
    opts = {'--gain': 0.35, '--sat': 0.6}
    pos = []
    i = 0
    while i < len(args):
        if args[i] in opts:
            opts[args[i]] = float(args[i + 1])
            i += 2
        else:
            pos.append(args[i])
            i += 1
    darken(pos[0], pos[1], opts['--gain'], opts['--sat'])
