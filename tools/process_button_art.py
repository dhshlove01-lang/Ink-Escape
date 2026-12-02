"""술래 화면 버튼 판 그림 (2026-12-02 사용자가 Gemini 로 뽑음) → 게임 이미지

  art/ui/buttons/ref_spawn_boss_allin.webp (세로로 3장: 빨강 SPAWN · 보라 보스(뿔) · 주황 올인(불꽃))
    → assets/ui/buttons/spawn.webp · boss.webp · allin.webp
  art/ui/buttons/ref_inkwell.webp → assets/ui/buttons/inkwell.webp
흰 배경 빼기·워터마크(✦) 되살리기는 tools/process_augment_art.py 함수. 판 테두리 위치(9-slice 자르는 값)는 실행할 때 찍어 준다.
사용: python -I tools/process_button_art.py   (Pillow, numpy)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from process_augment_art import remove_watermark, key_white, trim, save  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'ui' / 'buttons'
OUT = ROOT / 'assets' / 'ui' / 'buttons'


def split_rows(rgba, count):
    """투명한 가로 틈으로 나뉜 그림 count 개 (위에서부터)"""
    on = (rgba[..., 3] > 8).sum(1) > 4
    runs, start = [], None
    for y, v in enumerate(on):
        if v and start is None:
            start = y
        if not v and start is not None:
            runs.append((start, y))
            start = None
    if start is not None:
        runs.append((start, len(on)))
    runs = sorted(sorted(runs, key=lambda r: r[1] - r[0], reverse=True)[:count])
    return [trim(rgba[y0:y1]) for y0, y1 in runs]


def plate_box(rgba):
    """판(검은 테두리 네모)의 위·아래 줄: 가로로 길게 이어진 어두운 줄"""
    a = rgba[..., 3] > 128
    dark = a & (rgba[..., :3].max(-1) < 90)
    rows = np.nonzero(dark.sum(1) > rgba.shape[1] * 0.6)[0]
    return int(rows.min()), int(rows.max()), rgba.shape[0], rgba.shape[1]


def split_emblem(btn, top, bottom, frac):
    """판 왼쪽 문양 칸(위아래 전체 높이 그대로)을 따로 떼고, 판의 그 자리는 오른쪽 크레용 결로 메운다.
    게임은 판을 늘려 깔고 문양 칸을 원래 비율로 왼쪽에 얹는다 — 높이가 같아 위아래 테두리 선이 그대로 이어진다."""
    h, w = btn.shape[:2]
    x1 = int(w * frac)
    emblem = btn[:, :x1].copy()
    plate = btn.copy()
    y0, y1 = top + 6, bottom - 6
    plate[y0:y1, int(w * 0.02):x1] = btn[y0:y1, x1 + 40:x1 + 40 + x1 - int(w * 0.02)]
    return plate, emblem


def main():
    rgb = remove_watermark(np.asarray(Image.open(SRC / 'ref_spawn_boss_allin.webp').convert('RGB')), (-5, -5, 24, 0.30))
    for name, btn in zip(['spawn', 'boss', 'allin'], split_rows(key_white(rgb), 3)):
        top, bottom, h, w = plate_box(btn)
        plate, emblem = split_emblem(btn, top, bottom, 0.22)
        print(name, save(plate, OUT / f'{name}.webp', 900), 'emblem', save(emblem, OUT / f'{name}_emblem.webp', 256), 'plate top/bottom/h:', top, bottom, h)
    rgb = remove_watermark(np.asarray(Image.open(SRC / 'ref_inkwell.webp').convert('RGB')), (17, 13, 22, 0.30))
    ink = trim(key_white(rgb))
    top, bottom, h, w = plate_box(ink)
    plate, emblem = split_emblem(ink, top, bottom, 0.15)
    print('inkwell', save(plate, OUT / 'inkwell.webp', 1400), 'emblem', save(emblem, OUT / 'inkwell_emblem.webp', 256), 'plate top/bottom/h:', top, bottom, h)


if __name__ == '__main__':
    main()
