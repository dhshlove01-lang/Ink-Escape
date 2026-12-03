# 만들 에셋 목록 · ComfyUI 기록 (2026-11-30 HANDOFF.md 에서 옮김)

넣는 법: `assets/models/<이름>.glb` + `config/models.js` 에 한 줄 (자세히는 각 목록). 2D·효과음도 같은 파일에.

## 사용자 메모 (2026-11-27)
- 배경(궁전 벽·바닥·천장 등)은 **잉크로 그린 느낌**으로 사용자가 나중에 바꿀 예정. 지금 텍스처(`assets/tex/palace_*`)·시작 화면 배경은 임시로 본다.

## 3D 오브젝트 부족 목록 (사용자가 나중에 3D 로 만들어 줌 — 2026-11-27 기록)

지금은 코드 도형·2D 그림으로 대신 그리는 것들. GLB 를 받으면 `assets/models/<이름>.glb` + `config/models.js` 에 `prop('<이름>', 크기)` 한 줄, 쓰는 곳은 `placeModel('<이름>', { fallback: 지금 도형 })` 으로 바꾸면 된다 (못 받으면 지금 도형 그대로).

| 오브젝트 | 지금 | 쓰는 곳 | 메모 |
| --- | --- | --- | --- |
| 1인칭 그립 손 (4종) | 둥근 주먹 앞발 GLB | `render/AnimalModels.js createViewModel` (`PAW_RIG`) | 손가락이 손잡이를 말아 쥔 모양. 참고 `art/style/reference/fps_viewmodel_ref.jpg` (2026-11-29) |
| 총 (낙서 장식판) | 지금 `gun.glb` | `config/models.js gun` | 참고 그림처럼 흰 낙서·문양이 그려진 총몸·레드도트 (2026-11-29) |
| 탄피 (5.56mm) | 황동 원기둥 | `player/Shells.js` | 아주 작음(실제 4.5cm × 1.6배). 1인칭 오른쪽 배출 |
| 지우개 수류탄 폭발 조각 | 분홍·흰 상자 26개 | `player/Effects.js boom()` | 지우개 부스러기 조각 1~2종이면 충분 |
| 몬스터 처치 연기 | 흰 공 | `Effects.js puff()` | 종이·잉크 연기 느낌 |
| 탈출문 X자 사슬 | 고리 도형 반복 | `render/EscapeGate.js buildChains` | 사슬 고리 1개(반복 배치) 또는 X자 사슬 한 덩어리 |
| 샹들리에 매다는 사슬 | 검은 원기둥 | `render/PalaceBuilder.js` | 천장(14m)~샹들리에 위(7.5m), 세로로 긴 사슬 |
| 로비 술래 연필 (바닥 낙서용) | 원기둥·원뿔 | `ui/CharacterStage.js makePencil` | 손에 쥐는 노란 연필 (보스 연필 공격 GLB 와 다른, 작은 것) |
| 일반 몬스터 원거리 탄 | 2D 그림(속성 색) | `player/MonsterRenderer.js` | 보스 탄은 GLB(연필 창·잉크 폭탄). 일반용은 작은 잉크 방울 5색 |
| 몬스터 오라 입자 | ✅ 2026-11-29 둥근 흐린 점(코드 그림 `auraDot`) + 올라가며 나타났다 사라짐 | `MonsterRenderer.js` (aura Points) | 원하면 잉크 방울 그림(2D)으로 바꿀 수 있음 |
| 문 너머 막힌 벽 | 검은 상자 | `EscapeGate.js` (back) | 열리면 보이는 탈출 통로 끝 (빛나는 출구) |
| 궁전 안쪽 벽(왕좌의 방 ㄱ자 벽) | 궁전 벽 텍스처 상자 | `SceneBuilder` | ✅ 2026-11-29 벽 몰딩 패널 GLB(`arch_wall_molding`)를 궁전 둘레·미로 방벽에 깔았다. ㄱ자 벽 모서리용 조각은 아직 없음 |
| 보급 상자 착지 표시·술래 지도 아이콘 | 2D 그림 | `render/SupplyCrates.js`, `TopDownMap` | 3D 는 이미 GLB. 회복 상자용 아이콘(초록)이 따로 없음 |
| 1인칭 레드도트 점·총구 불꽃 | 2D 스프라이트 | `player/Weapon.js` | 그대로 둬도 됨 (2D 가 맞는 효과) |
| 캐릭터 애니메이션 | 달리기·걷기만 | `CharacterRig` | idle·피격·사망·재장전·부활 클립, 술래 악마는 클립 없음 |

## 맵 3 낮 미술실 오브젝트 목록 (2026-11-30 — 사용자가 ComfyUI 로 만들어 교체)

방식(사용자 결정 11-30): **AI 가 임시 소품(코드 도형)으로 맵을 먼저 짜고, 사용자가 아래 목록을 3D 로 만들어 바꿔 끼운다.** 넣는 법은 위 3D 목록과 같다: `assets/models/<이름>.glb` + `config/models.js` 에 `prop('<이름>', 크기)` 한 줄 → 임시 도형이 자동으로 바뀐다.
- **파일 조건**: GLB 하나 = 물체 하나, 앞면이 +Z, 바닥에 놓이는 물체는 밑면이 y=0 쪽(코드가 맞춰 주니 대충이면 됨), 크기는 아무래도 됨(코드가 "긴 변" 으로 맞춤). 텍스처 1024px 이하, 파일 1MB 안팎(지금 소품 300~900KB).
- **분위기**: 낮·햇살·밝고 귀여운(귀염뽀짝) 파스텔 미술실. 둥글둥글, 물감 얼룩·크레파스 낙서. 어두운 색·녹슨 금속 X.
- **ComfyUI 3D 모델 주의**: Microsoft **TRELLIS / TRELLIS.2 = MIT** (상업 OK). Stable Fast 3D·SPAR3D = Stability 커뮤니티 라이선스(연 매출 100만 달러 미만 무료). **Hunyuan3D 계열은 라이선스가 한국을 제외 → 쓰지 말 것.**
- 기획안의 "2층 발코니" 는 지금 맵 구조(한 층 격자)가 지원하지 않아 뺀다.

