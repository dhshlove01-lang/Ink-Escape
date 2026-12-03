"""게임 중 공지 그림 (2026-12-03 사용자가 Gemini 로 한 장에 뽑음) → 게임 이미지

  art/ui/announce/ref_sheet.webp (원본 896×1200, 흰 배경: 위 띠 4개 · 아래 아이콘 4×4) →
    assets/ui/announce/band_<info|warn|good|boss>.webp   공지 띠 (style.css .banner border-image 로 가로로 늘림)
    assets/ui/announce/<아이콘>.webp                     공지 아이콘 16개 (ui/dom.js Banner icon)

흰 배경 빼기·워터마크 되돌리기는 tools/process_augment_art.py 와 같은 방법 (그 파일의 함수를 씀).
사용: python -I tools/process_announce_art.py   (Pillow, numpy)
"""
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('aug_art', ROOT / 'tools' / 'process_augment_art.py')
A = importlib.util.module_from_spec(spec)
spec.loader.exec_module(A)

SRC = ROOT / 'art' / 'ui' / 'announce' / 'ref_sheet.webp'
OUT = ROOT / 'assets' / 'ui' / 'announce'
BANDS = ['info', 'warn', 'good', 'boss']
ICONS = [['start', 'onemin', 'door', 'frenzy'], ['down', 'revive', 'respawn', 'escape'],
         ['drop', 'medkit', 'levelup', 'cards'], ['boss', 'giant', 'well_erased', 'warn']]
# 워터마크(✦): 이 장은 작아서(896×1200) 별 자리·크기가 다른 장과 달라 되돌리기 계산이 안 맞음 →
#  별이 오른쪽 아래 경고 아이콘(주황 삼각형·검정 바탕) 위라, 원 안의 픽셀을 두 색 중 가까운 쪽으로 다시 칠한다
WM_CENTER, WM_R = (777, 1077), 30
ICON_PX = 128
BAND_PX = 1200


def runs(on, min_gap=6):
    out, s, gap = [], None, 0
    for i, v in enumerate(on):
        if v:
            if s is None:
                s = i
            gap = 0
        elif s is not None:
            gap += 1
            if gap >= min_gap:
                out.append((s, i - gap + 1))
                s, gap = None, 0
    if s is not None:
        out.append((s, len(on)))
    return out


def paint_out_watermark(rgb):
    a = rgb.astype(np.int32).copy()
    cx, cy = WM_CENTER
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    ring = (xx - cx) ** 2 + (yy - cy) ** 2 < (WM_R + 14) ** 2
    disk = (xx - cx) ** 2 + (yy - cy) ** 2 < WM_R ** 2
    orange_px = ring & ~disk & (a[..., 0] - a[..., 1] > 60) & (a[..., 0] > 180)
    orange = np.median(a[orange_px], axis=0)
    dark = np.median(a[ring & ~disk & (a.max(-1) < 60)], axis=0)
    is_orange = disk & (a[..., 0] - a[..., 1] > 40) & (a[..., 0] > 150)
    a[is_orange] = orange
    a[disk & ~is_orange] = dark
    return a.astype(np.uint8)


def main():
    rgb = paint_out_watermark(np.asarray(Image.open(SRC).convert('RGB')))
    rgba = A.key_white(rgb)
    on = (rgba[..., 3] > 8).sum(1) > 3
    rows = [r for r in runs(on, 6) if r[1] - r[0] > 40]
    if len(rows) != 8:
        raise SystemExit(f'줄이 8개(띠 4 + 아이콘 4)가 아님: {rows}')
    for name, (y0, y1) in zip(BANDS, rows[:4]):
        print('band', name, A.save(A.trim(rgba[y0:y1]), OUT / f'band_{name}.webp', BAND_PX))
    for keys, (y0, y1) in zip(ICONS, rows[4:]):
        for key, icon in zip(keys, A.split_icons(rgba[y0:y1], 4)):
            s = max(icon.shape[:2])
            sq = np.zeros((s, s, 4), np.uint8)
            oy, ox = (s - icon.shape[0]) // 2, (s - icon.shape[1]) // 2
            sq[oy:oy + icon.shape[0], ox:ox + icon.shape[1]] = icon
            print('icon', key, A.save(sq, OUT / f'{key}.webp', ICON_PX))


if __name__ == '__main__':
    main()
