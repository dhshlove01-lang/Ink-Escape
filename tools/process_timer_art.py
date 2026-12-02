"""시간 옆 타이머 바 그림 (2026-12-02 사용자가 뽑음, art/ui/timer/ref_timer_bar.webp — 위: 빈 틀, 아래: 채움 막대)
  → assets/ui/timer/frame.webp (흰 배경 지움, 위아래 조금 여백) · assets/ui/timer/fill.webp (색 있는 크레용 부분만, 테두리 선·흰 틈은 투명)
사용: python -I tools/process_timer_art.py   (Pillow, numpy)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from process_augment_art import key_white, trim, save  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'ui' / 'timer' / 'ref_timer_bar.webp'
OUT = ROOT / 'assets' / 'ui' / 'timer'


def main():
    rgb = np.asarray(Image.open(SRC).convert('RGB'))
    frame = trim(key_white(np.ascontiguousarray(rgb[100:340])), pad=2)
    print('frame', save(frame, OUT / 'frame.webp', 1100))
    # 채움: 바깥 검은 테두리 안쪽만 잘라, 채도 있는 크레용만 남긴다 (흰 종이·검은 선 = 투명)
    f = rgb[492:598, 86:1286].astype(np.float32)
    sat = f.max(-1) - f.min(-1)
    a = np.clip((sat - 40) / 50, 0, 1)
    fill = np.dstack([f, a * 255]).astype(np.uint8)
    print('fill', save(fill, OUT / 'fill.webp', 1000))


if __name__ == '__main__':
    main()