**ComfyUI 설치 기록 (2026-11-30 사무실 PC — 다른 기기엔 없음, 기기마다 다시 해야 함)**
- 이 PC: NVIDIA **RTX 4060 (VRAM 8GB)**, RAM 63GB, C: 여유 300GB+. (AMD 내장 그래픽도 있지만 안 씀)
- 사용자가 **ComfyUI Desktop** (comfy.org, v0.46.4 Stable, NVIDIA 선택, 기본 위치)을 설치. 켜 두면 서버가 `http://127.0.0.1:8188` 에서 돈다 → AI 가 HTTP API(`/system_stats`, `/object_info`, `/prompt`, `/upload/image`, `/view`)로 대신 돌릴 수 있다. EULA 동의는 사용자가 직접.
- 설치 폴더: 프로그램 `%LOCALAPPDATA%\Comfy-Desktop\ComfyUI-Installs\ComfyUI`, **모델 `%LOCALAPPDATA%\Comfy-Desktop\ComfyUI-Shared\models\<종류>\`**, 입력·출력 `...\ComfyUI-Shared\input`·`output`.
- 2D→3D 는 **ComfyUI 기본 내장 TRELLIS.2 노드** + 템플릿 `3d_pixal3d_trellis2_image_to_model` (그림 → 배경 제거 → GLB). 사용자 허락 받고 받은 모델(합계 약 9GB, Hugging Face `Comfy-Org` 공식 저장소):
  | 폴더 | 파일 | 크기 | 하는 일 | 라이선스 |
  | --- | --- | --- | --- | --- |
  | diffusion_models | trellis_2_int8_convrot.safetensors | 4.89GB | TRELLIS.2 본체(3D 생성, 8GB 그래픽카드용 int8) | MIT |
  | vae | trellis_2_shape_vae_bf16.safetensors | 1.02GB | 3D 모양 복원 | MIT |
  | vae | trellis_2_texture_vae_bf16.safetensors | 0.88GB | 색·텍스처 | MIT |
  | clip_vision | dino_v3_L_naf_fp32.safetensors | 1.13GB | 그림 특징 읽기 | Meta DINOv3 라이선스(상업 허용, 군사 용도 금지 — 출시 전 원문 재확인) |
  | background_removal | birefnet.safetensors | 0.41GB | 배경 제거 | MIT |
  | geometry_estimation | moge_2_vitl_normal_fp16.safetensors | 0.62GB | 깊이·형태 추정 | MIT |
  - 안 받은 것: `pixal3d_int8_convrot`(5.2GB, 같은 템플릿의 다른 생성기, 라이선스 미확인) — 필요하면 나중에.
- **다른 기기에서 할 일 (사용자는 여러 PC 를 쓴다)**: ① 사용자가 ComfyUI Desktop 설치(NVIDIA 선택, EULA 동의) ② 저장소 루트에서 `pwsh -File tools/comfyui_setup.ps1` — 그래픽카드·VRAM 확인 → 모델 폴더 자동으로 찾기 → **없는 모델만 받기(끊겨도 이어 받기)** → ComfyUI 서버·TRELLIS.2 노드 확인. 확인만 하려면 `-CheckOnly`. ③ 모델을 받은 뒤 ComfyUI 를 한 번 다시 켠다. NVIDIA 가 없거나 VRAM 8GB 미만인 기기는 3D 생성이 안 될 수 있다(스크립트가 알려 줌) — 그런 기기에선 만든 GLB 를 저장소로 받아 쓰기만. 직접 받는다면: 위 표 파일을 같은 폴더 이름에 받기 (주소: `https://huggingface.co/Comfy-Org/TRELLIS.2/resolve/main/diffusion_models/<파일>`, VAE·DINO 는 `Comfy-Org/Pixal3D/.../vae|clip_vision/`, `Comfy-Org/BiRefNet/.../background_removal/`, `Comfy-Org/MoGe/.../geometry_estimation/`). VRAM 8GB 미만이면 안 될 수 있다.
- **시험 생성 성공 (2026-11-30)**: `assets/source/kit/map_08_barrel_crate.png` 왼쪽 통만 잘라 넣음 → `ComfyUI-Shared\output\3d\ComfyUI_00001.glb`. 모양·쇠테·나무결은 원본 그대로 잘 나옴, 분필 낙서는 흐릿해짐. **첫 실행 30분**(그중 약 10분은 모델 9GB 불러오기), 모델이 올라간 뒤 다음 생성은 **약 5분**(같은 PC 에서 바로 이어 돈 다른 작업 기준).
  - **그대로는 게임에 못 넣음**: 51MB, 삼각형 약 70만, 텍스처 4096px ×3 + 2048px. 게임 기준(파일 1MB 안팎, 텍스처 1024px 이하)으로 줄이는 단계가 필요 — 템플릿의 DecimateMesh(면 수)·텍스처 크기 값을 낮추거나, 결과 GLB 를 줄이는 도구로 후처리 (`tools/glb_shrink.py` 는 Python 필요 — 이 PC 엔 Python 없음).
