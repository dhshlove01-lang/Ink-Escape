# INK ESCAPE — 종이 찢어진 로고 5종 + 타이틀 팝업(`.title-card`) 프레임 3종 적용

## 파일

| 파일 | 내용 | 크기 |
|---|---|---|
| `ink_escape_torn_1_cutout_letters.png/.webp` | 1 종이 오려낸 3D 입체 레터링 | 1497 × 1017 RGBA |
| `ink_escape_torn_2_ransom_collage.png/.webp` | 2 랜섬노트 매거진 콜라주 | 1312 × 1108 RGBA |
| `ink_escape_torn_3_brush_sketch.png/.webp` | 3 찢어진 스케치북 + 거친 붓글씨 | 1341 × 1173 RGBA |
| `ink_escape_torn_4_dark_parchment.png/.webp` | 4 다크 양피지 고딕 세리프 | 1541 × 998 RGBA |
| `ink_escape_torn_5_clean_layered.png/.webp` | 5 화이트 종이 띠 + 볼드 산세리프 | 1331 × 893 RGBA |
| `title_card_frame_a.png/.webp` | A 다크 찢어진 종이 카드 (앞면까지 채운 프레임) | 1120 × 1400 RGBA |
| `title_card_frame_b.png/.webp` | B 크라프트 스케치북 콜라주 카드 (앞면까지 채운 프레임) | 1120 × 1400 RGBA |
| `title_card_frame_c.png/.webp` | C 크림 종이 띠 (가운데 완전 투명, 오버레이용) | 1120 × 1400 RGBA |
| `ink_escape_torn_sheet.png` | 로고 5종 비교 시트 (어두운 배경) | 검수용 |
| `ink_escape_torn_ingame_preview.png` | 실제 타이틀 화면 캡처에 로고 + 프레임을 얹은 미리보기 | 검수용 |
| `ink_escape_torn_logos.zip` | 위 파일 전부 + 이 문서 | 배포용 |

로고 5종 모두 **INK / ESCAPE 철자 확인 완료**, 배경 투명(알파), 바닥 그림자 제거 상태입니다.
프레임 A·B는 카드 앞면(어두운 종이)까지 그림에 들어 있고, C만 가운데가 뚫린 오버레이입니다.

## 1) 로고 교체

`src/config/assets.js`의 `'ui.logo': A + 'ui/logo.webp'` 경로는 그대로 두고 파일만 바꾸는 쪽이 제일 간단합니다.

```bash
# 고른 로고 하나를 logo.webp 로 덮어쓰기 (4번 예시)
cp ink_escape_torn_4_dark_parchment.webp assets/ui/logo.webp
```

`.png`로 쓰고 싶으면 `assets.js`의 경로를 `A + 'ui/logo.png'`로 바꾸고 png를 `assets/ui/`에 넣으면 됩니다.
`style.css`의 `h1.logo img { width: min(340px, 78%) }`는 손대지 않았습니다. 새 로고는 가로가 길어서(1.4~1.6배) 인게임 카드가 기존보다 조금 낮아집니다.

## 2) 타이틀 팝업 프레임

`style.css` **맨 아래**에 붙여 넣으세요. `.art-kit .title-card` 규칙보다 뒤에 와야 하고, 선택자를 `.title-card, .art-kit .title-card`로 같이 적어야 art-kit의 판때기(`--kit-panel-large`)를 덮습니다.

### 옵션 A — 다크 찢어진 종이 + 마스킹테이프

```css
/* ── 타이틀 팝업: 종이 프레임 A (다크 찢어진 종이) ── */
.title-card,
.art-kit .title-card {
  background: url('../assets/ui/title_card_frame_a.webp') center / 100% 100% no-repeat;
  border: 0;
  border-image: none;
  border-radius: 0;
  box-shadow: none;
  filter: drop-shadow(0 26px 40px rgba(0,0,0,.55));  /* 찢긴 실루엣을 따라가는 그림자 */
  padding: 58px 50px;
}
.title-card .title-top,
.art-kit .title-card .title-top { margin: -10px 0 10px; }
```

### 옵션 B — 크라프트 스케치북 콜라주

```css
/* ── 타이틀 팝업: 종이 프레임 B (크라프트 콜라주) ── */
.title-card,
.art-kit .title-card {
  background: url('../assets/ui/title_card_frame_b.webp') center / 100% 100% no-repeat;
  border: 0;
  border-image: none;
  border-radius: 0;
  box-shadow: none;
  filter: drop-shadow(0 26px 40px rgba(0,0,0,.55));
  padding: 58px 50px;
}
.title-card .title-top,
.art-kit .title-card .title-top { margin: -10px 0 10px; }
```

