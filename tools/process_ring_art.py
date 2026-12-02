"""E 길게(잉크병 지우기·부활) 진행 링 그림 (2026-12-02 사용자, art/ui/erase_ring/ref_erase_ring.webp — 왼쪽 빈 링+지우개, 오른쪽 보라 채움 링)
  → assets/ui/erase_ring/empty.webp · fill.webp (정사각, 링 가운데 = 그림 가운데)
사용: python -I tools/process_ring_art.py   (Pillow, numpy)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from process_augment_art import remove_watermark, key_white, save, WM_OTHER  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'ui' / 'erase_ring' / 'ref_erase_ring.webp'
OUT = ROOT / 'assets' / 'ui' / 'erase_ring'


def square(rgba, cx, cy, r):
    out = np.zeros((2 * r, 2 * r, 4), np.uint8)
    y0, x0 = cy - r, cx - r
    sy0, sx0 = max(0, y0), max(0, x0)
    sy1, sx1 = min(rgba.shape[0], cy + r), min(rgba.shape[1], cx + r)
    out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = rgba[sy0:sy1, sx0:sx1]
    return out


def clear_hole(sq):
    """링 가운데 흰 구멍도 투명으로 (가장자리 흰 배경과 이어지지 않아 key_white 가 남김) — 가운데에서 이어진 흰색만"""
    from collections import deque
    h, w = sq.shape[:2]
    f = sq[..., :3].astype(np.int32)
    white = (f.min(-1) > 215) & (f.max(-1) - f.min(-1) < 25) & (sq[..., 3] > 0)
    seen = np.zeros((h, w), bool)
    q = deque([(h // 2, w // 2)])
    seen[h // 2, w // 2] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and white[ny, nx]:
                seen[ny, nx] = True
                q.append((ny, nx))
    grow = seen.copy()  # 경계 1px 도 (흰 번짐)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            grow |= np.roll(np.roll(seen, dy, 0), dx, 1) & (f.min(-1) > 170)
    sq[grow, 3] = 0
    return sq


def ring_center(rgba, x0, x1):
    """링 몸통(불투명)의 가로·세로 가운데 — 지우개 같은 장식은 위에만 있으니 아래 3/4 로 잰다"""
    a = rgba[:, x0:x1, 3] > 128
    ys, xs = np.nonzero(a)
    cx = int((xs.min() + xs.max()) / 2) + x0
    cy = int(ys.max() - (xs.max() - xs.min()) / 2)
    r = int((xs.max() - xs.min()) / 2) + 40  # 위에 얹힌 지우개까지
    return cx, cy, r


def main():
    rgba = key_white(remove_watermark(np.asarray(Image.open(SRC).convert('RGB')), WM_OTHER))
    w = rgba.shape[1]
    for name, (x0, x1) in {'empty': (0, w // 2), 'fill': (w // 2, w)}.items():
        cx, cy, r = ring_center(rgba, x0, x1)
        print(name, (cx, cy, r), save(clear_hole(square(rgba, cx, cy, r)), OUT / f'{name}.webp', 256))


if __name__ == '__main__':
    main()
