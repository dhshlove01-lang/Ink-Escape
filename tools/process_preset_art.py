"""내 프리셋 그림 (2026-12-02 사용자가 Gemini 로 뽑음) → 게임 이미지

  art/ui/presets/ref_panel.webp  → assets/ui/presets/panel.webp   "내 프리셋" 창 틀 (9-slice)
  art/ui/presets/ref_card.webp   → assets/ui/presets/card.webp    8칸 하나 (테이프 붙은 공책 종이)
  art/ui/presets/ref_icons.webp  → assets/ui/presets/album|pin|ribbon.webp · assets/ui/icons/eraser.webp

흰 배경 빼기·워터마크(✦) 되살리기는 증강 그림과 같은 방법 (tools/process_augment_art.py 의 함수를 그대로 씀).
사용: python -I tools/process_preset_art.py   (Pillow, numpy)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from process_augment_art import remove_watermark, key_white, trim, split_icons, save, WM_STRIP, WM_OTHER  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'art' / 'ui' / 'presets'
OUT = ROOT / 'assets' / 'ui'
ICONS = [('presets/album', 160), ('presets/pin', 160), ('presets/ribbon', 160), ('icons/eraser', 160)]


def load(name, wm):
    return remove_watermark(np.asarray(Image.open(SRC / f'{name}.webp').convert('RGB')), wm)


def main():
    print('panel', save(trim(key_white(load('ref_panel', WM_OTHER))), OUT / 'presets' / 'panel.webp', 1100))
    card = key_white(load('ref_card', WM_OTHER))
    # 왼쪽 스프링 구멍 틈으로 흰 배경 지우기가 종이 안까지 새어 들어간다 → 종이 몸통(원본 좌표)은 늘 불투명
    card[95:1135, 80:830, 3] = 255
    #  스프링 홈(만입)은 x 73 안쪽까지만 → 그보다 안쪽(x 76)이 비어 있는 줄은 샌 자리라 x 62~80 을 메운다
    leak = np.nonzero(card[95:1135, 76, 3] == 0)[0] + 95
    leak = np.unique(np.clip(np.concatenate([leak + d for d in range(-14, 15)]), 95, 1134))  # 위아래로 조금 넓혀 가장자리 홈까지
    card[leak, 52:80, 3] = 255
    print('card', save(trim(card), OUT / 'presets' / 'card.webp', 420))
    for (name, px), icon in zip(ICONS, split_icons(key_white(load('ref_icons', WM_STRIP)), len(ICONS))):
        s = max(icon.shape[:2])
        sq = np.zeros((s, s, 4), np.uint8)
        y0, x0 = (s - icon.shape[0]) // 2, (s - icon.shape[1]) // 2
        sq[y0:y0 + icon.shape[0], x0:x0 + icon.shape[1]] = icon
        print(name, save(sq, OUT / f'{name}.webp', px))


if __name__ == '__main__':
    main()
