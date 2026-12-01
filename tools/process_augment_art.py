"""증강 그림 (2026-12-01 사용자가 Gemini 로 뽑음) → 게임 이미지

  art/ui/augments/ref_*.webp (원본, 흰 배경) →
    assets/ui/augments/<증강 키>.webp   아이콘 20개 (한 장에 5개씩 4장을 잘라서)
    assets/ui/augments/panel_player.webp · panel_tagger.webp   증강 고르는 창 배경
    assets/ui/augments/card_player.webp · card_tagger.webp     카드 바탕

- 흰 배경 빼기: 그림 가장자리에서 이어진 흰색만 지운다(flood fill) → 그림 안의 흰색(주먹밥·종이)은 남는다.
  경계의 섞인 픽셀은 흰색이 섞인 만큼 반투명으로 + 흰 번짐을 빼서 어두운 화면에 흰 테두리가 안 생기게.
- 워터마크(✦): Gemini 는 오른쪽 아래 같은 자리(오른쪽에서 120px, 아래에서 116px)에 반투명 흰 별을 찍는다 →
  별 모양·투명도로 원래 색을 거꾸로 계산 (아래 WM_*)

사용: python -I tools/process_augment_art.py   (Pillow, numpy)
"""
from pathlib import Path
from collections import deque

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'ui' / 'augments'
OUT = ROOT / 'assets' / 'ui' / 'augments'

ICON_STRIPS = [
    ('ref_player_1to5', ['tummy', 'snack', 'paws', 'pierce', 'eraserShot']),
    ('ref_player_6to10', ['heart', 'cheer', 'eraserPro', 'swift', 'rescue']),
    ('ref_tagger_1to5', ['pencil', 'sharpener', 'twin', 'thick', 'sharp']),
    ('ref_tagger_6to10', ['wind', 'recycle', 'bigBrush', 'sticky', 'shadow']),
]
PANELS = [('ref_panel_player', 'panel_player', 1100), ('ref_panel_tagger', 'panel_tagger', 1100),
          ('ref_card_player', 'card_player', 420), ('ref_card_tagger', 'card_tagger', 420)]
ICON_PX = 160  # 카드에서 58px · HUD 30px 로 쓴다 (화면 배율 2 까지 또렷하게)

# 워터마크(✦): Gemini 가 반투명 흰 별(4갈래, astroid 모양)을 겹쳐 찍는다 → 별 모양·투명도를 알면 원래 색을 거꾸로 계산해 되살린다
#  (지우고 메우는 것과 달리 테두리 선·그림이 번지지 않는다). 자리 = 오른쪽에서 120px, 아래에서 116px + 아래 dx·dy.
#  자리·크기는 그림 종류마다 매끈해지는 쪽으로 맞춘 것 (2026-12-01): 아이콘 줄(2000×496) / 창·카드
WM_STRIP = (3.5, -0.5, 25.5, 0.30)  # dx, dy, 반지름, 투명도 (투명도는 눈으로 비교해 0.30 — 별이 안 보임)
WM_OTHER = (-0.5, -4.5, 26.0, 0.30)


def remove_watermark(a: np.ndarray, fit) -> np.ndarray:
    dx, dy, R, alpha = fit
    h, w = a.shape[:2]
    cx, cy = w - 120 + dx, h - 116 + dy
    yy, xx = np.mgrid[0:h, 0:w]
    s = (np.abs(xx - cx) / R) ** (2 / 3) + (np.abs(yy - cy) / R) ** (2 / 3)
    m = (np.clip((1 - s) * R + 0.5, 0, 1) * alpha)[..., None]
    return np.clip((a.astype(np.float32) - 255 * m) / (1 - m), 0, 255).astype(np.uint8)


def key_white(rgb: np.ndarray) -> np.ndarray:
    """가장자리에서 이어진 흰 배경 → 투명 (RGBA 반환)"""
    f = rgb.astype(np.float32)
    mn, mx = f.min(-1), f.max(-1)
    white = (mn > 222) & (mx - mn < 22)
    h, w = white.shape
    bg = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not bg[y, x]:
                bg[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and white[ny, nx] and not bg[ny, nx]:
                bg[ny, nx] = True
                q.append((ny, nx))
    alpha = np.where(bg, 0.0, 1.0)
    # 배경과 맞닿은 2px 띠: 밝은 만큼 반투명 + 흰 번짐 빼기
    edge = np.zeros_like(bg)
    for dy in (-2, -1, 0, 1, 2):
        for dx in (-2, -1, 0, 1, 2):
            edge |= np.roll(np.roll(bg, dy, 0), dx, 1)
    edge &= ~bg
    a_edge = np.clip((255 - mn) / (255 - 150), 0.0, 1.0)
    alpha = np.where(edge, np.minimum(alpha, a_edge), alpha)
    col = f.copy()
    sel = edge & (alpha > 0.02)
    col[sel] = (f[sel] - 255 * (1 - alpha[sel][:, None])) / alpha[sel][:, None]
    out = np.dstack([col.clip(0, 255), alpha * 255]).astype(np.uint8)
    return out


def trim(rgba: np.ndarray, pad: int = 4) -> np.ndarray:
    ys, xs = np.nonzero(rgba[..., 3] > 8)
    y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + pad + 1)
    return rgba[y0:y1, x0:x1]


def split_icons(rgba: np.ndarray, count: int):
    """투명한 세로 틈으로 나뉜 그림 count 개"""
    cols = (rgba[..., 3] > 8).sum(0)
    on = cols > 4
    runs, start = [], None
    for x, v in enumerate(on):
        if v and start is None:
            start = x
        if not v and start is not None:
            runs.append((start, x))
            start = None
    if start is not None:
        runs.append((start, len(on)))
    runs = sorted(sorted(runs, key=lambda r: r[1] - r[0], reverse=True)[:count])
    if len(runs) != count:
        raise SystemExit(f'아이콘 {count}개로 안 나뉨: {runs}')
    return [trim(rgba[:, x0:x1]) for x0, x1 in runs]


def save(rgba: np.ndarray, path: Path, long_side: int):
    im = Image.fromarray(rgba, 'RGBA')
    k = long_side / max(im.size)
    if k < 1:
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, 'WEBP', quality=90, method=6)
    return im.size


def main():
    for src, keys in ICON_STRIPS:
        rgb = remove_watermark(np.asarray(Image.open(SRC / f'{src}.webp').convert('RGB')), WM_STRIP)
        for key, icon in zip(keys, split_icons(key_white(rgb), len(keys))):
            # 정사각으로 (가운데 맞춤)
            s = max(icon.shape[:2])
            sq = np.zeros((s, s, 4), np.uint8)
            y0, x0 = (s - icon.shape[0]) // 2, (s - icon.shape[1]) // 2
            sq[y0:y0 + icon.shape[0], x0:x0 + icon.shape[1]] = icon
            print(key, save(sq, OUT / f'{key}.webp', ICON_PX))
    for src, name, size in PANELS:
        rgb = remove_watermark(np.asarray(Image.open(SRC / f'{src}.webp').convert('RGB')), WM_OTHER)
        print(name, save(trim(key_white(rgb)), OUT / f'{name}.webp', size))


if __name__ == '__main__':
    main()