- AI 가 돌리는 법(이번에 한 방법): 앱 안 브라우저로 `http://127.0.0.1:8188` 을 열고 JS 로 템플릿 `/templates/3d_pixal3d_trellis2_image_to_model.json` 을 `app.loadGraphData` → `Boolean (Switch to Trellis2)`(id 316) = true, LoadImage(id 122) = 올린 그림, 안 쓰는 Pixal3D 로더(id 319) 의 파일 이름도 trellis 파일로(없는 파일이면 실행 검사에서 막힘) → `app.queuePrompt(0,1)`. 그림은 `/upload/image` 로 먼저 올린다. **생성 중엔 ComfyUI 앱을 끄면 안 됨.**
- **글 → 그림(2D) 모델은 아직 없다** (2026-11-30 확인 — 위 표는 그림 → 3D 만). 오브젝트 목록의 프롬프트는 ① 2D 그림용 → ② 그 그림을 TRELLIS.2 에. 2D 를 만드는 방법(사용자 선택 대기): (가) ComfyUI 에 **SDXL base 1.0** 받기 (`stabilityai/stable-diffusion-xl-base-1.0` 의 `sd_xl_base_1.0.safetensors` 약 6.9GB → `models\checkpoints\`, CreativeML Open RAIL++-M = 상업 이용 가능, RTX 4060 8GB 에서 돈다, ComfyUI 기본 SDXL 템플릿) — 받기는 사용자 허락 후 (나) 이미 쓰는 이미지 생성 서비스(ChatGPT·Gemini 등)에 프롬프트를 넣어 PNG 저장 — 서비스 약관의 상업 이용 확인. → **2026-11-30 궁전 8개 3D(GLB) 완료 → 면 줄여 다시 뽑고(석상 1.5만·나머지 1만) 궁전에 배치까지 완료** (작업 기록 "궁전 소품 배치"). 미로 10개·미술실 8개 3D 는 이어서 변환 중. 미리보기 `art/models/palace_props_3d_preview.jpg`, 직접 보기 `http://localhost:8775/tools/glb_view.html?m=palace_statue,palace_banner`. 만든 방법은 작업 기록 "궁전 소품 8개 3D". (2D: Gemini 로 뽑음 — 궁전 8장 모두 완료), 원본은 `art/models/<이름>/ref_gemini.webp` (1024², 다른 기기에서도 씀). 3D 변환 대기. 메모: 모든 장 오른쪽 아래 ✦ 워터마크 → 잘라 내고 변환 · `palace_sigil` 은 **떠 있는 오각별 문양 + 바닥 판 두 물체**가 한 장에 있음 → 아래 바닥 판만 잘라서 변환(오각별은 버림) · `palace_throne_stairs` 는 계단을 걸어 오를 수 없으니(한 층 맵) 왕좌 앞 장식 + 낮은 부분만 점프로 올라서게 · `palace_banner` 는 바닥에 세우는 깃대형(벽걸이 아님) · 미로 10장은 아직. (그림이 오면 TRELLIS.2 로 GLB — 사용자가 하거나, PNG 를 받아 AI 가 ComfyUI API 로 돌림. 어떤 서비스로 만들었는지 작업 기록에 남길 것 = Steam AI 콘텐츠 공개용).

| 우선 | 이름 (파일) | 물체 | 긴 변(m) | 쓰는 곳 · 메모 |
| --- | --- | --- | --- | --- |
| ★ | `art_easel` | 그림이 걸린 나무 이젤 | 2.2 | 방마다 여러 개, 엄폐물. 걸린 그림은 알록달록 |
| ★ | `art_desk` | 물감 얼룩 묻은 미술 책상 (넓은 나무 탁자) | 2.0 | 큰 방에 줄지어, 엄폐물 |
| ★ | `art_stool` | 둥근 나무 의자 | 0.6 | 책상 옆 |
| ★ | `art_bust` | 받침대 위 석고 흉상 (귀여운 동물 얼굴이면 더 좋음) | 1.9 | 전시실 랜드마크, 엄폐물 |
| ★ | `art_paint_bucket` | 뚜껑 열린 물감통 (물감이 흘러내림) | 0.6 | 바닥 곳곳, 5색이면 좋음(한 개면 코드가 색만 바꿈) |
| ★ | `art_shelf` | 물감·붓·종이가 든 재료 선반 | 2.4 | 벽 쪽 |
| ★ | `art_canvas_stack` | 벽에 기대 놓은 캔버스 더미 | 1.6 | 구석, 엄폐물 |
| ★ | `art_window` | 햇살 드는 큰 교실 창문 (흰 창틀) | 5.2 | 궁전 창(`palace_window`) 자리 |
| ☆ | `art_lamp` | 천장 둥근 조명 / 펜던트 등 | 1.2 | 샹들리에 자리 | 프롬프트: `round pastel pendant ceiling lamp, chunky dome shade with a short thick stem on top, warm glowing bulb underneath` (줄·사슬은 코드가 그림) |
| ☆ | `art_drying_rack` | 그림 말리는 철제 건조대 | 2.0 | 방 가장자리 | 프롬프트: `chunky wooden painting drying rack with five thick solid shelves, small colorful paintings lying on the shelves` |
| ☆ | `art_sink` | 물감 묻은 개수대 | 1.8 | 한 곳 | 프롬프트: `classroom sink counter with a deep basin and a thick faucet, covered in colorful paint splashes` |
| ☆ | `art_palette` | 물감 팔레트 | 0.5 | 책상 위 장식 | 프롬프트: `wooden artist paint palette with a thumb hole and thick blobs of rainbow paint` |
| ☆ | `art_brush_jar` | 붓 꽂힌 물통 | 0.35 | 책상 위 장식 | 프롬프트: `chunky glass water jar with cloudy colored water and three thick paint brushes sticking out` |
| ☆ | `art_crayon_box` | 크레파스 상자 | 0.35 | 책상 위 장식 | 프롬프트: `open cardboard crayon box with thick rainbow crayons standing up inside` |
| ☆ | `art_mobile` | 천장에 매단 종이 모빌 (별·구름) | 2.0 | 전시실 천장, 분위기 | 프롬프트: `hanging paper mobile: one thick wooden ring with chunky star and cloud shapes attached directly to the ring, no strings` |

✅ **☆ 7개 2026-12-03 3D 로 넣음** (Gemini 그림 → 사무실 PC TRELLIS.2, 7개 모두 깨짐 검사 1차 통과 — 면 수·배치·눈 확인 메모는 HANDOFF 작업 기록 "미술실 ☆ 소품 7개 3D"). 붓 물통은 투명 유리가 불투명 병으로 나옴, 팔레트는 세워져 나와 `rotateX` 로 눕힘.

~~2D~~ (**2026-12-01 사용자: 일단 뺌** — 다시 하자고 할 때까지 만들지 않음) (같은 목록, 넣는 법은 아래 2D 목록 방식 — 테마 `themes.js` 에 키): 바닥 텍스처(밝은 나무 마루, 심리스) · 벽 텍스처(크림색/파스텔 벽, 심리스) · 천장 텍스처 · 벽에 붙일 아이들 그림 포스터 4~6장 · 물감 튄 자국 데칼 3~4장 (투명 PNG).

## 맵 1·2 추가 오브젝트 목록 (2026-11-30 — 사용자 "미로에 해골바가지 같은 거", ComfyUI 로 만들어 줌)

지금 있는 것 — 궁전: 스테인드글라스 창·왕좌·발판·카펫·잉크병·샹들리에·통·상자·기둥·벽 몰딩·아치·서까래·탈출문. 미로: 통·상자·잉크병·기둥·벽 몰딩 + **코드 도형** 깃발·벽 사슬·돌무더기(`DungeonKit`). → 둘 다 "창고 소품" 위주라 **그 맵만의 이야기 소품**이 없다.
- 방향: 무섭기보다 **귀여운 으스스함** (만화 해골, 둥근 모서리). 궁전 = 검붉은 돌·금장식, 미로 = 이끼 낀 회색 돌·녹슨 쇠.
- **엄폐물(★엄)** 은 시야·동선을 바꿔 맵 밸런스가 달라지니 넣은 뒤 `node tools/sim.mjs --maps <맵>` 으로 다시 재서 `ink.byMap` 조정.
- 넣는 법: 위 3D 목록과 같음 (`assets/models/<이름>.glb` + `config/models.js` `prop()` 한 줄, 배치는 `maps.js` props). 파일 조건은 미술실 목록과 같음.
- **ComfyUI 순서**: TRELLIS 는 그림 → 3D 라서 ① 글→그림으로 참고 그림 ② 그 그림을 TRELLIS 에. 그림 프롬프트 공통 앞말: `single game prop, centered, whole object visible, 3/4 front view, plain white background, soft even lighting, stylized cartoon, chunky rounded beveled shapes, hand-painted texture,` + 맵별 끝말 + **깨지지 않게 쓰는 끝말 (2026-11-30, 일부러 부서진 모양 제외)**: `Every part is thick, solid and connected: no thin parts, no floating pieces, no see-through gaps or openings, no railings with holes. Nothing else in the image: no floor, no shadow, no text, no watermark.` — TRELLIS 는 가는 막대·난간 틈·몸에서 떨어진 조각에서 면이 접히고 겹쳐 깨진다(왕좌 계단·갑옷 사례) (궁전 `dark demon king palace, deep crimson and gold, black stone` / 미로 `cute spooky dungeon keep, mossy grey stone, rusty iron` / 미술실 (12-03) `bright sunny cute art classroom, soft pastel colors, light wood, paint splatters and crayon doodles`).

**궁전 (대마왕의 궁전)**

| 우선 | 이름 | 물체 | 긴 변(m) | 놓을 곳 | 프롬프트 (공통 앞말 + 이것 + 궁전 끝말) |
| --- | --- | --- | --- | --- | --- |
| ★엄 | `palace_statue` | 금 간 악마 석상(가고일) | 2.6 | 홀 둘레 4곳 | `cracked demon gargoyle statue on a square pedestal, cute horned face` |
| ★ | `palace_candelabra` | 촛농 흐른 큰 촛대(초 여러 개) | 2.0 | 왕좌 양옆·둘레 | `tall iron candelabra with five melting candles, wax drips` |
| ★ | `palace_treasure` | 금화·보석 더미 | 1.6 | 왕좌 옆·뒤 | `pile of gold coins and jewels with a small open chest` |
| ★ | `palace_throne_stairs` | 왕좌 단상 계단 + 양옆 난간 | 5.0 | 지금 발판 자리 | `wide stone dais stairs with short balustrades on both sides` |
| ☆엄 | `palace_armor` | 갑옷 장식(창 든) | 2.1 | 벽가 | `empty knight armor stand holding a spear, horned helmet` |
| ☆ | `palace_sigil` | 바닥 원형 마법진 판 | 6.0 | 홀 가운데 바닥(평평) | `flat round floor plate with carved demon sigil, top-down` |
| ☆ | `palace_broken_tiles` | 깨진 바닥 조각 | 2.0 | 바닥 곳곳 | `cluster of broken floor tiles and small rubble` |
| ☆ | `palace_banner` | 마왕 문양 깃발 | 3.5 | 벽 | `long hanging banner with horned skull emblem, tattered bottom` |

**미로 (어둠의 미로 성채)**

| 우선 | 이름 | 물체 | 긴 변(m) | 놓을 곳 | 프롬프트 (공통 앞말 + 이것 + 미로 끝말) |
| --- | --- | --- | --- | --- | --- |
| ★ | `maze_skull_pile` | 해골 무더기 | 1.2 | 방 구석·막다른 길 | `pile of cute cartoon skulls and bones, round friendly skulls` |
| ★ | `maze_bones` | 흩어진 뼈 (밟고 지나감, 충돌 없음) | 1.0 | 복도 바닥 | `a few scattered bones lying flat on the floor` |
| ★엄 | `maze_coffin` | 세워 둔/눕힌 관 | 2.1 | 방 벽가 | `wooden coffin with iron straps, slightly open lid` |
| ★ | `maze_cage` | 천장에 매달린 새장형 철창 | 2.0 | 큰 방 천장 | `hanging iron gibbet cage with chain on top` |
| ★ | `maze_signpost` | 낙서 화살표 방향 표지판 | 2.0 | 갈림길 (길 찾기 도움) | `wooden signpost with arrow boards and doodle scribbles` |
| ☆ | `maze_chain_pile` | 사슬 무더기 | 1.0 | 벽가 | `heap of heavy rusty chains with a shackle` |
| ☆ | `maze_tombstone` | 묘비 | 1.2 | 방 구석 | `small crooked tombstone with a doodle skull` |
| ☆ | `maze_candles` | 바닥 초 무리 | 0.6 | 해골 옆 | `cluster of short melting candles on the floor` |
| ☆ | `maze_rubble` | 돌무더기 (코드 도형 대체) | 1.5 | 지금 돌무더기 자리 | `pile of broken stone blocks and rubble` |
| ☆ | `maze_banner` | 벽 깃발 (코드 도형 대체) | 3.0 | 지금 깃발 자리 | `tattered wall banner with a crossed bones emblem` |
| ★★ | `maze_statue` | (12-03 랜드마크) 목 부러진 거대 기사 석상 | 10 | 중앙 홀 가운데 | `giant headless knight statue standing on a thick square stone pedestal, broken off cleanly at the neck with a flat jagged stump, both hands resting on a huge sword planted point-down in front of its body, heavy armor plates, deep cracks, patches of moss and ivy, one shoulder chipped, tall and massive` |
| ★★ | `maze_statue_head` | (12-03 랜드마크) 떨어진 석상 머리 | 3 | 석상 옆 바닥 | `giant fallen stone knight helmet head lying on its side on the ground, closed visor with a dark eye slit, a broken jagged neck stump on the bottom, deep cracks, moss growing on the top, heavy and solid` |
| ★★ | `maze_gate` | (12-03 레버 문) 위에서 내려오는 두꺼운 문판 | 8 (폭) × 7.5 (높이) | 홀 북쪽·서쪽 팔 | `huge heavy dungeon gate slab, thick dark wooden planks held by wide rusty iron bands and big rivets, a row of short blunt iron spikes along the bottom edge, flat front, completely solid with no holes and no bars, wide almost square shape` |
| ★★ | `maze_lever_base` | (12-03 레버 문) 벽에 붙은 레버 받침 | 1.4 | 문 양쪽 벽 | `wall-mounted lever base, a thick rounded iron plate bolted onto a square stone block, a deep vertical slot in the middle where a handle goes, a small skull emblem on top, flat back side` |
| ★★ | `maze_lever_handle` | (12-03 레버 문) 레버 손잡이 (코드로 돌림) | 1.2 | 받침 위 | `chunky iron lever handle, a short thick straight bar with a big round red knob on one end and a heavy round hinge block on the other end, simple and solid` |

2D 로 충분한 것: 거미줄(모서리, 투명 PNG), 벽 낙서·핏자국 대신 **잉크 낙서** 데칼.

## 효과음 목록 (2026-11-30 — 사용자가 만들어 보내 줌)

지금은 전부 `render/Sfx.js` 가 WebAudio 로 합성한 임시 소리(18개). **파일 불러오기 장치는 아직 없다** → 파일이 오면 AI 가 `assets/sfx/<키>.ogg` + 표 한 줄(파일 있으면 파일, 없으면 지금 합성음 — 모델 교체와 같은 방식)을 만들고, ☆ 새 소리는 쓰는 곳에 연결한다.
- **소리 방향 (2026-11-30 사용자: "너무 AI 티 나고 가벼워, 어린 게임 같음" → 무겁게)**: 실제 소리처럼 **묵직하고 진지한 톤**. 총은 진짜 소총처럼 묵직하게, 재장전은 쇠가 "철컥" 맞물리는 느낌. 귀여움·만화·장난감·반짝이는 차임 소리는 빼고, 종이·잉크 질감은 몬스터 소리에만 무겁게(찢어짐·걸쭉한 잉크) 섞는다.
- **파일 조건**: `.ogg`(또는 .wav 를 주면 AI 가 변환), 44.1/48kHz, **모노**(위치 소리), **앞 무음 0** (총성은 특히), 최대 -1dB, 자주 나는 소리(총·명중·발소리·몬스터 공격)는 **3~4개 변형**(`shot_1`…).
- **프롬프트 공통 끝말**: `realistic game sound effect, heavy, weighty, grounded, mature tone, high quality foley, clean, dry, close-mic, no music, no voice, no reverb tail` (모델은 영어 프롬프트가 잘 됨, 승리·패배는 짧은 음악이라 `no music` 뺌). ComfyUI 라면 Stable Audio Open(Stability 커뮤니티 라이선스, 연 매출 100만 달러 미만 무료) 등 — 라이선스 확인.

| 우선 | 키 | 언제 | 길이 | 프롬프트 |
| --- | --- | --- | --- | --- |
| ★ | `shot` | 총 한 발 (초당 10발) | 0.15s | `heavy realistic assault rifle gunshot, deep powerful boom with a sharp crack, strong low-end punch, short mechanical action click, no echo` |
| ★ | `hit` | 몬스터 명중 | 0.1s | `bullet impact into thick dense material, heavy dull thud with tearing paper and a wet ink splat` |
| ★ | `hitKill` | 처치 한 발 | 0.25s | `heavy final bullet impact, deep thud followed by a short low metallic ring, satisfying kill confirm` |
| ★ | `kill` | 몬스터 사라짐 | 0.6s | `large creature body ripping apart, heavy paper tearing and thick wet ink splatter hitting the floor, dark` |
| ★ | `hurt` | 플레이어 피격 | 0.25s | `heavy body blow impact, dull punchy thump with cloth rustle, short` |
| ★ | `mon_attack` | 몬스터 근접 공격 (새) | 0.3s | `heavy monster claw swipe, fast deep whoosh with tearing paper and scraping graphite` |
| ★ | `mon_throw` | 몬스터 원거리 발사 (새) | 0.3s | `heavy object hurled hard through the air, deep fast whoosh` |
| ★ | `proj_hit` | 탄이 맞음 (새) | 0.3s | `thick heavy ink projectile impact, dense wet splat with a low thud` |
| ★ | `step` | 발소리 (새, 4변형) | 0.15s | `solid weighty footstep on an old wooden floor, low thump, slight creak` |
| ★ | `reload` | 재장전 | 1.0s | `realistic rifle reload, magazine released, heavy steel magazine slammed in, bolt pulled back and released with a solid metallic clack` |
| ★ | `pending` | 소환 장판 3초 | 3.0s | `dark ominous graphite scratching on paper getting faster, low rumbling drone rising, building tension, horror` |
| ★ | `spawn` | 몬스터 등장 | 0.8s | `dark creature materializing, deep low whoosh with a heavy paper rip and a thick ink burst` |
| ★ | `boom` | 지우개 수류탄 폭발 | 0.8s | `heavy grenade explosion, deep powerful blast with strong low end, debris and paper scraps scattering` |
| ☆ | `grenade_throw` | 수류탄 던짐 (새) | 0.4s | `grenade pin pulled with a metal ping, heavy object thrown, short whoosh` |
| ☆ | `boss` | 보스 소환 공지 (새) | 2.0s | `massive monster roar, deep guttural growl layered with huge paper tearing and a low ink rumble, terrifying` |
| ☆ | `dash` | 몬스터 돌진 (새) | 0.5s | `heavy creature charging fast, deep rushing whoosh with thumping heavy steps` |
| ☆ | `death` | 내가 쓰러짐 | 1.2s | `body collapsing to the floor, heavy fall thud with gear rattle, dark low tone` |
| ☆ | `revive` | 부활 | 1.0s | `deep heartbeat thump then a warm low swell of energy, serious tone` |
| ☆ | `heart` | 두 번째 심장 발동 (새) | 0.8s | `single loud deep heartbeat thump then a low resonant shield hum` |
| ☆ | `siren` | 1분 남음·문 예고 | 2.0s | `heavy old iron alarm bell ringing, urgent and tense` |
| ☆ | `door` | 탈출문 열림 | 1.5s | `massive iron-bound wooden door unlocking, thick chains dropping, slow low creak` |
| ☆ | `escape` | 탈출 성공 (새) | 2.0s | `short triumphant orchestral hit, low brass and war drums, serious` (음악성 — 짧게) |
| ☆ | `lose` | 전멸·패배 (새) | 2.0s | `dark low orchestral defeat sting, deep descending brass, ominous` |
| ☆ | `crate` | 보급 상자 착지 | 0.8s | `heavy wooden supply crate slamming onto the ground, deep thud with wood creak and metal latch rattle` |
| ☆ | `pickup` | 카드 열림 | 0.5s | `heavy crate lid opened, wood creak and metal latch clack, thick cards sliding out` |
| ☆ | `card` | 카드 고름 (새) | 0.3s | `thick card stock slapped onto a wooden table, crisp solid snap` |
| ☆ | `burn` / `poison` / `slow` | 상태 이상 시작 (새) | 0.5s | `fire igniting with a heavy whoosh and crackle` / `thick toxic liquid bubbling, low dense gurgle` / `ice forming fast, heavy crackling freeze` |
| ☆ | `draw` | 술래가 그리는 중 (새, 반복) | 1.0s 반복 | `graphite pencil scratching hard on rough paper, continuous and steady, seamless loop` |
| ☆ | `click` | UI 버튼 (새) | 0.05s | `solid mechanical UI click, low and crisp` |
| ☆ | `empty` · `shell` · `tick` | 탄 없음 · 탄피 · 카운트 | 0.1s | `dry heavy trigger click on an empty rifle, metallic` · `brass rifle casing dropping on a wooden floor, metallic ting and bounce` · `heavy old clock tick, low wooden knock` |
| 나중 | 배경음악 | 로비·전투·마지막 1분 | 1~2분 반복 | 따로 의논 |

**12-03 정리 — 파일이 이미 있는 것**: 46개 묶음(`assets/sfx/*.wav`, 위 표 거의 전부)이 들어가 있다. (12-03 다시 확인: card·crate·draw·escape·lose·pickup·shotb 는 이미 쓰고 있었음(`sfx?.play?.(` 꼴이라 검색에서 빠졌던 것) · `empty`(재장전 중 방아쇠 — `Weapon.update`)·`tick`(준비 마지막 5초·판 마지막 10초 — 새 `CountdownTick`, 초는 `config/sfx.js TICK_LAST_SEC`) 연결 · `death` 는 '펑'(poof)으로, `shell` 은 사용자가 뺀 것이라 일부러 안 씀.) **아직 소리 자체가 없는 것(새로 받을 것)** — 프롬프트 = 이것 + 위 공통 끝말. **12-03: `boing`·`banner` 빼고 11개는 있는 소리를 편집한 임시 파일이 들어가 있음**(`tools/sfx_mix.py`, 이미 게임에 연결) → 진짜를 받으면 같은 이름으로 덮어쓰기만:
| 키 | 언제 | 길이 | 프롬프트 |
| --- | --- | --- | --- |
| `jump` | 점프 | 0.2s | `light quick jump push-off, cloth rustle and a soft grunt-less thump` |
| `boing` | 2단 점프(지금 합성음) | 0.3s | `springy air double jump, quick rising whoosh with a soft rubbery bounce` |
| `land` | 착지 | 0.2s | `heavy landing on a wooden floor, solid thud with a short creak` |
| `well_place` | 술래가 잉크병 놓음 | 0.6s | `thick glass ink bottle set down on stone, heavy clink then a low dark ink gurgle` |
| `well_grown` | 잉크병 다 자람 | 0.8s | `dark ink welling up and bubbling, low ominous swell` |
| `well_erase` | 잉크병 지우는 중(반복) | 1.0s 반복 | `rubber eraser scrubbing hard on thick paper, continuous, seamless loop` |
| `well_gone` | 잉크병 지움 | 0.6s | `glass ink bottle shattering softly into paper dust, short dry crumble` |
| `levelup` | 레벨업 | 0.8s | `deep warm power-up swell with a low brass hit, serious, no chime` |
| `heal` | 구급 상자 회복 | 0.6s | `bandage wrap and a short warm low healing hum` |
| `gren_ready` | 수류탄 충전 끝 | 0.3s | `solid metal click of a grenade clipped onto a belt` |
| `boss_ready` | 술래 보스 쿨 끝 | 0.8s | `low demonic drum hit with a short growl, ready signal` |
| `allin` | 술래 올인 | 1.5s | `huge dark ink wave crashing, heavy rumble and roar` |
| `banner` | 큰 공지 뜰 때(선택) | 0.3s | `heavy paper banner unfurling, short snap` |

**한 번에 붙이는 프롬프트 (12-03 사용자 "하나로 줘")** — 13개를 한 번에 요청할 때. 파일 이름은 그대로 `assets/sfx/<키>.wav` 로 받으면 코드가 바로 쓴다:
```
Make 13 separate short game sound effects, each as its own file with the exact filename given. Style for all: realistic game sound effect, heavy, weighty, grounded, mature tone, high quality foley, clean, dry, close-mic, no music, no voice, no reverb tail, 44.1kHz mono WAV, trimmed with no silence at the start.
1. jump.wav (0.2s): light quick jump push-off, cloth rustle and a soft thump, no grunt
2. boing.wav (0.3s): springy air double jump, quick rising whoosh with a soft rubbery bounce
3. land.wav (0.2s): heavy landing on a wooden floor, solid thud with a short creak
4. well_place.wav (0.6s): thick glass ink bottle set down on stone, heavy clink then a low dark ink gurgle
5. well_grown.wav (0.8s): dark ink welling up and bubbling, low ominous swell
6. well_erase.wav (1.0s, seamless loop): rubber eraser scrubbing hard on thick paper, continuous
7. well_gone.wav (0.6s): glass ink bottle shattering softly into paper dust, short dry crumble
8. levelup.wav (0.8s): deep warm power-up swell with a low brass hit, serious, no chime
9. heal.wav (0.6s): bandage wrap and a short warm low healing hum
10. gren_ready.wav (0.3s): solid metal click of a grenade clipped onto a belt
11. boss_ready.wav (0.8s): low demonic drum hit with a short growl, ready signal
12. allin.wav (1.5s): huge dark ink wave crashing, heavy rumble and roar
13. banner.wav (0.3s): heavy paper banner unfurling, short snap
```

## 2D 이미지 부족 목록 (2026-11-27 기록 — 지금은 이모지·코드 그림으로 대신)

넣는 법: `assets/...` 에 webp 저장 → `config/assets.js IMAGE_DEFS` 에 키 한 줄. 키가 있으면 코드가 자동으로 그림을 쓰고, 없으면 지금 대체물.

| 우선 | 이미지 | 키 / 파일 | 지금 대체 | 쓰는 곳 |
| --- | --- | --- | --- | --- |
| ★ | 증강 아이콘 20장 (플레이어 10 + 술래 10) | `aug.<키>` (tummy·snack·paws·pierce·eraserShot·heart·cheer·eraserPro·swift·rescue / pencil·sharpener·twin·thick·sharp·wind·recycle·bigBrush·sticky·shadow) | 이모지 | 카드 고르기·HUD·술래 화면 (`AugmentPicker.augIcon`) — 피클 프롬프트는 예전에 드림 |
| ✅ | 술래 악마 얼굴 | `face.devil` → `assets/ui/faces/devil.webp` (원본 `assets/source/devil_face.png`, 만드는 법 `tools/face_devil.py`) | ~~코드로 그린 얼굴~~ → 2026-11-28 다른 4종과 같은 3D 초상화로 교체 | 로비 캐릭터 카드·참가자 줄·HUD (`AnimalModels.drawAnimalFace`) |
| ★ | 상태 이상 아이콘 4개: 화상·느려짐·독·무적 | (새 키 필요: `icon.burn` 등) | 🔥❄☠✨ 글자 | HUD 왼쪽 아래 (`Hud.js status`) |
| ★ | 검정(가드) 속성 원거리 탄 | `vfx.proj_black` | 불꽃 그림(spark) 재사용 | 일반 몬스터 탄 (나머지 4색은 있음) |
| ☆ | 회복 상자 아이콘 (초록) | (새 키) | 보급 상자 그림 하나로 같이 씀 | 술래 지도·탑뷰 표시, 상자 방향 안내 |
| ✅ | 몬스터 오라 입자 | (새 키) | 2026-11-29 둥근 흐린 점으로 해결 (그림을 주면 교체 가능) | `MonsterRenderer` 오라 |
| ☆ | 목숨 하트 (꽉 찬/빈) | (새 키) | ❤🖤 | 1:1 HUD |
| ☆ | 궁전 천장 텍스처 (심리스) | (테마 `tex.ceiling`) | 어두운 돌 무늬 코드 그림 | 위를 보면 보이는 14m 천장 |
| ✅ | 시작 화면 배경 (궁전 버전) | `ui.title_bg` | 2026-11-27 게임 궁전 맵을 직접 찍어 교체 (카펫→왕좌·샹들리에·기둥, 1600×900) | — |
| ☆ | 작은 버튼 아이콘: 조작법·옵션·보급 상자 안내 | (새 키) | 🎮 ⚙ 📦 | 시작 화면, HUD |

2D 로 두는 게 맞는 것(교체 불필요): 총구 불꽃·레드도트·히트마커·크로스헤어(그림 있음)·소환 장판·지우개 폭발.

## 게임 중 공지 그림 (2026-12-03 사용자 "(다) 둘 다" — 공지 띠 배경 4장 + 공지 아이콘 16개)

쓰는 곳: `ui/dom.js Banner` (`banner-info|warn|good|boss`, `style.css .banner*`). 띠는 `border-image` 로 가로로 늘리므로 **가운데는 무늬 없이 고른 색**, 장식은 양 끝에만. 아이콘은 공지 글 앞(이모지 자리). 받으면 AI 가 배경 지우고 띠 webp(가로 1200px)·아이콘 128px webp 로 (`tools/process_augment_art.py` 방식).

**띠 공통**: `Hand-drawn game UI banner ribbon, one wide horizontal strip about 4:1, torn paper tape with zigzag cut ends on the left and right, thick crayon and oil-pastel strokes, slightly rough sketchy edges, the long middle area is plain flat even color with no pattern and no decoration because text goes on top, subtle paper grain, no text, no letters, no symbols, centered, solid pure white background` + 색 한 줄:
| 종류 | 색 |
| --- | --- |
| info (알림) | `dark navy-black paper tape with a thin cream-white crayon rim` |
| warn (주의) | `warm mustard-orange paper tape with a dark brown crayon rim` |
| good (좋은 소식) | `fresh mint-green paper tape with a dark green crayon rim` |
| boss (보스·위험) | `deep crimson-red paper tape with a bright red crayon rim and small black ink splatters only at the two zigzag ends` |

**아이콘 공통** (상태 이상 아이콘과 같은 모양, 4개씩 한 장): `Hand-drawn game UI icons, four separate icons in one row, evenly spaced with wide white gaps between them, each icon is a black rounded-square badge with slightly rough sketchy edges and a thin colored rim, one bold symbol centered in each badge, thick crayon and oil-pastel strokes like a child's notebook doodle but clean and readable, flat bright colors, subtle paper grain, no text, no letters, no numbers, wide 4:1 image, solid pure white background. From left to right:` + 아래 한 줄.
| 장 | 파일 이름(왼→오) | 기호 문장 |
| --- | --- | --- |
| A 흐름 | `ann_start` · `ann_onemin` · `ann_door` · `ann_frenzy` | `1) a waving checkered start flag with a yellow rim, 2) an hourglass with red sand almost run out with an orange rim, 3) a big open wooden door with bright white light pouring out with a green rim, 4) a black ink blob bursting into purple flames with an infinity loop with a purple rim` |
| B 사람 | `ann_down` · `ann_revive` · `ann_respawn` · `ann_escape` | `1) a cute round animal face with X eyes and dizzy stars with a red rim, 2) a paw holding a glowing pink heart with a plus sign shape with a pink rim, 3) a circular arrow wrapped around a small heart with a cyan rim, 4) a small round animal running out through a glowing doorway with a green rim` |
| C 보급·성장 | `ann_drop` · `ann_medkit` · `ann_levelup` · `ann_cards` | `1) a first-aid crate hanging from a small parachute with a green rim, 2) an open first-aid kit with a white cross and a heart with a green rim, 3) a big upward arrow with a sparkling star with a yellow rim, 4) three fanned playing cards with a star on the front card with a blue rim` |
| D 술래·위험 | `ann_boss` · `ann_giant` · `ann_well_erased` · `ann_warn` | `1) a horned demon skull with glowing red eyes with a red rim, 2) a huge monster claw footprint with ink drips with a dark red rim, 3) a black ink bottle being rubbed out by a pink eraser with a purple rim, 4) a triangle warning sign with an exclamation mark shape drawn as a thick bar and dot with an orange rim` |

공지 ↔ 아이콘: 시작(준비 끝)=start · 1분 남음=onemin · 문 열림=door · 최후 발악=frenzy · 쓰러짐/쓰러뜨림=down · 살려줌/부활=revive · 다시 시작=respawn · 탈출=escape · 구급 상자 떨어짐=drop · 구급 상자 +n=medkit · 레벨업=levelup · 증강 카드 왔음=cards · 보스=boss · 초대형=giant · 잉크병 지움=well_erased · 잘못된 자리·경고=warn. 다시 쓰는 것: 잉크병 놓음=`icons/inkwell.webp`, 누가 고른 증강=그 증강 아이콘, 두 번째 심장=`augments/heart.webp`, 소환 예고=몬스터 아이콘(지금처럼).

**한 번에 넣는 프롬프트 (12-03 사용자 "하나로 줘")** — 위 띠 4개 + 아이콘 16개를 한 장(세로 3:4)에. 받으면 AI 가 칸 경계(흰 틈)로 잘라 이름을 붙인다.
```
One game UI asset sheet on a solid pure white background, portrait 3:4, everything hand-drawn with thick crayon and oil-pastel strokes like a child's notebook doodle but clean and readable, flat bright colors, subtle paper grain, no text, no letters, no numbers anywhere. Every item is separate with wide white gaps between items, nothing overlaps.
TOP PART: four wide horizontal banner ribbons stacked vertically, each about 4:1, torn paper tape with zigzag cut ends on the left and right, slightly rough sketchy edges, the long middle of each ribbon is plain flat even color with no pattern because text goes on top. From top to bottom: 1) dark navy-black tape with a thin cream-white rim, 2) warm mustard-orange tape with a dark brown rim, 3) fresh mint-green tape with a dark green rim, 4) deep crimson-red tape with a bright red rim and small black ink splatters only at the two zigzag ends.
BOTTOM PART: a grid of 16 square icons, 4 rows by 4 columns, each icon is a black rounded-square badge with slightly rough sketchy edges and a thin colored rim and one bold symbol centered.
Row 1: a waving checkered start flag (yellow rim); an hourglass with red sand almost run out (orange rim); a big open wooden door with bright white light pouring out (green rim); a black ink blob bursting into purple flames with an infinity loop (purple rim).
Row 2: a cute round animal face with X eyes and dizzy stars (red rim); a paw holding a glowing pink heart with a plus sign shape (pink rim); a circular arrow wrapped around a small heart (cyan rim); a small round animal running out through a glowing doorway (green rim).
Row 3: a first-aid crate hanging from a small parachute (green rim); an open first-aid kit with a white cross and a heart (green rim); a big upward arrow with a sparkling star (yellow rim); three fanned playing cards with a star on the front card (blue rim).
Row 4: a horned demon skull with glowing red eyes (red rim); a huge monster claw footprint with ink drips (dark red rim); a black ink bottle being rubbed out by a pink eraser (purple rim); a triangle warning sign with an exclamation mark drawn as a thick bar and dot (orange rim).
```

## 궁전 아트 A·B 그림 (2026-12-03 사용자 "궁전 아트 A랑 B하자")

지금은 코드 그림(붉은 하늘 + 첨탑 실루엣)·홀 기둥 모델(`arch_pillar_ornate`)로 대신하고 있다. 오면 바로 바뀐다.

**A 창밖 원경 파노라마** → `assets/tex/palace_sky.webp` + `assets.js` 에 `'tex.palace_sky'` 한 줄 (테마 `palace.ring.sky.tex` 가 이미 부름). 창이 높아(8~13m) 늘 올려다보므로 **첨탑·노을은 그림 위에서 25~40% 높이**에 있어야 보인다 (아래 절반은 거의 안 보임). 다르면 AI 가 위아래를 옮겨 맞춘다.
```
Seamless 360-degree equirectangular panorama, exactly 2:1 (2048x1024), left and right edges tile perfectly. Dark fantasy demon king's realm seen from a high castle window at night: blood-red and crimson sky with heavy dark clouds, a glowing ember-orange band of light low in the sky, a distant skyline of black gothic castle spires, thin needle towers and broken battlements silhouetted against the glow. Put the horizon line and the tops of the spires at about one third from the top of the image; the bottom half is only dark rocky ground and black silhouettes. Painterly hand-painted game art, deep crimson, black and gold palette, no moon in the center, no text, no watermark, no people.
```

**B 벽 기둥 3D** → `palace_pilaster` (TRELLIS, 공통 앞말 + 이것 + 궁전 끝말 + 깨지지 않게 끝말). 오면 `models.js` 한 줄 → 테마가 홀 기둥 대신 자동으로 씀. 높이 8.6m · 폭 1.5m 로 맞춤.
```
a tall gothic half-column pilaster that is built into a wall, flat back side, front is a thick rounded column shaft with a carved pointed-arch capital and a heavy stepped stone base, dark carved stone with thin gold trim lines and a small red gem near the top, tall and narrow about 1:6
```

**A 하늘 창 틀 3D (12-03 사용자 "창문도 프롬프트")** → `palace_sky_window` (TRELLIS, 공통 앞말 + 이것 + 궁전 끝말 + 깨지지 않게 끝말). 창 구멍은 TRELLIS 가 깨뜨리므로 **어두운 유리판으로 막힌 모양**으로 받고, 코드가 그 앞에 하늘(파노라마) 판을 얹는다. 오면 `models.js` 한 줄 → `PalaceRing.buildSkyWindows` 가 코드 틀 대신 씀. 크기 폭 3.8m · 높이 5.3m.
```
a tall gothic pointed-arch window frame for a castle wall, thick carved dark stone frame with thin gold trim, a small red gem at the top of the arch, a heavy stone sill at the bottom, the opening is completely filled with one flat smooth dark glass pane flush inside the frame, no bars, no tracery, flat back side, tall about 2:3
```

## 12-03 3D 돌리기 지시문 (사무실 PC 세션용 — 2D 참고 그림 7장, 사용자 "3d 돌릴 수 있게 프롬프트")

그림은 모두 `art/models/<이름>/<이름>.png` (워터마크 지움, 흰 배경). 크기 = `models.js` prop 한 줄의 긴 변(m).

| 이름 | 크기(m) | FACES | 쓰는 곳 (코드는 이미 이름으로 찾음) |
| --- | --- | --- | --- |
| `palace_pilaster` | 8.6 | 10000 | 궁전 벽 기둥 (themes `ring.pilaster.models` 첫 번째) |
| `palace_sky_window` | 5.3 | 10000 | 궁전 하늘 창 틀 (PalaceRing — GLB 오면 코드 틀 대신 쓰게 클라우드 세션이 연결) |
| `maze_gate` | 8 | 10000 | 레버 문 문판 (LeverGates — 자동) |
| `maze_lever_base` | 1.0 | 6000 | 레버 받침 (자동) |
| `maze_lever_handle` | 0.9 | 6000 | 레버 손잡이 (자동, 경첩 쪽이 아래가 되게) |
| `maze_statue` | 10 | 10000 | 미로 중앙 홀 랜드마크 (배치는 클라우드 세션) — 목 부러진 모양은 일부러 → 깨짐 검사에 걸리면 `--broken-ok` |
| `maze_statue_head` | 3 | 10000 | 석상 옆 떨어진 머리 (같음, `--broken-ok` 가능) |
