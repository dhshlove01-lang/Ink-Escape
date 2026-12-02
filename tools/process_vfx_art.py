"""보스 맞을 때 효과 그림 (2026-12-02 사용자, art/ui/vfx/ref_boss_hit.webp — 스티커 3개: 잉크 폭발 · 찢어진 종이 별 · 크레용 충격 별)
  → assets/vfx/boss_hit_1~3.webp (정사각 256px, 스티커 흰 테두리는 남기고 바깥 흰 배경만 지움)
사용: python -I tools/process_vfx_art.py   (Pillow, numpy)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from process_augment_art import remove_watermark, key_white, split_icons, save, WM_OTHER  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'ui' / 'vfx' / 'ref_boss_hit.webp'
OUT = ROOT / 'assets' / 'vfx'


def main():
    rgba = key_white(remove_watermark(np.asarray(Image.open(SRC).convert('RGB')), WM_OTHER))
    for i, icon in enumerate(split_icons(rgba, 3), 1):
        s = max(icon.shape[:2])
        sq = np.zeros((s, s, 4), np.uint8)
        y0, x0 = (s - icon.shape[0]) // 2, (s - icon.shape[1]) // 2
        sq[y0:y0 + icon.shape[0], x0:x0 + icon.shape[1]] = icon
        print(i, save(sq, OUT / f'boss_hit_{i}.webp', 256))


if __name__ == '__main__':
    main()