### 옵션 C — 크림 종이 띠 (오버레이, 가운데 투명)

```css
/* ── 타이틀 팝업: 종이 프레임 C (크림 종이 띠) ── */
.title-card,
.art-kit .title-card {
  background-color: var(--ink-2);
  background-image: url('../assets/ui/title_card_frame_c.webp');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  border: 0;
  border-image: none;
  border-radius: 0;
  box-shadow: none;
  filter: drop-shadow(0 26px 40px rgba(0,0,0,.5));
  width: min(620px, 100%);      /* 띠가 두꺼워서 카드를 조금 넓혔습니다 */
  padding: 78px 74px 68px;      /* 종이 띠 안쪽으로 내용을 밀어 넣는 여백 */
}
.title-card .title-top,
.art-kit .title-card .title-top { margin: -10px 0 10px; }
```

> C는 종이 띠 폭 때문에 카드가 560px이면 그래픽 선택 줄(`Graphics`)이 잘립니다. 위처럼 폭을 620px로 키우면 7개 버튼이 다 들어갑니다. 560px를 유지해야 하면 `padding: 88px 72px 70px`로 두고 선택 줄이 잘리는 것을 감수해야 합니다.

### 좁은 화면

카드 폭이 560px보다 좁아지면(모바일) 여백을 비율로 바꾸면 같은 비율이 유지됩니다.

```css
@media (max-width: 560px) {
  .title-card, .art-kit .title-card { padding: 10.4% 8.9%; }        /* A, B */
  /* C를 쓸 때는 */ /* padding: 12.6% 11.9% 11%; */
}
```

## 3) 왜 border-image(9-slice)가 아니라 background 100% 100%인가

프레임 모서리에 붙은 테이프와 스테이플이 9-slice 모서리 칸을 넘어가서, `border-image`로 자르면 테이프가 칸 경계에서 잘리거나 늘어나 찌그러집니다. 카드 전체를 배경 한 장으로 깔고 `background-size: 100% 100%`로 두면 찢긴 테두리가 카드 높이에 맞춰 자연스럽게 늘어납니다.

- 3종 모두 **1120 × 1400** (A·B는 카드 560px 기준 2배, C는 620px 기준 1.8배) 로 맞춰 두었습니다. 인게임 카드는 A·B가 560 × 700~772, C가 620 × 718 이라 세로로 0~10% 정도 늘어나는데, 종이 결이라 티가 나지 않습니다.
- 카드 높이가 크게 달라지는 화면이 생기면 `.title-card { aspect-ratio: 4 / 5; }`를 주거나 프레임을 그 비율로 다시 뽑으면 됩니다.

## 4) 버튼·입력칸은 손대지 않았습니다

기존 `.btn`, `.btn.primary`, `input`, `.howto-btn`(art-kit의 붓칠 버튼과 공책 종이 입력칸)이 이미 손그림 톤이라 종이 프레임과 잘 붙습니다. 그래서 버튼 CSS는 한 줄도 바꾸지 않았고, 프레임만 얹었을 때 글자가 읽히는지 실화면으로 확인했습니다.

필요하면 같이 맞출 수 있는 것:

```css
/* 종이 위에 얹힌 느낌만 조금 더 주고 싶을 때 (선택) */
.title-card input { box-shadow: 0 2px 0 rgba(0,0,0,.35), 0 8px 18px rgba(0,0,0,.35); }
```

## 5) 검증

- Ink-Escape 로컬 빌드를 헤드리스 Chromium(1600 × 900, 2배 렌더)으로 띄우고, `assets/ui/logo.webp` 요청을 새 로고로 바꿔치기한 뒤 위 CSS를 주입해 캡처했습니다.
- 5종 모두 카드 안에서 `INK` / `ESCAPE` 철자가 정확하고, 340px 폭에서 읽힙니다.
- 프레임 A·B·C 모두 카드 내용(그래픽/언어 선택 줄, 닉네임 입력, Create/Join/Solo, Controls/Options)이 종이 안쪽에 들어오는 것까지 확인했습니다. A·B는 카드 560 × 700~770, C는 620 × 718로 렌더됩니다.
- `ink_escape_torn_ingame_preview.png`가 그 캡처 원본입니다(상단 히어로가 프레임 A, 아래 4장이 B·B·C·A 조합).
