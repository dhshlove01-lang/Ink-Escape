# HANDOFF — 다른 AI 가 이어서 작업하기 위한 문서

> 이 저장소에서 작업하는 AI(Claude, Codex, Cursor 등)는 **무엇보다 먼저 이 파일을 읽는다.**
> 그리고 **작업하는 동안 이 파일을 실시간으로 계속 고쳐 쓴다.** (아래 규칙)

---

## ⚠ 이 파일 쓰는 규칙 (필수 — 사용자 지시 2026-11-26)

1. **작업을 시작하면 바로**: 아래 "지금 진행 중"에 할 일을 적고 **커밋·푸시**한다.
2. **작업하는 동안 계속**: 한 단계가 끝날 때마다(파일 몇 개를 고쳤을 때, 테스트를 돌렸을 때) "지금 진행 중"의 체크 목록을 갱신하고 **커밋·푸시**한다.
   - 대화가 중간에 끊겨도 다음 AI 가 이 파일만 보고 이어받을 수 있어야 한다.
   - 미완성 코드라도 깨진 상태로 두지 말고, 어디까지 됐고 무엇이 남았는지 적는다.
3. **작업이 끝나면**: "작업 기록" 맨 위에 *무엇을 · 왜 · 어디(파일/함수) · 검증* 을 적고, "지금 진행 중"을 비우고, "다음 할 일"을 고친다. 커밋·푸시.
4. 사용자가 새로 정한 규칙·결정은 "사용자가 확정한 결정"에 바로 한 줄 추가한다.
5. **다른 기기에서 그대로 이어받을 수 있게 쓴다 (사용자 지시 2026-11-30)**: 사용자는 여러 PC 에서 번갈아 작업한다. 작업 내용뿐 아니라 **사용자에게 물어보고 답을 기다리는 것, 비교해 보여 준 것과 그 결과, 기기마다 다른 환경(설치된 도구·로그인·검증 방법)** 까지 적는다. 대화 기록은 다른 기기로 넘어가지 않는다 — 이 파일에 없으면 다음 AI 는 모른다.
6. **기기에 설치할 게 있으면 AI 가 먼저 말한다 (사용자 지시 2026-11-30)**: 새 기기(또는 오랜만의 기기)에서 작업을 시작하면 **먼저 `pwsh -File tools/check_env.ps1`** 을 돌려(아무것도 설치하지 않고 확인만) 빠진 것(Node·Git 푸시 로그인·Playwright/Chromium·NVIDIA·ComfyUI·모델)과 설치 방법을 **작업 전에 사용자에게 알린다**. 설치·다운로드는 사용자 허락 후에. 3D 작업이면 `tools/comfyui_setup.ps1 -CheckOnly` 도.

---

## 프로젝트 한눈에

- **게임**: 비대칭 드로잉 FPS. 술래 1명이 도화지에 그린 그림이 3D 전장의 몬스터(종이 인형 빌보드)가 되고, 플레이어 1~4명(동글동글 동물)이 10분을 버티고 탈출한다.
- **지금 형태**: 브라우저 프로토타입 v0.1 (three.js + PeerJS/WebRTC P2P, 빌드 도구 없음). PC 전용.
- **저장소**: `dhshlove01-lang/Ink-Escape` (2026-11-26 사용자가 asymmetric-drawing-fps 에서 이름 변경, 공개 전환 완료)
- **배포**: GitHub Pages (main 브랜치 루트) → **https://dhshlove01-lang.github.io/Ink-Escape/** (2026-11-26 켜짐, 푸시하면 1~2분 뒤 반영)
  - 저장소 설정(Pages 켜기 등)은 사용자가 GitHub 설정에서 직접 해야 한다 (AI 쪽 권한으로는 막혀 있음).
- **최종 목표**: Steam 출시. 통신은 `Link` 인터페이스 뒤에 있어서 Steam P2P 로 갈아 끼울 수 있게 설계했다.
- **기획안**: `docs/gdd_v1.1.md` · **구조 설명**: `docs/ARCHITECTURE.md`

## 실행 · 검증

```bash
npm test                                   # 판정·서버 로직 (node --test, 설치 없음)
python3 -m http.server 8765 &              # http://localhost:8765
NODE_PATH=$(npm root -g) node tools/smoke.cjs   # 헤드리스 혼자 테스트: {"monsters":1,"errors":[]} 이어야 함
URL=https://dhshlove01-lang.github.io/Ink-Escape/ NODE_PATH=$(npm root -g) node tools/smoke.cjs   # 배포된 사이트 확인
```

**Windows PC (PowerShell, Python 없음) — 2026-11-30 사무실 PC 에서 확인한 방법**
```powershell
npm test                                                     # 39/39 (11-30)
$env:NODE_PATH = npm root -g; $env:URL = 'https://dhshlove01-lang.github.io/Ink-Escape/'; node tools/smoke.cjs   # 배포 사이트 smoke (서버 필요 없음)
```
```powershell
node tools/sim.mjs                     # 밸런스 모의전: 1~4인 × 궁전·미로 × 24판, AI 보통, 명중 75% (2026-11-30)
node tools/sim.mjs --runs 150 --json   # 인원당 300판, JSON 으로 · --acc 0.5 · --level hard · --n 4 · --maps maze
```
- PowerShell 에서 `--set`/`--attr` 에 JSON 을 넘길 땐 따옴표가 깨지기 쉽다 → 작은 .mjs 에서 `execFileSync('node', ['tools/sim.mjs', '--set', JSON.stringify(...)])` 로 부르는 게 편하다.
- smoke 준비(기기마다 한 번): `npm install -g playwright` 후 `node "$(npm root -g)\playwright\cli.js" install chromium` (Chromium 2종 약 740MB 를 받는다).
- 로컬에서 고친 코드를 보려면 정적 서버가 필요하다. Python 이 없으면 아무 정적 서버나 쓰고(`.glb` 등이 받아지고 **HEAD 요청에 응답**해야 함 — `UpdateWatcher` 가 `HEAD index.html` 로 새 배포를 확인한다), `$env:URL = 'http://localhost:<포트>/index.html'` 로 smoke. (사무실 PC 는 저장소 밖 PowerShell HttpListener 스크립트를 쓴다 — 다른 기기엔 없음)
- **GitHub 푸시 계정**: 쓰기 권한은 `dhshlove01-lang` 계정. 다른 계정(예: 사무실 PC 에 저장된 `dhy-ctrl`)으로 로그인돼 있으면 403. 이 저장소만 따로 로그인하려면 `git config credential.useHttpPath true` 후 `git push` → 브라우저에서 사용자가 `dhshlove01-lang` 으로 로그인. 커밋 작성자는 기록과 같게 `git config user.name Claude` / `user.email noreply@anthropic.com`.

- 멀티플레이 시험: 로컬 PeerJS 서버(`npm i peer` 후 `ExpressPeerServer` 를 127.0.0.1:9000 에)를 띄우고
  `index.html?peerHost=127.0.0.1&peerPort=9000&peerPath=/` 로 브라우저 2~3개 접속.
- 헤드리스에서는 포인터 잠금이 안 되므로 `window.__app.views.player.weapon.fire()` 처럼 직접 호출해서 시험한다.

## 코드 지도

| 어디 | 무엇 |
| --- | --- |
| `src/main.js` | 조립 지점. 구현체 선택은 여기서만 |
| `src/config/balance.js` | **모든 밸런스 숫자** (코드에 숫자 박지 말 것) |
| `src/shared/judge/` | 그림 판정: 래스터라이저 → 색(면적) + 형태 감지기(날개·가시·촉수) → 스탯 |
| `src/shared/map/` | 격자 맵(충돌·시야·탈출 문), 맵 정의 |
| `src/server/` | 방장 PC 서버: 로비, 경기(Match), 시스템 10개, 명령 처리기 표 |
| `src/net/` | `Link` 인터페이스, MemoryLink, PeerJS |
| `src/client/player/` | 플레이어 1인칭 3D |
| `src/client/tagger/` | 술래 2분할 화면 |
| `src/client/ui/` | 시작·로비·결과 화면 (`CharacterStage.js` = 3D 대기실·결과 무대) |

## 사용자가 확정한 결정 (바꾸지 말 것)

- 개발 방식: **SOLID**. 새 기능은 감지기·시스템·명령 처리기·표에 "추가"하는 방식으로.
- PC 전용 (모바일 안 함). GitHub Pages 배포. 실시간 동기화에 Firebase 안 씀 (나중에 저장 기능에만 고려), Steam 으로 옮길 수 있게.
- 아트: 캐릭터는 동글동글 귀여운 3D 동물(시바·곰·토끼·삼색고양이), 전장은 어두운 낙서 던전 — 대비가 컨셉. 1인칭 손은 동물 앞발(지금은 임시).
- 총: 1종 통일, 30발, 예비 탄약 무한, 재장전 1초.
- 몬스터·보스에 **이름 없음** (속성 아이콘·오라로만 구분). (반반 속성 규칙은 C안으로 폐기)
- 몬스터는 가장 가까운 플레이어를 쫓는다. 동시 수 제한 없음(잉크가 제한). 처치해야만 사라진다. 술래가 지휘하지 않는다(보는 재미).
- (복도 맵이 생기면) 통로보다 큰 몬스터는 못 지나가고, 통로를 지나는 원거리 스킬이 있으면 쏘고 없으면 그 플레이어를 무시.
- 소환: 3초 전 짧은 공지 + 바닥 빨간 장판. 보스 재사용 60초. 플레이어 8m 안 소환 금지.
- 술래는 3D 전장에 보이지 않는다.
- 부활: 죽으면 바로 시체(기절 없음), 60초 뒤부터, 팀원이 2초 누르면 그 자리에서 HP 50%로. 한 사람이 살릴 수 있는 횟수 = 플레이어 4명 3회 / 3명 2회 / 2명 1회. 부활 대기도 "죽은 것"으로 친다. 죽은 사람은 관전.
- 2인전(플레이어 1명)은 목숨 2개.
- 승리: 살아 있는 플레이어 **1명이라도 탈출**하면 플레이어 승리. 전멸하면 술래 승리.
- 이탈: 술래가 나가면 플레이어 승리, 플레이어가 모두 나가면 술래 승리.
- 방장(계산 담당) = **핑이 가장 좋은 플레이어** (목표. 지금은 방 만든 사람 — 미구현).
- 인원수 보정: 보스 HP 조금 상향 + 술래 잉크(연필 자루)를 넉넉히.
- 문이 열린 뒤 **최후 발악 = 잉크 무제한**.
- 지우개 수류탄으로 뭉친 몬스터 제거.
- 보급: 3분마다 술래·플레이어 둘 다, 10장 중 랜덤 3장에서 1장 선택 (미구현).
- 마우스로 그린다. 최근 3개 재소환 슬롯.
- 역할 선택: 랜덤 / 술래 / 플레이어, 먼저 누른 사람 우선. 봇·솔로·연습 모드 원함 (봇 미구현).
- 그림 속 무기는 생긴 대로: 칼은 휘두르고 총은 쏜다 (미구현, 기획안 7-5 무기 레이어).
- 명예(잘 그린 그림 투표)·그림 갤러리 원함 (미구현).
- 맵은 3개로 시작 (지금 2개: 대마왕의 궁전 · 어둠의 미로 성채). **로비에서 방장이 맵을 고른다** (2026-11-29 사용자 확정, IMG_1324).
- **미로 맵 규칙 (2026-11-29 사용자 확정)**: 참고 사진 IMG_1324 같은 복잡한 방+복도+교차로+막다른 방 구조. 가운데 교차 홀 + 방 8~10개 + 좁은 복도·우회로 + 막다른 방 1~2개. **탈출문 3곳**(북·서·동, 10분 뒤 1곳 개방은 기존과 같음). **복도는 보스가 끼이지 않을 만큼 넓게** — 보스 최대 충돌 반지름 1.6m(지름 3.2m) 기준 3칸(6m) 이상, 주회랑은 4칸(8m).
- 술래 왼쪽 화면 (2026-11-26 IMG_1239 로 재확정): **실시간 3D 탑뷰**(비스듬히 내려다보는 원근 카메라, 마우스 휠로 확대/축소) + **왼쪽 위 플레이어 카드(얼굴·이름·HP)** + **왼쪽 아래 2D 미니맵**(플레이어·문·몬스터 점) + **오른쪽 아래 화면 전환**(◀ 3D 탑뷰 ▶ / 플레이어 카드를 누르면 그 플레이어 **어깨 너머 관전 카메라** — 2026-11-29 배그 관전처럼: 오른쪽 버튼 끌기로 돌림(돌린 방향 유지), 휠로 거리). 그림은 계속 그릴 수 있고 뷰만 바뀐다. 소환은 3D 탑뷰·따라가기 화면을 클릭/드래그해서 고른다.
- 술래 오른쪽 화면 (DIRECTOR, IMG_1239): 위에 `보스 2배`·`올인` 토글, `PENCIL INK` 게이지+%, 가운데 **공책 도화지 + 오른쪽 세로 색 팔레트(검정·빨강·파랑·노랑·보라 + 직접 고르기·지우개·휴지통)**, 그 아래 속성(C안)·굵기/되돌리기/색 코드·판정 미리보기·재소환 3칸, 맨 아래 큰 빨간 `SPAWN`.
- 천장은 바닥처럼 막힌 면: 몬스터·아이콘이 뚫지 않는다. 천장은 플레이어 화면에만.
- **1인칭 총 구도 (2026-11-29 사용자 확정, 참고 그림 3번째로 갱신)**: 총은 가까이 크게 **화면 오른쪽에 붙어 정면을 본다**(대각선으로 가로지르지 않음), 개머리판·손잡이·뒷손은 오른쪽 아래 화면 밖, **앞손만** 총 바로 아래에서 받치고 팔은 아래로. 총 낙서 무늬는 사용자가 나중에 모델로 준다. ⚠ 피클(다른 AI)이 같은 작업(팔뚝 각도·최적화)을 하다 못 올렸다 — 예전 구도(손잡이 쥔 손)로 되돌리지 말 것. **2026-11-30: 총 = 사용자가 준 낙서 소총**(흰 낙서·왕관 레드도트, `art/models/gun_scribble/ref_user.webp` → TRELLIS.2), 예전보다 크게(사용자 "더 키워도"), 엄지가 총을 뚫지 않고, **잘린 팔 끝이 화면에 보이면 안 됨**(사용자).
- **대기실 단상 = 궁전 왕좌 앞 발판 모델(`prop_pad`)**, 노랑·초록 빛 테두리 유지 (2026-11-29 사용자 확정).
- **1인칭 앞손 (2026-11-29 2차)**: 사용자가 Tripo 로 만든 주먹+팔뚝 4종(엄지를 세운 주먹, 팔은 화면 왼쪽 아래로 — 화면에 보이는 자세 그대로 만듦). 엄지가 총 **왼쪽 면**을 감싸고, 손이 총을 뚫지 않고, 잘린 팔 끝은 화면에 안 보인다.
- **대기실 캐릭터 (2026-11-29 사용자)**: 빛 반사(번들거림) 없이 색만 또렷하게(Lambert + 밝기 0.6), 술래·악마도 낙서하지 않는다.
- **맵끼리 물건을 같이 쓰지 않는다 (2026-11-29 사용자: 다른 맵이니까)**: 궁전 전용 = 고딕 기둥·금장 벽 패널·천장 서까래·궁전 천장 무늬·왕좌·창. 미로는 돌기둥·돌 천장. 탈출문은 게임 표시라 같은 모양 유지(사용자가 고르지 않음). 대기실 단상(왕좌 앞 발판)은 사용자 지시로 모든 맵 공통.
- **HANDOFF 는 다른 기기에서 이어서 작업할 수 있게 잘 써야 한다 (2026-11-30 사용자)** — 위 "이 파일 쓰는 규칙" 5번.
- **새 작업은 시작 전에 사용자에게 먼저 물어보고 정한다 (2026-11-30 사용자)**.
- **맵 3 미술실은 귀엽고 밝게(귀염뽀짝)** — 지금 두 맵이 너무 어둡다는 의견 (2026-11-30 사용자). **낮 미술실(햇살), 해피한 느낌은 미술실만** — 기존 두 맵은 그대로 (2026-11-30 사용자 확정).
- **3D 소품은 보통 Tripo 로 만들고 싶다 (코드 모델은 퀄이 낮다는 의견)** — 하지만 2026-11-30 기준 Tripo 토큰 소진·재구독 어려움 → 2026-11-30 부터 **Gemini 로 2D → ComfyUI TRELLIS.2 로 3D** (`tools/comfy_trellis.mjs`).
- **3D 변환은 빠른 설정이 기본 (2026-11-30 사용자: "너무 퀄 좋게 안 해도 됨, 어차피 최적화" · "앞으로 이 설정으로, 다른 기기에서도")** — `tools/comfy_trellis.mjs` 기본값 = 샘플링 단계 ~40% 줄임 + 형태 키우기 1536 → 1024 + **면 6000** + 텍스처 1024. 어느 기기든 저장소의 이 도구로 돌리면 같은 설정. 크게 보이는 거점·랜드마크만 `FACES=10000~15000`, 원래 품질이 꼭 필요할 때만 `QUALITY=high`. 쓰는 법: `node tools/comfy_trellis.mjs <png...> --install` (ComfyUI 켜 두기, 준비는 `tools/comfyui_setup.ps1`).
- **Firebase 를 쓰면 무료 요금제(Spark) 안에서 돌아가게 최적화** (2026-11-30 사용자).
- **저장소는 지금은 공개 유지 (2026-11-30 사용자)**: 비밀번호·키 없음 확인. Steam 출시 준비 때 비공개 + 다른 배포(유료 Pages 또는 Netlify·Cloudflare Pages)로 옮길지 다시 정한다. 비밀 값은 절대 커밋하지 말 것.
- **창문 빛 (2026-11-29 사용자)**: 창 윗부분이 아니라 창 전체에서 비스듬히 들어오고, 바닥에도 창 모양 빛이 은은하게 번진다(참고: 창살 그림자가 진 햇빛 사진). **2026-11-30 추가: 창에서 바닥으로 갈수록 빛이 넓고 옅어진다 — 모든 창 공통** (`render/WindowLight.js` spread·fade 기본값). 바닥 빛은 은은하게(2026-11-30 "너무 강함·번쩍임" → 절반). 미술실 창 뒤엔 하늘·들판 그림, 빛 색은 맵에 어울리게(미술실 따뜻한 햇빛).
- **벽 횃불 없음 (2026-11-29 사용자 확정)**: 궁전·미로에 벽 횃불을 두지 않는다. 밝기는 반구광·키 빛·샹들리에가 맡는다. 샹들리에 빛은 진한 주황이 아니라 노랑 섞인 은은한 온기.
- 폰트: 주아(한글 제목·버튼) + Luckiest Guy(영문·숫자) + Pretendard(본문) + 개구(낙서 포인트). 모두 상업용 무료, 저장소에 파일로 (`assets/fonts/`).
- 언어: 한국어·영어 둘 다, 고를 수 있게.
- 술래 소환 순서: 그림 → SPAWN → 지도 클릭(탑뷰·3D 둘 다). 색은 컬러 피커로 자유롭게.
- **속성은 색과 분리**: 색은 꾸미기만, 속성은 소환 전에 아이콘으로 따로 고른다 (2026-11-26 사용자 C안 선택, '혼합 속성 반반' 규칙은 폐기).
- 대기실은 **폴가이즈 스타일 3D 무대**(단상 위 캐릭터·READY 이름표), 결과 화면은 **가운데 3D 캐릭터 + 왼쪽 뱃지 + 오른쪽 점수 정산 + 로비로 돌아가기**. (2026-11-26 사용자 요청)

- **밸런스 목표** (2026-11-26, **11-30 수정**): 술래:플레이어 승률 50:50, **플레이어 명중률 75% 기준** (11-30 사용자 — 예전 40~50% 초보 기준을 바꿈), **1~4인 모두 50:50**, 모의전의 술래는 **AI '보통' = 평범한 사람 술래**로 본다. 숫자는 모두 다시 계산해 최적으로 (11-30 사용자). → 11-30 `tools/sim.mjs` 로 맞춤 (작업 기록). 달리기는 기력(4초) 제한, 지우개 수류탄은 일반 몬스터 최대 HP 60% (즉사 아님).
- **보급 = 그 판 동안 영구 증강** (2026-11-26 확인): 3·6·9분에 10장 중 3장 → 1장. 목록은 `docs/gdd_v1.1.md` 10장 (플레이어 10 · 술래 10). 수치형은 2번까지 중첩, 효과형은 한 번만. 플레이어는 맵에 떨어진 상자를 주워서, 술래는 자동 카드 (2026-11-26 사용자 결정).
  - **2026-11-30 바뀜 (사용자)**: 플레이어 증강은 **몬스터 경험치 레벨업**으로 (최대 HP 비례, 최대 HP 10% 이상 넣은 사람끼리 인원수만큼 나눠 받음, 레벨 3번 = 증강 3장, HP 바 아래 파란 경험치 칸). 보급 상자는 없애고 **구급 상자만 가끔 — 팀 공유(한 명이 먹으면 끝)**, 방향은 화면 가장자리 8방향 화살표. 술래 증강은 시간마다 그대로. 증강 내용은 사용자가 싹 바꿀 예정 → 그 뒤에 밸런스.
- **불빛은 "불꽃 하나하나 작게" (2026-11-30 사용자, 샹들리에 결과 보고 "너무 잘했다 — 다른 횃불·불빛도 이런 식으로")**: 불이 붙은 물체(샹들리에·촛대·양초·횃불·화로 등)는 물체 전체에 큰 빛무리 하나를 씌우지 않고, **초·심지·불 붙는 자리마다 작은 불꽃 스프라이트 + 아주 작은 빛무리, 살랑거림**. 진짜 조명(PointLight)은 늘리지 않는다(성능) — 방을 밝히는 빛은 지금 있는 것만. 방법: `render/FlameSprites.js` + `config/flames.js` (2026-11-30 촛대·양초·횃불까지 완료).
- **잉크병 기믹 + 술래 준비 시간 (2026-11-30 사용자 확정)**: 맵 곳곳을 돌아다닐 이유. 잉크병 개수만큼 술래 잉크 회복이 빨라지고(0개여도 기본 회복), 플레이어는 E 길게 눌러 지운다(2초, 자라는 중 1초, 맞으면 끊김, 같이 지우기 없음, 경험치 없음). 술래는 잉크로 병을 다시 그려 놓는다(자라는 시간 20~30초, 지운 자리 재사용 가능). 맵마다 최대 4~6개, 시작 때 절반은 술래가 준비 시간에 배치(안 놓으면 흩어서 자동 배치). 준비 시간(30·60·90초 선택): 술래는 그림 그리기·병 배치, 플레이어는 돌아다니고 총 쏘기 가능하지만 술래가 하는 일은 안 보임, 끝나면 가운데 모여 시작. 병 표시는 작은 빨간 오로라(가까이서만), 화면엔 남은 개수만. 기존 맵 장식 잉크병은 제거. 세부는 "지금 진행 중".
- **술래 = 악마 전용 (2026-11-30 사용자)**: 술래는 악마만 쓸 수 있고 다른 캐릭터를 못 고른다. 플레이어는 악마를 못 고른다. 악마는 로비 단상·결과 화면에만 나온다(술래는 전장에 안 보임).

## Steam 이전 체크리스트 (2026-11-30 사용자: "스팀으로 옮길 때 이상 없게 미리 잘 써 놔")

지금은 브라우저 + GitHub Pages. Steam 판으로 갈 때 바꿀 곳을 **인터페이스 단위로** 모아 둔다 — 게임 로직(`src/server`, `src/shared`)은 그대로 쓴다.

| # | 무엇 | 지금 | Steam 판 | 바꿀 곳 |
| --- | --- | --- | --- | --- |
| 1 | **실행 껍데기** | 브라우저 탭 | Electron(또는 NW.js) + Steamworks 연결 라이브러리(예: steamworks.js) | 새 폴더(예: `desktop/`). 게임 파일은 그대로 싣는다 |
| 2 | **통신** | PeerJS(WebRTC, 공용 PeerJS 서버 의존) + 방 코드 | Steam Networking(P2P + Steam 중계 SDR) + Steam 로비(친구 초대·초대 코드) | `src/net/Link.js` 인터페이스에 새 구현 하나 + `main.js` 의 `network` 3개 함수(randomRoomCode·hostRoom·joinRoom). 방장 권한 구조 그대로 |
| 3 | **방장 고르기·이전** | 방 만든 사람 = 방장, 나가면 판 끝 | 핑 좋은 사람 방장(Steam 핑 API), 판 도중 이전 | 다음 할 일 2 — 선출·상태 넘기기 로직은 Link 와 무관하게 짜 두면 재사용 |
| 4 | **그림 좋아요(갤러리)** | Firebase(Firestore REST + 익명 로그인) | Steam Workshop(그림 = UGC 아이템, 좋아요 = 투표) 또는 자체 서버. 로그인 = Steam ID | `src/net/gallery/` 에 새 구현(같은 4개: available·counts·like·likedHere) + `index.js` PROVIDERS 한 줄 + `config/gallery.js` provider. 화면(`LikeStrip`)은 그대로 |
| 5 | **Firebase 데이터 옮기기** | `drawings/{id}` { s: 획 JSON, likes } | 내보내서 새 저장소로. 좋아요한 사람(익명 uid)은 Steam 계정과 연결이 안 되므로 **좋아요 수만** 옮긴다 | 그림 id = 획의 SHA-256 앞 32자리(`shared/drawingId.js`) — 어디서나 같은 값이라 그대로 키로 쓰면 된다 |
| 6 | **자동 업데이트** | `sw.js` + `index.html` 의 `v/<배포시각>/` 로더 + `UpdateWatcher` | Steam 이 업데이트하므로 **끈다** (서비스 워커 등록 안 함, 그냥 `src/main.js` 를 부름) | `index.html` 로더, `main.js` 의 `UpdateWatcher` |
| 7 | **이 PC 저장** | localStorage: 내 그림(`ink.drawings.v1`), 옵션 규칙(`ink.rules.v1`), 좋아요 표시·익명 토큰(`ink.gallery.*`), 그래픽 설정 | Steam Cloud 로 동기화할 파일로 (그림·옵션만. 토큰은 Steam 판에선 필요 없음) | `DrawingStore`·`balanceStore`·`GraphicsSettings` |
| 8 | **외부 접속** | three·peerjs 는 `vendor/` 로컬(좋음), 폰트 로컬, Firebase 는 fetch | 인터넷 없이도 혼자·AI 판이 돼야 함 → 지금도 갤러리 실패는 조용히 넘어감(`NullGallery`·`?` 표시) | 확인만 |
| 9 | **AI 생성 콘텐츠 공개** | 3D: Tripo(유료 구독 때 생성), ComfyUI TRELLIS/TRELLIS.2(MIT) · 효과음: ComfyUI 모델(예: Stable Audio Open — 연 매출 100만 달러 미만 무료 라이선스) · 2D: 사용자 생성 · **3D 소품의 참고 그림(2D): Google Gemini** (2026-11-30 사용자 확인 — 궁전 석상·촛대·보물·왕좌 계단부터. 오른쪽 아래 ✦ 워터마크가 붙어 나오므로 3D 변환 전 잘라 냄. 출시 전 Gemini 최신 약관의 상업 이용 조항 재확인) | Steam 출시 설문의 "AI 생성 콘텐츠" 항목에 적어야 한다. **Hunyuan3D 는 한국 제외 라이선스라 쓰지 않음** | 새 에셋을 넣을 때마다 도구·라이선스를 작업 기록에 남긴다 |
| 10 | **사용자 그림(UGC) 관리** | 없음 | 신고·숨기기·스트리머 모드 필요 (Steam·Workshop 운영) | 다음 할 일 7 |
| 11 | **저장소·배포** | 공개 저장소 + GitHub Pages | 비공개 전환 검토 (위 "사용자가 확정한 결정") | — |
| 12 | **개인정보** | 익명 uid 만 (이름·이메일 저장 안 함) | Steam ID 를 쓰면 개인정보 처리방침 필요 | 갤러리 구현 |
| 13 | **조작** | 키보드·마우스 (모바일 미지원 확정) | Steam Deck·패드 지원 여부 결정 | 입력 처리 |

- 밸런스 모의전(`tools/sim.mjs`)·시험(`npm test`)은 Steam 판에서도 그대로 쓴다 (서버 로직이 같으므로).
- 원칙: **새 외부 서비스는 항상 인터페이스 뒤에** (Link·DrawingGallery 처럼). 화면·게임 로직이 Firebase·PeerJS 를 직접 부르지 않게.

## 지금 진행 중

- **방장(계산 담당) 자동 선택 — 경기 시작 때** (2026-11-30 16:40~, 사용자 "방장 자동 선택 시작"). 판 도중 이전은 Steam 때(예전 결정). 설계(AI):
  - **용어**: "방 주인" = 방 만든 사람(설정·시작 버튼 권한, 그대로) / "계산 PC(호스트)" = `GameServer` 를 돌리는 PC. 바뀌는 건 계산 PC 뿐.
  - **흐름**: 방 주인이 시작 → (사람 2명 이상, 혼자 테스트 아님) 서버가 모두에게 "서로 핑 재기"(MSG.PROBE: 다른 사람 주소 목록) → 손님끼리 직접 핑(네트워크 `measure(addr)`, PeerJS 는 손님 Peer 가 핑 연결을 받아 답함) → 결과(MSG.PROBE_RESULT) → 순수 함수 `shared/hostElection.js pickHost` = **다른 사람까지 가장 나쁜 핑이 가장 작은 사람**, 지금 호스트보다 `balance.net.host.minGainMs` 이상 좋을 때만 옮김.
  - **옮기기**: 새 호스트에 MSG.MIGRATE(로비 상태: 이름·역할·동물·준비·설정·방 주인) → 새 호스트가 새 주소로 방을 열고 준비 알림 → 모두에게 MSG.MIGRATE_GO(새 주소) → 각자 새 주소로 다시 접속(HELLO 에 예전 id = resume 로 같은 자리) → 새 서버가 모두 오면(또는 시간 초과) 바로 경기 시작. 예전 방 코드는 그대로: 예전 호스트가 그 코드로 계속 기다리며 새로 오는 사람을 새 주소로 넘김(MSG.REDIRECT).
  - **실패하면**: 핑·새 방 열기가 시간 안에 안 되면 예전 호스트가 그냥 시작(지금과 같음).
  - 통신 수단과 무관한 부분(선출·로비 상태 넘기기)은 Link·network 인터페이스 뒤 → Steam 때 재사용. 시험: Node 에서 가짜 네트워크로 전체 흐름 + 브라우저 여러 탭.
  - 진행: [x] 선출 함수·시험 [x] 서버 PROBE·MIGRATE [x] 클라이언트 재접속 [x] PeerJS measure·redirect [x] Node 시험(가짜 네트워크 전체 흐름, 3개) [ ] **진짜 PC 3대 이상으로 확인 — 아직 안 함** (헤드리스 브라우저 3개는 이 PC 에서 WebRTC 연결이 안 붙어 `net.timeout` — 사람 판에서 확인 필요). 사람 3명 이상일 때만 동작(2명이면 옮겨도 같음). 끄기: `balance.net.host.auto = false`.
  - **확인할 것(사람 판)**: 3명 이상 방에서 시작 → 핑 차이가 30ms 이상이면 "○○ 님 PC 가 게임 계산을 맡아요" 알림 → 모두 같은 역할·동물로 경기 시작, 결과 뒤 로비로 돌아와도 새 호스트 방에 그대로, 예전 방 코드로 새로 들어오면 새 방으로 넘어가는지. 옮겨지지 않으면(핑이 비슷) 예전처럼 바로 시작.
  - 코드: `shared/hostElection.js`(새, 선출) · `server/HostMigration.js`(새, 서버 진행) · `GameServer`(addrs·localId·movedTo·restore·rejoinDone, HELLO resume/addr·REDIRECT) · `Lobby`(snapshot·fromSnapshot·claim·dropReserved) · `client/HostSwitch.js`(새, measureAll·openMigratedRoom) · `App`(PROBE·MIGRATE·MIGRATE_GO·REDIRECT, switchHost·rejoin, relay 정리) · `PeerNetwork`(measure·핑 응답·link.addr) · `main.js` network.measure·createServer restore · `protocol.js` 메시지 6개 · `balance.net.host` · 글씨 `net.hostMoved` · 시험 `tests/hostMigration.test.mjs`.

- **잉크병 기믹 + 술래 준비 시간** (2026-11-30, 포크 세션 · worktree `콘텐츠 자동화\Ink-Escape-xp` 브랜치 `feat-xp-levelup` → main). 기획(사용자 확정, 아래 "사용자가 확정한 결정"에도 있음):
  - **준비 시간**: 경기 전 준비 시간(로비에서 방장이 30·60·90초, 기본 60). 10분 타이머는 준비가 끝난 뒤부터. 술래: 몬스터 그림을 미리 그려 저장 + 처음 잉크병(맵 최대의 절반, 바로 완성)을 지도에 배치. 못 놓은 병은 끝날 때 자동 배치(규칙 지켜 흩어 놓기). 술래는 준비 시간에 소환 불가. 플레이어: 맵을 돌아다니고 총(연습)도 쏠 수 있지만 술래가 놓은 병·오로라는 안 보이고 지우기 불가. 준비가 끝나면 플레이어는 다시 가운데(시작 지점)로 모여 시작. 술래 지도에는 준비 중에도 플레이어가 보임. 혼자 테스트는 준비 시간 없음.
  - **잉크병**: 맵마다 최대 4~6개(맵 표). 술래 잉크 회복 = 기본(지금 인원수 회복값의 40%) + 병 하나당 나머지를 나눠 더함 → 병이 최대면 지금 회복값, 0개여도 기본 회복은 있음. 경기 중 술래가 잉크를 써서(처음 값 15) 병을 그려 놓으면 25초 동안 자란다(작고 투명 → 커지며 진해짐, 기존 `prop_inkbottle` 모델 하나로 — 새 모델·애니메이션 없음). 자라는 중엔 회복에 안 더함. 놓는 자리: 시작 지점에서 12m 이상, 병끼리 10m 이상, 플레이어 근처·플레이어 눈에 보이는 곳 금지, 지운 자리에 다시 심기 가능, 쿨다운 있음.
  - **지우기**: 플레이어가 E 길게 — 다 자란 병 2초, 자라는 중 1초. 맞으면 끊김. 같이 지우기(빨라짐) 없음. 지워도 경험치는 안 줌(이미 술래 손해라서).
  - **보이기**: 병 주변에 작고 은은한 빨간 오로라(효과만, 진짜 조명 아님) — 가까이(10~12m) 와야 보이고 벽 너머로는 안 보임. 플레이어 화면엔 "남은 잉크병 n/최대" 개수만(위치는 안 알려 줌, 기존 폰트 토큰). 술래 지도엔 자기 병 전부.
  - **기존 맵 장식 잉크병은 모두 제거** (`maps.js` 궁전·미로 inkbottle 소품 — 원래 세션이 maps.js 를 고치는 중이라 그쪽에 부탁함 11-30).
  - AI 술래(준비 시간에 병 배치·나중에 다시 그리기)와 봇(병 찾아 지우기)도 같이 → 모의전으로 숫자 다듬기.
  - 진행: [x] 준비 시간 [x] 잉크병 서버 [x] 술래 화면 [x] 플레이어 화면 [x] AI·봇·모의전 [x] 시험(`npm test` 55/55) [x] 브라우저 확인 [x] **main 에 합쳐 푸시함** — 아래 "남은 것" ③④ 와 숫자 다듬기만 남음.
  - **브라우저 확인(로컬 8776, 2026-11-30)**: 방 만들기 + 봇 1 + AI 술래 + 준비 30초 → 플레이어 화면 "준비 중 0:26" + 안내, 병 개수 숨김 → 준비 중 멀리 걸어가도 끝나면 시작 지점 2m 로 돌아옴, AI 술래 병 3개 자동 배치, "🧪 잉크병 3/6", 봇이 병을 지워 알림·2/6. 혼자 테스트에서 병 4m 앞 빨간 오로라(바닥 빛을 링 → 부드러운 그라데이션으로 바꿔 은은하게), E 길게 → 진행 고리 → 지워짐 3→2. 술래 화면 잉크병 버튼("🧪 잉크병 · 잉크 15") → 놓기 안내 → 클릭 → 자라는 병 생김. 콘솔 오류 없음, smoke 통과. 고친 버그: 준비 시간이 없을 때 처음 병을 경기 시작 메시지보다 먼저 알려 화면이 놓침 → 첫 틱에 배치.
  - **코드 위치 (main 에 있음)**:
    - 서버: `src/server/systems/InkWellSystem.js`(새), `src/shared/inkwell.js`(새 — 놓을 자리 규칙·최대 수·회복 배율, 서버와 술래 화면이 같이 씀), `Match.js`(prepLeft·prepTick·wells·스냅샷 prep/wn/wellIn/er·맞으면 지우기 취소·준비 없으면 바로 자동 배치), `core.js` InkSystem(회복 × 병 배율), `commands.js`(MSG.WELL·MSG.ERASE, 준비 중 수류탄 막음), `SpawnSystem.js`(준비 중 소환 거절), `Lobby.js`(settings.prepSeconds), `AiTagger.tryWell`, `BotPlayers.wellFor`(병 찾아 지우기), `balance.js` `inkwell` 블록·`match.prepSec/prepChoices`·`ai.wellEvery/wellReserve`, `protocol.js` MSG.WELL/ERASE/WELL_RESULT · EV.WELL_ADD/WELL_GONE/WELL_SYNC/PREP_END.
    - 화면: `client/render/InkWells.js`(새 — 병 3D + 빨간 오로라, `WorldRenderer` 에 연결), `GameSession`(wells·prepLeft·wellGrowth), `TaggerView`(잉크병 버튼·개수·놓기·준비 타이머·배너), `TopDownMap`(미니맵 병 표시), `PlayerView`(E 길게 지우기 — 부활 대상이 없을 때, PREP_END 에 가운데로 이동), `Hud`(남은 잉크병 n/최대·준비 타이머), `screens.js`(로비 준비 시간 30·60·90초), `OptionsView`(잉크병 탭), `style.css`(well-btn·hud-wells·timer.prep), `strings.js` ko/en.
    - 시험: `tests/inkwell.test.mjs`(새 4개), 기존 시험은 `prepSeconds: 0`.
  - **모의전 결과(명중 75%, AI 보통, 인원당 80판)**: 봇이 병을 지우니 술래 회복이 크게 줄어 술래 승률 1인 6% · 2인 9% · 3인 6% · 4인 26% (병 전에는 27~44%). 숫자(baseRegen 0.4·비용 15·자라는 시간 25초·쿨다운 20초 등)는 사용자 확인 뒤 모의전으로 다듬기 — 아직 안 맞춤.
  - **남은 것**: ①② 끝 ③ **끝 — 원래 세션의 미로 개편 커밋(6f3fb32)에서 장식 잉크병 모두 제거됨(maps.js 에 inkbottle 0개)** (예전 메모: 기존 맵 장식 잉크병 제거(원래 세션에 부탁함 — maps.js 를 그쪽이 고치는 중, 안 됐으면 maps.js 커밋 뒤 inkbottle 소품 줄 삭제: 궁전 ~165·191~195, 미로 bottle ~360~363) ④ 미술실 맵이 생기면 `inkwell.maxByMap.artroom: 4` 추가.

## 사용자와 의논 중 (2026-11-30 — 새 작업은 시작 전에 사용자에게 먼저 물어보고 정한다, 사용자 지시)

사용자 답 5차(2026-11-30 15:30, 남은 작업 정리 보여 준 뒤):
- **잉크병 숫자**: 증강을 새로 만든 뒤 **밸런스와 한 번에** 맞춘다 (지금 술래 승률 6~26% 그대로 둠).
- **맵 3 미술실 임시 맵**: OK — 소품 변환이 끝나면 바로 짠다.
- **증강**: 사용자가 새로 만든다 → 그 뒤 전체 밸런스(`tools/sim.mjs`) 한 번에.
- **좋아요 투표**: 사람 판에서 눌러 보기는 사용자가 나중에.
- **불빛 작은 불꽃**(다음 할 일 0): 해야 함 — 미술실 다음 후보.
- **방장 자동 선택**: 좋다 (핑 기준, 경기 시작 때 고르기부터).
- **소리**: 사용자가 나중에 "필요한 소리 목록" 달라고 하면 목록을 준다 → 파일을 사용자가 만든다.
- **무기 레이어**: 고민 중 — **맨 마지막**에.
- **1인칭 앞발 그립**: 지금 좋음(더 안 고침). 캐릭터 **대기·피격·사망·재장전·부활** 동작은 사용자가 "지금 캐릭터 기준으로 ComfyUI 돌리면?" 질문 → AI 답: ComfyUI TRELLIS 는 **움직이지 않는 모델만** 만든다(뼈대·동작 없음) — 동작은 다른 방법 필요 (AI 가 제안한 방법: ① 코드 동작(피격 움찔·사망 쓰러짐·부활 통통·대기 숨쉬기 — 추천, 설치 없음) ② Mixamo 자동 리깅+클립(Adobe, 상업 무료, GLB 합치려면 Blender 필요)). → **2026-11-30 15:33 사용자: "일단 모션은 대기" — 보류, 하자고 할 때까지 손대지 않음.**
- **상태 이상 아이콘·증강 아이콘**: 사용자가 곧 준다.

사용자 답(11-30):
- **3D 모델**: 다른 기기에서 11-29 에 진행함. 피격·사망 동작은 사용자가 나중에.
- **2D**: 증강 카드 아이콘은 증강 아이디어를 더 다듬어 확정한 뒤 사용자가 만든다. 상태 이상 아이콘 4개(화상·느려짐·독·무적)는 사용자가 만든다. **효과음**도 사용자가 만들어 보내 준다.
- **무기 레이어(그림 속 칼·총, 기획 7-5)**: 나중에.
사용자 답 4차(11-30):
- **"고도" = Godot 엔진** → 답: Godot 은 게임 엔진이라 2D 그림을 3D 모델로 바꾸는 기능은 없다 (모델은 ComfyUI 등에서 GLB 로 만들어 오면 됨).
- **맵 3 소품**: "AI 가 대충 짜 주고, 만들 오브젝트 목록을 알려 주면 사용자가 만들어 교체" → 위 "맵 3 낮 미술실 오브젝트 목록" 표. 사용자는 **ComfyUI** 로 만들어 볼 예정.
- **렌더링 정리(MSAA ④)**: 아직 안 함 (사용자 확정).
- **좋아요 투표**: Firebase 연결 필요 → 사용자가 Firebase 프로젝트를 만든다 (아래 "Firebase 준비" — 사용자 진행 대기).
- 다음 작업 후보: 맵 3 임시 소품 맵 짜기 (사용자 OK 대기). 좋아요 투표는 11-30 완료(규칙 게시·실제 서버 시험까지). 남은 건 사람 판에서 실제로 눌러 보기.

### Firebase 준비 (사용자가 할 일, 2026-11-30 안내)
- **진행 상황**: 2026-11-30 1~5번 모두 완료 — 프로젝트 ID `ink-escape` (https://console.firebase.google.com/project/ink-escape/overview), Gemini·애널리틱스 끔, Firestore **(default) · asia-northeast3 서울 · 프로덕션 모드**, 익명 로그인 켬 + **자동 정리(30일) 켬**, 승인된 도메인에 github.io 추가(API 로 확인함), 웹 앱 등록 → 설정 값은 `src/config/gallery.js`.
- **규칙 게시 완료** (2026-11-30 사용자, `firestore.rules` 를 콘솔 규칙 탭에). 규칙을 바꾸면 같은 방법으로 다시 게시.
- **실제 서버 시험 완료** (2026-11-30, 사용자 허락): 아래 작업 기록. **시험 데이터가 남아 있다** — Firestore `drawings/19b0958dd8024f4bb1f0dca3327944ad`(시험 선 하나, 좋아요 2) 와 익명 계정 3개. 지워도 되고(콘솔 Firestore 데이터 탭 / Authentication 사용자 탭), 익명 계정은 30일 자동 정리로 사라진다.
1. https://console.firebase.google.com → **새 프로젝트 추가** → 이름(예: `ink-escape`) → Google 애널리틱스는 끔. **픽셀 오디세이 프로젝트에 앱으로 붙이지 말고 따로 만든다** (2026-11-30 사용자 질문 "두 개 동시에 무료로 되나" → 무료 한도는 프로젝트마다 따로라 둘 다 무료. 한 프로젝트에 섞으면 한도·보안 규칙·데이터를 나눠 쓰게 되고 Steam 으로 옮길 때도 번거롭다. 무료 요금제는 계정당 프로젝트를 보통 5~10개 만들 수 있다).
2. 빌드 → **Firestore Database** → 데이터베이스 만들기 → 위치 `asia-northeast3 (서울)` → **프로덕션 모드**로 시작 (규칙은 AI 가 써 줌).
3. 빌드 → **Authentication** → 시작하기 → 로그인 방법 → **익명** 사용 설정 (중복 투표 막기용, 무료).
4. Authentication → 설정 → 승인된 도메인에 `dhshlove01-lang.github.io` 추가.
5. 프로젝트 설정(톱니) → 내 앱 → 웹 `</>` → 앱 닉네임 → (Hosting 체크 안 함) → 나오는 `firebaseConfig` 를 AI 에게 전달.
- `firebaseConfig`(apiKey 등)는 비밀번호가 아니라 공개 식별자라 저장소에 넣어도 된다 — 보안은 Firestore 규칙으로. **요금제는 Spark(무료) 그대로, Blaze 로 올리지 말 것** (넘치면 멈출 뿐 요금 없음).
- 받으면 AI 할 일: `src/net/` 쪽에 저장소 인터페이스(`DrawingGallery` 류, Steam 으로 교체 가능) + Firebase 구현, Firestore 규칙(좋아요 1인 1회·글자 수·크기 제한), 결과 화면 좋아요 버튼.

사용자 답 3차(11-30):
- 밸런스 → 진행·완료 (작업 기록 "밸런스 모의전 도구").
- **무기 레이어**: 사용자 "레이어가 없네. 무기 던지는 모션이나 — 사람이 그린 그림에 이런 모션을 넣을 수 있나?" → AI 답: 된다. 그림을 변형(관절)하는 게 아니라 **그림 조각 전체를 통째로 움직이는 것**(무기 조각을 손잡이 쪽 끝을 축으로 돌리기 = 휘두르기, 뒤로 빠졌다 앞으로 = 찌르기/반동, 복사본을 날리기 = 던지기) + 몸 전체 기울이기·눌렸다 펴지기(스쿼시)라 어떤 그림에도 붙는다. 무기를 따로 그려야 조각이 따로 생긴다(지금은 그림 한 장 = 조각 하나).
- **Firebase**: 확인함. 범위 = **보스(술래)가 그린 그림이 마음에 들면 자율로 좋아요 투표**만 (강제 아님). 무료 한도 걱정 거의 없는 크기.
- **맵 3 소품**: 사용자 "오브젝트는 나중에 만든다 쳐도 '고도'에서 안 되나? 2D 이미지 주면?" → '고도'가 Godot 엔진인지 '코드'인지 확인 질문함. 2D 이미지로 할 수 있는 것: ① 저장소의 `img2threejs` 스킬(참고 그림 → 코드 3D 모델), ② **2D 그림을 두께 있는 종이 오리기(판지 컷아웃)로 세우기** — 그림 게임과 어울리고 그림 품질이 그대로 나온다(AI 추천), ③ 벽 장식·데칼. Godot 은 게임 엔진이라 2D→3D 변환 기능은 없다.

사용자 답 2차(11-30) — AI 답·질문 (3차에서 대부분 답함):
- **밸런스**: "승률 5:5, 명중률 75% 기준으로 시뮬레이션 돌려서 맞춰 봐" → 사실상 다음 작업. tools/ 에 봇 모의전 도구는 없음(예전 기록은 브라우저 실행) → Node 에서 실제 서버 `Match` 를 봇으로 수백 판 돌리는 실행기를 만들 계획. 물어본 것: ① 몇 명 기준(4인만 / 1~4인 모두), ② 상대 술래 = AI 술래 '보통'을 평균 사람 술래로 봐도 되는지, ③ 바꿀 숫자를 총 피해·몬스터 피해·몬스터 체력 셋으로만 한정할지(시간·잉크·재장전 등은 고정).
- **무기 레이어**: 사용자 "실제로 되나? 지금 원거리(연필 날리기·잉크병 던지기)도 좀 어색하던데" → 답: 된다. 그림 인식은 믿을 수 없으니 술래가 '무기 종류'를 고른 뒤 무기 칸에 그리는 방식(속성 C안과 같은 방식). 그린 무기를 몬스터 옆에 붙여 휘두르기 호·총구 반동 + 총구 끝에서 탄 발사 → 지금 어색함(몸 가운데서 탄이 나오고 예비 동작이 없음)을 오히려 고치는 방향. 물어본 것: 지금 원거리의 어떤 점이 어색한지.
- **Firebase 무료**: 확인한 사실(2026-11 검색) — Firestore 무료: 저장 1GiB, 읽기 5만/일, 쓰기 2만/일, 삭제 2만/일, 전송 10GiB/월. **Cloud Storage(이미지 파일)는 이제 Blaze(카드 등록) 필요** → 쓰지 않는다. 그림은 PNG 가 아니라 획 데이터(점 좌표 압축)로 Firestore 에 저장(한 장 수 KB → 1GiB 면 10만 장 이상). Spark 는 한도를 넘으면 다음 날까지 멈출 뿐 요금이 안 나온다. 실시간 리스너 금지, 페이지 단위로 읽기·캐시, 익명 로그인(무료)으로 중복 투표 방지. 물어본 것: 갤러리에 저장할 그림 = 판마다 명예 투표 1등만인지, 모든 몬스터인지.
- **맵 3 3D 소품 (Tripo 토큰 없음)**: 제안한 대안 — (1) CC0 무료 에셋 팩(Kenney·KayKit·Quaternius: 상업 무료, 귀여운 로우폴리 — 미술 전용 소품이 있는지는 찾아봐야 함, 기존 맵과 화풍 맞는지 확인), (2) 무료 AI 3D: Microsoft TRELLIS(MIT, 상업 가능 — Hugging Face 데모 또는 NVIDIA 그래픽카드 VRAM 넉넉하면 로컬), **Hunyuan3D 는 라이선스가 한국을 제외해서 쓰면 안 됨**, Tripo·Meshy 무료 크레딧은 결과물 상업 이용 조건 확인 필요, (3) 2D 로 귀여움 채우기(벽 그림·포스터·물감 튄 자국 데칼 + 밝은 파스텔 테마는 코드로), (4) 물감 튜브·크레파스처럼 단순한 모양만 코드 모델. AI 추천: 테마·조명·2D 장식 + CC0 가구 + 대표 소품 2~3개만 TRELLIS 시험. 물어본 것: NVIDIA 그래픽카드 있는 기기가 있는지, 외부 CC0 에셋 써도 되는지, 벽 그림 2D 를 직접 그릴지.

- **다음 후보 (1차 답, 참고)**:
  - (a) **밸런스: 총 피해 · 잉크 몬스터 피해 · 몬스터 체력** (사용자가 꼭 해야 한다고 함). 지금 숫자: 총 10×10발/초(명중 45% 면 초당 ~45), 탄창 30·재장전 1초 / 몬스터 HP = 잉크×30(잉크 50 그림 = 1,500 → 혼자 ~33초, 4명 ~8초) / 근접 초당 8(HP 100 을 ~12.5초) / 원거리 발당 6·2초마다. 모의 기록: 봇4 대 AI 술래 보통 2~4분 전멸.
  - (b) **명예 투표 + 그림 갤러리**: 사용자 질문 "Firebase 쓰다가 Steam 으로 넘길 수 있나" → 답: 가능. 저장소를 `Link` 처럼 인터페이스(`DrawingGallery` 류) 뒤에 두면 Firebase→Steam Workshop(UGC, 투표 기능 있음)이나 자체 서버로 갈아 끼울 수 있고, 데이터는 내보내서 옮긴다. 공개 갤러리 전에 신고·숨기기(다음 할 일 7) 필요, Firebase 보안 규칙 필수(저장소 공개 — 비밀 값 커밋 금지).
  - (c) **맵 3 미술실**: 사용자 "귀염뽀짝했으면, 지금 2개 맵이 너무 어둑어둑" → 밝고 귀여운 맵. 확인할 것: 밤인지 낮(방과 후 햇살)인지, 기존 두 맵도 밝게 할지, 3D 소품은 사용자 Tripo 인지 코드 모델인지.
  - (d) **방장 자동 선택·이전**: 사용자 질문 "딜레이 생기나, Steam 기준으로 맞나" → 답: 방장을 핑 좋은 사람으로 고르면 오히려 다른 사람 딜레이가 준다(지금 구조는 모든 입력이 방장 PC 를 거침). 이전은 평소엔 영향 없고 방장이 나갈 때만 1~3초 멈춤(지금은 판이 끝남). Steam 소규모 협동 게임에서 흔한 방식(로비 주인 이전·SDR 핑 측정 API 있음)이라 맞지만, 판 도중 이전은 상태 복제가 필요해 크고, PeerJS 연결 부분은 Steam 때 다시 짠다(선출·상태 넘기기 로직은 재사용). AI 의견: 경기 시작 때 방장 고르기만 먼저, 판 도중 이전은 Steam 연결 때.

## 다음 할 일 (우선순위)

0. ~~다른 불빛도 작은 불꽃으로~~ — 2026-11-30 완료(작업 기록). 새 불빛 소품은 `config/flames.js` 에 한 줄.

0-1. **성능 남은 것** — 2026-11-30 거의 완료(작업 기록). 남은 건 ④ 캔버스 MSAA + 후처리 MSAA 이중 하나: 끄려면 총 오버레이를 rtScene 안에 그려야 하는데 그러면 총이 톤매핑·블룸·색보정을 받아 **지금 맞춘 총 색·밝기가 달라진다** (모양을 지키려면 오버레이 전용 MSAA 타깃 + 합치기 단계에서 얹기 — 메모리 이득은 거의 없음). **2026-11-30 사용자에게 전후 비교를 보여 줌** (배포 사이트에서 콘솔로 `fx.overlay` 를 `post.overlay` + `post.present` 로 잠시 바꿔 찍음): 바꾸면 총·앞발이 더 밝고 대비가 세지고(노출 1.55·ACES), 레드도트·금속 하이라이트에 블룸이 번지고, 장면 색보정을 같이 받는다. 이득은 화면 MSAA 버퍼(1080p 약 66MB)와 매 프레임 resolve — 데스크톱 GPU 에선 체감 거의 없음. **AI 추천: 지금은 안 함**(노트북 렉 얘기가 나오면 총 밝기 `GUN_VM` 재조정과 같이). **2026-11-30 사용자: 아직 안 함** — 하자고 하면 위 방법 + `GUN_VM` 낮춰 예전 느낌에 맞추기. ⑤ 정적 맵 `matrixAutoUpdate` 는 재 보니 이득이 없어 안 함(작업 기록).
0. **아트 방향 (선 없이 자연스러운 다크 마왕 방)** — 1·2·3단계 완료(2026-11-28, 위 기록). 남은 건 **4단계 형태·밀도(3D 에셋: 모서리 깎인 기와·난간·계단, 사슬·해골 더미, 원경 창밖 하늘)**. `docs/art_direction_dark_palace.md` 참고.
1. **AI·봇 밸런스 맞추기** — 2026-11-30 모의전으로 '보통' 기준 1~4인 50:50 완료. AI 쉬움 ~25%·어려움 ~75% 간격 조정, 맵별 보정(`ink.byMap`)도 11-30 완료. 남은 것: 사람이 섞여서 실제로 해 보고 느낌 확인, 새 맵이 생기면 `node tools/sim.mjs --maps <id>` 로 재서 byMap 한 줄. 사람이 섞여서 해 보고 `balance.ai.levels`(AI 술래)·`balance.ai.bot`(봇) 조정. 모의 기록은 작업 기록 참고. (보급 카드 2026-11-26, AI 술래·봇 2026-11-29 완료)
2. 핑 기준 방장 자동 선택 — 2026-11-30 **경기 시작 때 고르기 구현**("지금 진행 중" — 사람 3명 판 확인만 남음). 판 도중 이전은 Steam 때.
3. 소리: 효과음 교체·배경음악 (사용자와 의논한 우선순위 4번)
4. 명예 투표 + 그림 갤러리 (이때 Firebase 같은 저장소 검토)
5. 무기 레이어 (칼 휘두르기·총 쏘기)
6. 맵 3 — 2026-11-30 **햇살 미술실 임시 맵 완료**(작업 기록, 창밖 풍경·창 햇살까지). 남은 것: 사용자 2D(벽 포스터·물감 자국), ☆ 소품(조명·건조대·개수대·팔레트·붓통·크레파스·모빌), 케이크 거점 오르기(경사), 밸런스(`ink.byMap.artroom` — 증강 뒤 한 번에)
7. 신고·다른 사람 그림 숨기기·스트리머 모드
8. 1인칭 앞발 — 2026-11-29 Tripo 3D 손 4종 + **관통 0·그립 각도 일치 보정 완료**. 남은 건 손가락이 그립을 감싸는 느낌(모델 자체가 C자 주먹) — Tripo 에서 그립 전용 손을 뽑으면 가장 좋다 · 효과음 파일
9. 캐릭터 **대기(idle) 클립** — 지금은 정지 시 바인드(A포즈)다. Tripo 에서 idle 을 뽑아 `assets/models/<동물>.glb` 안에 넣으면 `CharacterRig` 가 `pickClip(clips,'idle')` 로 자동 재생(코드 한 줄 추가). 있으면 로비 단상도 훨씬 살아난다.
10. 애니메이션 클립 추가(피격·사망·재장전·부활) — 같은 리그에 클립만 늘리면 된다(`CharacterRig` 가 이름으로 찾는다).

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
| ☆ | `art_lamp` | 천장 둥근 조명 / 펜던트 등 | 1.2 | 샹들리에 자리 |
| ☆ | `art_drying_rack` | 그림 말리는 철제 건조대 | 2.0 | 방 가장자리 |
| ☆ | `art_sink` | 물감 묻은 개수대 | 1.8 | 한 곳 |
| ☆ | `art_palette` | 물감 팔레트 | 0.5 | 책상 위 장식 |
| ☆ | `art_brush_jar` | 붓 꽂힌 물통 | 0.35 | 책상 위 장식 |
| ☆ | `art_crayon_box` | 크레파스 상자 | 0.35 | 책상 위 장식 |
| ☆ | `art_mobile` | 천장에 매단 종이 모빌 (별·구름) | 2.0 | 전시실 천장, 분위기 |

2D (같은 목록, 넣는 법은 아래 2D 목록 방식 — 테마 `themes.js` 에 키): 바닥 텍스처(밝은 나무 마루, 심리스) · 벽 텍스처(크림색/파스텔 벽, 심리스) · 천장 텍스처 · 벽에 붙일 아이들 그림 포스터 4~6장 · 물감 튄 자국 데칼 3~4장 (투명 PNG).

## 맵 1·2 추가 오브젝트 목록 (2026-11-30 — 사용자 "미로에 해골바가지 같은 거", ComfyUI 로 만들어 줌)

지금 있는 것 — 궁전: 스테인드글라스 창·왕좌·발판·카펫·잉크병·샹들리에·통·상자·기둥·벽 몰딩·아치·서까래·탈출문. 미로: 통·상자·잉크병·기둥·벽 몰딩 + **코드 도형** 깃발·벽 사슬·돌무더기(`DungeonKit`). → 둘 다 "창고 소품" 위주라 **그 맵만의 이야기 소품**이 없다.
- 방향: 무섭기보다 **귀여운 으스스함** (만화 해골, 둥근 모서리). 궁전 = 검붉은 돌·금장식, 미로 = 이끼 낀 회색 돌·녹슨 쇠.
- **엄폐물(★엄)** 은 시야·동선을 바꿔 맵 밸런스가 달라지니 넣은 뒤 `node tools/sim.mjs --maps <맵>` 으로 다시 재서 `ink.byMap` 조정.
- 넣는 법: 위 3D 목록과 같음 (`assets/models/<이름>.glb` + `config/models.js` `prop()` 한 줄, 배치는 `maps.js` props). 파일 조건은 미술실 목록과 같음.
- **ComfyUI 순서**: TRELLIS 는 그림 → 3D 라서 ① 글→그림으로 참고 그림 ② 그 그림을 TRELLIS 에. 그림 프롬프트 공통 앞말: `single game prop, centered, whole object visible, 3/4 front view, plain white background, soft even lighting, stylized cartoon, chunky rounded beveled shapes, hand-painted texture,` + 맵별 끝말 (궁전 `dark demon king palace, deep crimson and gold, black stone` / 미로 `cute spooky dungeon keep, mossy grey stone, rusty iron`).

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

2D 로 충분한 것: 거미줄(모서리, 투명 PNG), 벽 낙서·핏자국 대신 **잉크 낙서** 데칼.

## 효과음 목록 (2026-11-30 — 사용자가 만들어 보내 줌)

지금은 전부 `render/Sfx.js` 가 WebAudio 로 합성한 임시 소리(18개). **파일 불러오기 장치는 아직 없다** → 파일이 오면 AI 가 `assets/sfx/<키>.ogg` + 표 한 줄(파일 있으면 파일, 없으면 지금 합성음 — 모델 교체와 같은 방식)을 만들고, ☆ 새 소리는 쓰는 곳에 연결한다.
- **소리 방향**: 낙서·잉크·종이 게임 → 모든 소리에 **종이·연필·잉크·지우개 질감**을 섞어 "이 게임 소리" 로 통일. 총은 장난감처럼 가볍지 않게 펀치는 있되 귀엽게.
- **파일 조건**: `.ogg`(또는 .wav 를 주면 AI 가 변환), 44.1/48kHz, **모노**(위치 소리), **앞 무음 0** (총성은 특히), 최대 -1dB, 자주 나는 소리(총·명중·발소리·몬스터 공격)는 **3~4개 변형**(`shot_1`…).
- **프롬프트 공통 끝말**: `game sound effect, clean, dry, close-mic, no music, no voice, no reverb tail` (모델은 영어 프롬프트가 잘 됨). ComfyUI 라면 Stable Audio Open(Stability 커뮤니티 라이선스, 연 매출 100만 달러 미만 무료) 등 — 라이선스 확인.

| 우선 | 키 | 언제 | 길이 | 프롬프트 |
| --- | --- | --- | --- | --- |
| ★ | `shot` | 총 한 발 (초당 10발) | 0.15s | `punchy compact rifle shot, tight low thump with a crisp snap, slight paper pop texture, very short, no echo` |
| ★ | `hit` | 몬스터 명중 | 0.1s | `bullet hitting thick cardboard paper, soft papery thwack with tiny ink splat, very short` |
| ★ | `hitKill` | 처치 한 발 | 0.25s | `satisfying high bright ding, cartoon kill confirm chime, short sparkle` |
| ★ | `kill` | 몬스터 사라짐 | 0.6s | `paper monster tearing apart and bursting into ink splash, crumple and wet splat, cartoon` |
| ★ | `hurt` | 플레이어 피격 | 0.25s | `cute small animal getting hit, short soft grunt-like impact, padded thump, no words` |
| ★ | `mon_attack` | 몬스터 근접 공격 (새) | 0.3s | `paper creature swiping claw, fast whoosh with paper flap and scratchy pencil scrape` |
| ★ | `mon_throw` | 몬스터 원거리 발사 (새) | 0.3s | `throwing a pencil like a dart, quick whoosh with wooden rattle` |
| ★ | `proj_hit` | 탄이 맞음 (새) | 0.3s | `ink blob splatting on target, wet squishy splat, cartoon` |
| ★ | `step` | 발소리 (새, 4변형) | 0.15s | `small animal footstep on wooden floor, soft padded tap` |
| ★ | `reload` | 재장전 | 1.0s | `rifle magazine out and in, clean mechanical clicks, toy-like but solid, bolt pull at end` |
| ★ | `pending` | 소환 장판 3초 | 3.0s | `ominous pencil scribbling getting faster, rising scratchy drawing sound, building tension` |
| ★ | `spawn` | 몬스터 등장 | 0.8s | `paper drawing popping out into 3D, page flip whoosh and pop, magical ink burst` |
| ★ | `boom` | 지우개 수류탄 폭발 | 0.8s | `cartoon eraser explosion, rubbery bouncy boom with crumbs scattering, punchy low end` |
| ☆ | `grenade_throw` | 수류탄 던짐 (새) | 0.4s | `small rubber eraser tossed, quick whoosh and bounce` |
| ☆ | `boss` | 보스 소환 공지 (새) | 2.0s | `huge scribbled monster roar made of crumpling paper and low ink rumble, dramatic` |
| ☆ | `dash` | 몬스터 돌진 (새) | 0.5s | `fast paper whoosh charge, rushing wind with flapping sheets` |
| ☆ | `death` | 내가 쓰러짐 | 1.2s | `cute character fainting, descending cartoon slide whistle with soft thud` |
| ☆ | `revive` | 부활 | 1.0s | `warm magical revive chime, rising sparkle, hopeful` |
| ☆ | `heart` | 두 번째 심장 발동 (새) | 0.8s | `heartbeat thump then bright shield shimmer` |
| ☆ | `siren` | 1분 남음·문 예고 | 2.0s | `playful alarm bell, school bell ringing, urgent but cute` |
| ☆ | `door` | 탈출문 열림 | 1.5s | `heavy wooden door unlocking, chains falling, creak open` |
| ☆ | `escape` | 탈출 성공 (새) | 2.0s | `victory jingle, short bright fanfare, cheerful` (음악성 — 짧게) |
| ☆ | `lose` | 전멸·패배 (새) | 2.0s | `sad cartoon defeat sting, short descending notes` |
| ☆ | `crate` | 보급 상자 착지 | 0.8s | `wooden supply crate landing with thud, then a sparkle chime` |
| ☆ | `pickup` | 카드 열림 | 0.5s | `cards fanning out, paper shuffle with a bright chime` |
| ☆ | `card` | 카드 고름 (새) | 0.3s | `card selected, crisp paper snap with soft ding` |
| ☆ | `burn` / `poison` / `slow` | 상태 이상 시작 (새) | 0.5s | `small fire whoosh sizzle` / `bubbly toxic gurgle` / `ice crackle freeze` |
| ☆ | `draw` | 술래가 그리는 중 (새, 반복) | 1.0s 반복 | `pencil drawing on paper, continuous scribble, seamless loop` |
| ☆ | `click` | UI 버튼 (새) | 0.05s | `soft UI click, paper tap` |
| ☆ | `empty` · `shell` · `tick` | 탄 없음 · 탄피 · 카운트 | 0.1s | `dry trigger click` · `small brass casing tink on wood` · `soft clock tick` |
| 나중 | 배경음악 | 로비·전투·마지막 1분 | 1~2분 반복 | 따로 의논 |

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

## 알려진 문제

- 방장 탭이 뒤로 가면 브라우저가 타이머를 늦춰 다른 사람 화면이 끊긴다.
- PeerJS 공개 중개 서버(0.peerjs.com)는 AI 작업 환경에서 접속이 막혀 있어 실서버 접속은 사용자 PC 에서만 확인 가능.
- 인게임 다른 플레이어 몸(진짜 GLB)에 든 총이 몸에 조금 파묻혀 있다(원거리에서는 티가 안 남). 몸에 맞춰 총 위치만 더 다듬으면 된다 — `AnimalModels.rifleMesh()`.
- 효과음은 아직 임시.

## 작업 기록

### 2026-11-30 · 3인칭 총(봇으로 확인) · 네 동물 앞발 · 총·팔 당기기
- **사용자**: "총 3인칭 봇 추가해서 보면 안 됨? 나머지 앞발도 확인" · "총이랑 팔을 좀 당겨서 팔 아래 잘리는 거 없애줘 (4마리 다)".
- **3인칭 총** (방 만들기 + 봇 1 + 준비 90초로 몬스터 없이 봇 앞에서 확인): 총 한가운데를 손 뼈에 맞춰서 길어진 새 총의 뒤 절반이 몸속에 묻혔다 → `CharacterRig.placeGun` 이 총의 손잡이(모델에서 잰 `grip`)를 손에 맞춤(`GRIP_HAND` 로 더 옮길 수 있음). 3인칭 크기 `AnimalModels.createAnimalModel` 1.1 → **0.85**(0.8m × 0.85 ≈ 예전 0.68m — 1인칭만 크게).
- **네 동물 앞발**: 동물마다 엄지가 총에 닿되 안 뚫는 좌우 자리를 다시 잼 → `FRONT2_DX_NEW` { 시바 -0.033, 곰 -0.044, 토끼 -0.048, 고양이 -0.055 } (예전 값으로는 토끼 10·고양이 7 점이 총 안). 팔 끝은 `extendForearm` 으로 네 동물 모두 화면 아래 밖.
- **총·팔 당기기**: `GRIP_VIEW` (-0.05, -0.105, -0.005) → **(-0.05, -0.095, 0.025)** — 카메라 쪽 0.03·위 0.01, 앞발은 총을 따라감. 800×600·1280×640 화면에서 팔이 화면 아래 밖까지 이어짐 확인.
- **검증**: `npm test`, 브라우저 스크린샷(곰 3인칭 앞·옆, 곰·토끼 1인칭).

### 2026-11-30 · 케이크 층층이 오르기 · 대기실·결과 횃불 빼기 · 결과 화면 맵 배경·악마 눈 반짝임
- **사용자**: "케이크 층층마다 점프해서 올라갈 수 있게", "대기실이나 결과 화면 횃불도 수정", "결과 화면 캐릭터 눈이 아직 빛남". 물어본 것(답): 점프 1.22m 로는 1층(1.5m)·2층(3.15m) 못 오름 → **옆에 발판 소품**(케이크 크기·점프 그대로) / 횃불 → **대기실·결과에서도 빼기**.
- **케이크** `maps.js buildArtRoom`: 모델(4.5m)을 높이별 반지름으로 재서 층 = 그림 없는 원기둥 3개 `caketier`(r 2.0·h 1.5 / r 1.42·h 3.15 / r 0.88·h 3.45, tall). 발판: 시작 지점 쪽(남동 45°) 물감통 h0.5 → 캔버스 더미 h1.0 → 1층, 1층 가장자리 위 물감통(y 1.5, 윗면 2.0) → 2층 → 3층. 예전 `put('cake')` 이 쓰던 난수 3개는 그대로 소비(다른 소품 자리 안 바뀌게). 서 있는 높이 `groundAt` 로 확인(0.5·1.0·1.5·3.15·3.45).
- **횃불** `CharacterStage.buildThemeRoom`: 테마가 `torches:false`(궁전·미로·미술실 모두)면 대기실·결과 뒷벽 횃불 없음.
- **결과 화면**: `ResultView` 가 방금 판의 `mapId` 로 무대를 만든다(예전엔 늘 궁전) — `App.endMatch` 가 넘김. 캐릭터 반사 없는 재질(`makeMatte`)을 결과 화면에도(예전엔 대기실만 → 악마 눈이 번들거림). 무대 방에도 테마 `kitColors`(미술실 걸레받이가 남색 띠로 보였다). 바닥 반사(사용자): 단상(prop_pad)도 반사 없는 재질(`makeMatte(m, 1)`), 결과 스포트라이트 26 → 18.
- **검증**: `npm test` 58/58, 소품 검사(케이크 층끼리 겹침만 — 일부러), 브라우저: 케이크 앞 발판, 결과 화면 미술실 배경·횃불 없음·악마 눈 무광.

### 2026-11-30 · 총 교체(사용자 낙서 소총 3D) + 앞발 맞추기 · 방장 자동 선택(경기 시작 때, 사람 판 확인 전)
- **총**: 사용자 그림(채팅 첨부 → `art/models/gun_scribble/ref_user.webp`, 사용자 제작 2D) → `tools/comfy_trellis.mjs` (`FACES=15000` — 1인칭으로 가장 크게 보이는 물체) → `assets/models/gun_scribble.glb`(1.2MB). `config/models.js gun`: url 교체, `rotateY: Math.PI`(TRELLIS 결과는 총구 +Z), `size 0.8`(예전 0.62 — 새 총이 날씬하고 사용자 "더 키워도"), `darkenNeutral` 뺌(흰 낙서가 어두워져서). 예전 Tripo 총 `assets/models/gun.glb` 는 남겨 둠(되돌리기: url·rotateY -π/2·size 0.62·darkenNeutral 0.3). 손잡이·앞몸통 자리는 ModelLibrary 가 모델에서 자동으로 잼(새 총 grip (0,-0.077,0.165)·handguard y 0.008 z -0.147 halfW 0.028).
- **앞발(사용자: 엄지가 총을 통과 · 팔 아래 잘린 게 보임)**: `AnimalModels.js` — 새 총용 기울기 `FRONT2_ROT_NEW [-0.4,0.25,0.2]` + 좌우 `FRONT2_DX - 0.005` → 시바 기준 앞발 점 중 총 안 0개(브라우저에서 총 메시로 레이 홀짝 검사). 잘린 팔: 새 `extendForearm()` — 앞발 GLB 팔뚝의 잘린 끝 단면(바닥 4%)에서 팔뚝 방향으로 같은 굵기 원기둥(길이 = 모델 높이 ×1.6)을 이어 붙이고 UV 를 잘린 끝 평균 한 점으로 → 같은 색, 화면 아래 밖까지. `tune2()` 가 `globalThis.__paw2` 를 읽게(콘솔에서 바로 맞춰 보기). 곰·토끼·고양이는 화면으로 확인 안 함.
- **방장(계산 PC) 자동 선택**: 위 "지금 진행 중" 참고 (구현·Node 시험 완료, 사람 3명 판 확인 남음).
- **검증**: `npm test` 58/58(새 3개), 로컬 smoke 통과, 브라우저(8775) 1인칭 총·앞발 스크린샷(미술실), 콘솔 오류 없음. 헤드리스 3탭 멀티 시험은 WebRTC 연결 실패(이 PC 헤드리스 한계)로 못 함.

### 2026-11-30 · 불빛은 불꽃 하나하나 작게 — 촛대·양초·횃불 (다음 할 일 0 완료)
- **사용자**: 샹들리에처럼 다른 불빛도 초마다 작게 (11-30 확정 결정), "맞아 불빛 수정해야함".
- **공용 모듈** 새 `render/FlameSprites.js` `addFlames(scene, holder, modelName)` + 좌표 표 새 `config/flames.js` (모델 이름 → tips·lift·flame·halo). `PalaceBuilder.buildMapProps` 가 소품마다 부름 → **새 불빛 소품 = 표 한 줄**. 샹들리에 전용 고리(`CHANDELIER_CANDLES`)는 표로 옮김(값·모양 그대로).
- **좌표 재는 법**(이번에 쓴 임시 스크립트, 저장소엔 없음): GLB 정점을 ModelLibrary 와 같게 정규화(x·z = 상자 가운데 기준, y = 바닥 기준, 가장 긴 변 = 1) → y 가 일정 높이 이상인 점 중 반지름 0.05~0.06 안에 더 높은 점이 없는 것 = 불 붙는 끝(국소 최고점). 샹들리에는 기존 표와 같은 값이 나와 확인됨.
- **대상**: 궁전 촛대 `palace_candelabra`(초 5, 모델에 불꽃 모양이 있어 그 가운데로 `lift -0.06`), 미로 양초 무더기 `maze_candles`(불꽃 7), 샹들리에(초 6, 그대로). 횃불 `DungeonKit.buildTorch` 는 불꽃 0.7×0.95 → 0.34×0.5, 빛무리 3.8 → 1.1(투명도 0.36 → 0.24) — 지금 게임 맵엔 횃불이 없고(벽 횃불 없음 결정) 대기실 뒷벽에만 있다(화면 밖). `PalaceAtmosphere` 가산 판들은 빛 웅덩이·창 빛이라 대상 아님.
- **검증**: `npm test` 55/55, 로컬 smoke 통과, 브라우저(8775) 궁전 촛대 초 5개·미로 양초 7개에 작은 불꽃 하나씩 확인(스크린샷), 콘솔 오류 없음.

### 2026-11-30 · 창밖 하늘·들판 + 창 햇살 (미술실) · 모든 창 빛이 바닥으로 갈수록 넓고 옅게
- **사용자**: "창문 뒤에는 하늘이랑 들판 그림, 궁전처럼 빛 들어오는데 색상 어울리게" + "창문에서 바닥으로 갈수록 빛이 넓고 옅어지게" + "모든 창문들 공통" + "바닥 빛 효과가 너무 강해, 반으로(번쩍이는 것)".
- **창밖 그림** 새 `render/WindowView.js`: 창 GLB(`art_window`) 유리면이 벽 속에 묻혀 창살 사이로 벽이 보였다 → 벽면 바로 앞(창살 뒤, 소품 자리에서 0.1m 벽 쪽)에 풍경 판. 풍경은 코드로 그린 파스텔 파노라마 1장(하늘·해·뭉게구름·먼 언덕·나무·들판·꽃), 창마다 다른 부분. 테마 값 `themes.js artroom.windowView`. 사용자가 2D 풍경을 주면 `landscapeTexture()` 대신 이미지로.
- **창 빛 공용 모듈** 새 `render/WindowLight.js` — `PalaceAtmosphere` 의 스테인드글라스 빛줄기·바닥 창 모양 빛을 빼내 궁전·미술실이 같이 씀 (`buildWindowLight(group, map, { kinds, win, color, ... })`). 격자 맵은 `SceneBuilder` 가 `theme.windowLight` 로 부름. 미술실: 따뜻한 햇빛 0xffdc96, 밝은 방이라 빛줄기를 궁전보다 세게(0.12·0.09), 반구광 1.6 → 1.35 (햇살이 보이게).
- **넓고 옅게(모든 창)**: 빛 기둥의 바닥 단면을 창 가운데 바닥점 기준 1.6배(`spread` 0.6), 바닥 쪽 투명도 `fade` 0.7 → 0.92. 바닥 창 모양 빛·둘레 빛도 같은 비율로 넓힘. 궁전도 바뀜(보라 빛줄기가 바닥 쪽으로 퍼지며 옅어짐).
- **바닥 빛 절반**: 모든 창의 바닥 창 모양 빛·둘레 빛 = 기본 0.13·0.035(궁전, 예전 0.26·0.07), 미술실 0.2·0.05.
- **검증**: `npm test` 55/55, 로컬 smoke 통과, 브라우저(8775) 미술실 창(정면·옆)·궁전 창 확인, 콘솔 오류 없음.

### 2026-11-30 · 맵 3 "햇살 미술실" 임시 맵 + 소품 10개 3D
- **사용자**: 미술실은 귀엽고 밝게(낮 햇살), "AI 가 임시로 짜고 사용자가 바꿔 끼움", "미술실 다 되면 그거 먼저 커밋". 3D 는 빠른 설정(결정 그대로).
- **소품 3D 10개** (Gemini 그림 → `tools/comfy_trellis.mjs` 빠른 설정 → `assets/models/art_*.glb`, 합 약 7MB): 케이크(면 1만)·돼지 석고 흉상(면 1만)·이젤·책상·큰 탁자·의자·물감통·찬장(문 열림)·캔버스 더미·창문. 입력 그림(워터마크 지움) `art/models/<이름>/ref_clean.png`, 원본 `ref_gemini.webp`. 한 장 1~9분(RTX 4060). 등록 `config/models.js` (`TRELLIS` 재질), kind→모델 `PalaceBuilder` `MODEL_OF`·`FALLBACK`(파스텔 임시 도형).
- **맵** `shared/map/maps.js buildArtRoom` (id `artroom`, 로비 맵 고르기 3번째 "햇살 미술실"/"Sunny Art Room"): 49×49, 가운데 전시실(케이크 조형물·흉상·이젤 전시) + 미술실 1(책상 6·의자) · 현관(북문) · 미술실 2(큰 탁자) · 서쪽 그림 교실(서문, 흉상 둘레 이젤 반원) · 동쪽 방(동문) · 조소실(흉상 줄·큰 탁자) · 막다른 캔버스 창고·재료 창고. 복도 3~4칸(보스 지름 3.2m), 창문 10개(바깥쪽 벽, 아래끝 1.6m). 소품 95개 — 칸 좌표 `put()` + `ART` 표(충돌·높이, 측정한 모델 비율), 흩기는 고정 씨앗. 겹침·보스 길(반지름 1.6 BFS) 검사 문제 0.
- **테마** `themes.js artroom` + 새 테마 값(다른 맵엔 영향 없음): `kitColors`(걸레받이 나무색·외곽선 진갈색·벽 윗면 하늘색 — `SceneBuilder`), `floorTile` 4m(`SceneBuilder`), `ceilingColor`(`DungeonKit.ceilingMaterial`), `post` 노출 1.2·색보정 약하게(`PlayerView`), `topPost` 술래 탑뷰 노출 1.05(`TaggerCam`). 빛: 반구광 1.6·햇빛 키 1.6 (처음 2.6 은 하얗게 날아감), 안개는 아주 멀리. 텍스처 `assets/tex/art_wall|floor|ceiling.jpg`(Gemini).
- 같이: `balance.inkwell.maxByMap.artroom 4`, `tests/bots.test.mjs` 맵 목록에 미술실, `tools/sim.mjs` 기본 맵에 미술실.
- **모의전**(명중 75%, 인원당 60판): 미술실 술래 승률 17~32% (같은 조건 미로 25~50%) — 밸런스는 증강 뒤 한 번에(사용자) → 그때 `ink.byMap.artroom`.
- **검증**: `npm test` 55/55, 로컬 smoke `{"monsters":1,"errors":[]}`, 브라우저(8775) 혼자 테스트 미술실 — 1인칭(미술실 1 책상·창문, 조소실 흉상·큰 탁자, 전시실 케이크)·술래 탑뷰, GLB 10개·텍스처 3장 200, 콘솔 오류 없음.

### 2026-11-30 · 미로 개편: 기둥 → 이야기 소품, 이끼 돌 텍스처(큰 벽돌), 장식 잉크병 제거
- **사용자**: 미로에 해골 같은 소품 + "벽돌 크게(자글거리지 않게), 천장 좋음, 바닥 살짝 어둡게, 기둥은 빼고 그 자리에 어울리는 오브젝트 — 너무 비어 보이지 않게" + (포크 세션 경유) 장식 잉크병 전부 빼기 + "미로 끝나면 바로 커밋".
- **모델 10종** (Gemini → `tools/comfy_trellis.mjs`, 원본 `art/models/maze_*/ref_gemini.webp`): 해골 무더기·뼈·관·철창·표지판·사슬 무더기·묘비·초·돌무더기·깃발. 앞 7개는 면 1만, 뒤 3개(초·돌무더기·깃발)는 빠른 설정(면 6천). 10개 합 8.3MB. `models.js` `prop('maze_*', 크기, 'bottom', TRELLIS)`, `PalaceBuilder` `MODEL_OF`/`FALLBACK`(kind: skulls·bones·coffin·cage·signpost·chainpile·tombstone·candles·rockpile·boneflag — 궁전·던전 kind 와 안 겹치게). 철창은 `hang` → 위끝 VIEW_H + 천장까지 사슬.
- **배치** `maps.js buildMaze` (고정 씨앗, 칸 안에서 조금씩 어긋나게·돌려서): 방마다 주제 — A 감옥(철창 2·사슬·해골·뼈), E 막다른 방(해골·뼈·초), G 막다른 방(작은 묘지), C·I(관·묘비·초·해골), H(철창·사슬·돌무더기), D·J(돌무더기·묘비·뼈), 갈림길 표지판 3, 북 탈출문 안쪽 깃발 2(대칭). **기둥 22개 삭제** → 같은 자리(`pillarSpots`)에 돌무더기 5·관 5·묘비 5·해골 4·깃발 3 (엄폐물). 새 소품 54개, 벽·기둥·다른 소품·시작점과 안 겹침 스크립트로 확인.
- **텍스처** (`themes.js maze`): `assets/tex/maze_wall.jpg`(이끼 회색 벽돌·녹슨 징)·`maze_floor.jpg`(자갈, 18% 어둡게)·`maze_ceiling.jpg`(나무 들보). 벽돌 크게: 새 `render/worldUv.js` — 벽(칸마다 같은 상자 InstancedMesh)을 UV 대신 **실제 위치 기준**으로 텍스처를 입혀 칸 경계에서도 이어짐, 한 장 = 7m (`themes.js wallWorldTile`, 4m 도 14m 벽엔 잘았다). 기둥 텍스처는 기둥이 없어져 무관.
- **밸런스**: 기둥이 빠져 시야가 트이자 술래 ~25% → `ink.byMap.maze.monDmg` 0.9 → **1.15** (평균 48%, AI 쉬움 17~41 / 어려움 64~91 순서 유지). ※ 경험치·구급 상자 규칙 전 측정 — 증강 개편 뒤 다시 (위 계단 기록 메모).
- **장식 잉크병 제거** (궁전 왕좌 곁 6 + 벽가 무더기 3, 미로 5): 잉크병은 포크 세션의 새 "잉크병" 놀이 요소로만 쓴다.
- **검증**: `npm test` 51/51, smoke 통과, 브라우저(8775) 미로에서 GLB 10개·텍스처 3장 모두 200, 모양 확인(스크린샷: 해골·묘비·초·관), 장면 삼각형 약 82만(궁전 115만보다 가벼움).

### 2026-11-30 · 궁전 왕좌 계단을 실제로 밟고 오르게 (경사 소품 `ramp`)
- **사용자**: "의자 앞 계단 정도는 실제 계단처럼 캐릭터나 몬스터가 밟고 올라갈 수 있어야" + "미로 3D 많이 남았으니 계단부터 커밋".
- **구조** `shared/map/GameMap.js`: 소품에 `ramp: true` (상자 solid 만) → 앞(소품 +Z, 로컬 lz=+hz) 높이 0 에서 뒤(lz=-hz) `h` 까지 경사. `rampHeight(p,x,z)`(export), `STEP = 0.45` — 발보다 STEP 이내로 높은 곳은 걸어서 오르고, 옆·뒤처럼 갑자기 높은 곳은 막힘(점프하면 올라섬). `groundAt` 이 경사 높이를 주고, `collideCircle` 은 그 자리 경사가 발+STEP 보다 낮으면 통과. 새 `rampGroundAt(x,z,y)` = 경사만 보는 발밑(봇·몬스터 — 점프 안 함). 경사 칸은 몬스터 길찾기에서 막힌 칸이 아님(`_propCells` 제외).
- **누가 쓰나**: 플레이어(FpsController 는 원래 `groundAt` 사용 — 그대로 적용), 봇(`BotPlayers` 이동 뒤 `p.y = rampGroundAt`), 몬스터(방장 `MonsterSystem` — 걷는 몬스터 `mon.y` = 경사 높이 → 원거리 탄 시작 높이도 맞음, 화면 `MonsterRenderer` 도 같은 계산으로 올림 — 스냅샷엔 y 가 없다).
- **궁전**: `maps.js` 왕좌 계단에 `h: 1.1, ramp: true` (북쪽 앞 0 → 왕좌 쪽 1.1m). 브라우저에서 W 로 걸어 올라 왕좌 바로 앞 높이 ~1.0 까지 가고 왕좌에 막힘 확인, 옆에서 빨간 판으로 경사면을 띄워 계단 모델과 거의 맞음 확인. 궁전 술래 승률 52% (보정 안 바꿈).
- **시험** `tests/ramp.test.mjs` 3개(경사 높이, 앞에서 오르고·내려오고·옆에서 막힘, 궁전 계단이 길찾기 길). 미술실 케이크 거점에도 이 기능을 쓸 예정.
- **밸런스 메모 (2026-11-30 사용자)**: 지금 인원별·맵별·AI 보정 숫자는 경험치 레벨업·구급 상자 규칙 전에 맞춘 값. 사용자가 **증강을 전부 바꾼 뒤 한 번에 다시 맞추기로** → 그때 `node tools/sim.mjs` 로.

### 2026-11-30 · 샹들리에 초마다 작은 불꽃 (요청 5개 중 2번)
- **사용자**: "샹들리에같이 불 나는 오브젝트는 통으로 불빛 효과가 아니라 하나하나 작게" · "효과만 주는 것 (진짜 조명 아님)" · "궁전 완료되면 2번도 진행".
- `PalaceBuilder.buildMapProps` 끝 샹들리에 고리: 큰 빛무리(4.2×2.3) 하나를 없애고, 초 6개 윗면마다 작은 불꽃 스프라이트(0.16×0.3, 가산) + 아주 작은 빛무리(0.75). 불꽃은 `onBeforeRender` 에서 초마다 다른 박자로 크기만 살랑(업데이트 루프 없음). 진짜 빛은 그대로(바닥 빛 웅덩이 `PalaceAtmosphere`).
- 초 위치: `prop_chandelier.glb` 정점에서 잰 표 `CHANDELIER_CANDLES`(GLB 원래 좌표, 가장 긴 변 1.0) × `CHANDELIER_SCALE` 3.2(models.js 크기). **샹들리에 모델을 바꾸면 표를 다시 잴 것.**
- 원래 세션 요청대로 이 고리 안만 고침 (그쪽이 PalaceBuilder 다른 줄을 고치는 중).
- 같이: `tests/options.test.mjs` 글씨 규칙에 `xp.byPlayers` 추가 (원래 세션이 알려 준 실패 — 앞 커밋에서 빠뜨림).
- **검증**: `npm test` 48/48, 브라우저(로컬 8776)에서 궁전 샹들리에 아래서 올려다보고 초 6개 위에 불꽃이 하나씩 앉은 것 확인.

### 2026-11-30 · 경험치 레벨업 증강 · 구급 상자 화살표 · 술래 = 악마 고정 · 남의 총구 불꽃 위치
- **사용자 요청(11-30)**: ① 상대 화면에서 같은 플레이어 총 쏘는 이펙트가 총구보다 떨어져 있음 ② 샹들리에 불꽃 하나하나(아직 — 지금 진행 중) ③ 증강을 시간 대신 몬스터 경험치 레벨업으로(HP 바 아래 파란 경험치 칸) ④ 보급 상자 표시를 세모 대신 화면 가장자리 8방향 화살표로 ⑤ 술래는 악마 전용.
- **사용자 확정 세부**: 경험치는 몬스터 크기(최대 HP) 비례, **최대 HP 10% 이상 피해를 넣은 사람끼리 인원수만큼 나눠** 각자 받음. 레벨 3번(레벨마다 증강 1장). 보급 상자는 없애고 **구급 상자만 가끔, 팀 공유(한 명이 먹으면 끝)**. 술래 증강은 지금처럼 시간마다. 밸런스는 증강을 싹 바꿀 거라 지금 안 맞춤. 화살표는 화면 가장자리. 술래는 악마만, 플레이어는 악마 불가, 악마는 단상·결과에만.
- ① `RemotePlayers.muzzleOf(id)`: 내 화면의 그 캐릭터가 든 총(`model.userData.gun`)의 -Z 끝(총 자신의 좌표계 상자) 월드 좌표 → `WorldRenderer` EV.SHOT 이 이 위치에 불꽃 (없으면 예전처럼 보낸 1인칭 총구). 원인: 쏜 사람이 보내는 총구는 1인칭 총 기준이라 3인칭 몸과 어긋남.
- ⑤ `protocol.js` `TAGGER_ANIMAL`·`PLAYER_ANIMALS`. `Lobby`: 동물은 플레이어 4종만 고름, 술래를 고른 사람은 `shownAnimal` = 악마(로비 목록·단상), 술래에서 돌아왔는데 동물이 겹치면 빈 동물로, 로스터 `taggerAnimal` 은 늘 악마(랜덤 술래·AI·혼자 테스트 포함). 로비 화면: 술래면 악마 한 칸 + 안내 `lobby.taggerDevil`.
- ③ 새 `server/systems/XpSystem.js` (Match 시스템 목록에 추가): `damageMonster` 가 `onDamage`(남은 HP 까지만)·`onKill` 을 부름 → 경험치 = 기본 HP(인원·맵 보정 `monHp` 를 뺀 값) × `xp.perHp` × 인원 배율 `xp.byPlayers`, 10% 이상 넣은 사람 수로 나눔 → `xp.levels` [1500, 3500, 6000] 넘을 때마다 레벨업(EV.LEVEL) + 카드(`SupplySystem.offer`, 앞 카드 고르는 중이면 `cardsDue` 로 미뤘다 차례로). 스냅샷 플레이어에 `lv`·`xp`(레벨 안 진행도 0~1) → `Hud` 파란 경험치 칸 + `Lv n`(최대 레벨이면 노랑).
- ③ `SupplySystem` 개편: 플레이어 보급 상자·카드 없음. `supply.medkitTimes` [150, 300, 450] 에 구급 상자(kind 'heal') — 다친(HP < 최대) 사람이 먼저 닿으면 `healHp` 35 회복 후 바로 사라짐. 술래 카드는 `supply.times` 그대로. `healDrops` 삭제. 봇은 HP 가 `ai.bot.*.healAt`(0.7) 아래일 때만 구급 상자로.
- ④ `Hud` `.hud-medkit[data-dir=0~7]`: 상자 방향을 45° 단위로 끊어 화면 가장자리 8곳 중 하나에 초록 화살표 + 거리. 상자가 화면 안에 보이면(시야 + 벽에 안 가림) 숨김 (`PlayerView.crateGuide().onScreen`).
- 글씨(ko·en): `hud.level`·`hud.levelUp`·`supply.medkit`, `supply.drop` 문구 구급 상자로, 옵션 창 '경험치' 탭(`opt.g.xp`·`opt.xp.*`·`opt.supply.medkitTimes`).
- **모의전 측정** (`tools/sim.mjs` 에 레벨 도달 시각 `lv` 출력 추가, 명중 75%·AI 보통·인원당 120판): 레벨 1·2·3 평균 도달 — 1인 99s·347s·551s / 2인 125·301·547 / 3인 143·314·531 / 4인 142·324·511초, 레벨 3 까지 가는 사람은 37~48%. **승률은 아직 안 맞춤**(사용자 지시): 지금 술래 승률 1인 27% · 2인 27% · 3인 44% · 4인 43% (플레이어 유리). 증강을 새로 만든 뒤 다시 맞출 것.
- **검증**: `npm test` 48/48 (시험 추가·교체: 구급 상자 팀 공유, 술래 카드, 경험치 나눠 받기·레벨업 카드, 서버 레벨업 카드 흐름, 로비 악마 전용), 로컬 smoke `{"monsters":1,"errors":[]}`, 브라우저(로컬 8776 worktree)에서 오른쪽 가장자리 화살표 `▶ 19m`·경험치 칸 60%→레벨업 카드·구급 상자 먹고 사라짐 확인, 3인칭 총구 좌표가 총 앞 끝인 것 확인. 멀티(브라우저 2개) 시험은 안 함.

### 2026-11-30 · 궁전 소품 배치 + 바닥·천장 새 텍스처 (궁전만 커밋 — 미로는 다음 커밋)
- **사용자**: "네, 배치해" · "대칭이 필요한 것들은 대칭, 대칭 없어도 되는 건 무작위 배치도 좋음" · "궁전 끝나면 궁전 커밋, 그 후 미로 커밋" · 텍스처 "벽은 지금 것 유지, 천장·바닥 교체".
- **모델 다시 뽑음**: 처음 판(면 2.5~4만, 0.9~1.8MB)이 궁전 전체 삼각형을 크게 늘려서 기존 Tripo 소품(약 1만)에 맞춰 `FACES=15000`(석상)·`10000`(나머지)로 다시 → 0.5~1.1MB, 8개 합 6.9MB.
- **등록** `config/models.js`: `prop(이름, 크기, 'bottom', TRELLIS)` — `TRELLIS = { material: { metalness: 0, roughness: 0.85 } }` (TRELLIS 결과가 금속 1 이라 새까맣다). `prop()` 에 넷째 인자(추가 값) 생김.
- **그리기** `render/PalaceBuilder.js`: `MODEL_OF` 에 kind → 모델 (`statue`·`candelabra`·`treasure`·`stairs`·`armor`·`sigil`·`tiles`·`standard`=궁전 깃발 — 미로 벽걸이 `banner` 와 겹치지 않게 다른 이름), `FALLBACK` 임시 도형, 매달린 소품용 `p.hang`(위끝 VIEW_H + 천장까지 사슬 — 미로 철창용).
- **배치** `shared/map/maps.js buildPalace` (모두 맵 데이터 = 방장·클라이언트 같은 충돌):
  - 대칭: 왕좌 앞 계단(발판 `pad` 대신, 장식 — 한 층 맵이라 못 오름, 충돌 상자) · 왕좌 양옆 촛대 · 왕좌 뒤 깃발 2 · 왕좌의 방 북쪽 입구 양옆 깃발 2 · 네 입구 앞 문지기 석상 4(바깥을 봄, 엄폐물 `tall`).
  - 가운데 마법진: 시작 지점 바로 북쪽 바닥에 묻음(`y -0.42`, 충돌 없음) → 카펫을 마법진 앞뒤 두 조각으로.
  - 흩어 놓기(**고정 씨앗 난수** — `Math.random` 쓰면 방장·플레이어 맵이 달라짐): 바깥벽 갑옷 3(엄폐물)·촛대 4·보물 1(+왕좌 옆 1), 둘레 바닥 깨진 조각 4. 문 앞 ±16°·통/상자 무더기·서로 3.5m 를 피함.
- **밸런스**: 엄폐물이 생겨 궁전 술래 승률 ~51% → ~60% → `ink.byMap.palace.monDmg` 1.1 → **1.0** (다시 평균 50%: 1인 45·2인 57·3인 50·4인 46%, 인원당 400판). AI 쉬움 9~33% / 보통 46~55% / 어려움 74~79% — 순서 유지.
- **시험 고침**: `tests/supply.test.mjs` 가 난수를 늘 0.3 으로 고정해 상자 자리가 315° 바깥벽(새 갑옷 자리) 하나뿐이라 실패 → 고정 씨앗 수열로.
- **텍스처**: `assets/tex/palace_floor.jpg`(금테 흑요석)·`palace_ceiling.jpg`(금빛 고딕 볼트, 25% 어둡게) — Gemini, ✦ 워터마크는 같은 무늬 자리를 복사해 부드럽게 덮음(PowerShell WPF), 옛 `.webp` 2장 지움. **벽은 유지**(금색 장식 띠). 새 벽돌 벽은 `art/textures/palace_wall_bricks_unused.jpg` 로 보관. 비교 사진 `art/textures/palace_compare_before/after.jpg`.
- **검증**: `npm test` 45/45, smoke 통과, 브라우저(8775)에서 궁전 소품 GLB 모두 200 · 모양 확인 · 장면 삼각형 89만 → 115만(+29%), 그리기 횟수 206 → 139.

### 2026-11-30 · 궁전 소품 8개 3D (Gemini 그림 → ComfyUI TRELLIS.2 → GLB)
- **사용자**: "3D로 바꿔 줘 — 하나만 먼저" → "아니다 다 바꿔 줘".
- **그림 준비**: `art/models/<이름>/ref_gemini.webp` 에서 오른쪽 아래 ✦ 워터마크를 배경색으로 덮고(PowerShell WPF), `palace_sigil` 은 아래 바닥 판만 잘라(위 떠 있는 오각별 문양 버림) PNG 로.
- **새 도구 `tools/comfy_trellis.mjs`**: 켜 둔 ComfyUI 의 템플릿 `3d_pixal3d_trellis2_image_to_model` 을 서버에서 받아 이 버전의 `/object_info` 에 맞춰 API 형식으로 바꿔 돌린다 (미리보기 노드 통과, 선택 노드 → TRELLIS.2 쪽으로 바로 잇기, 새 형식 선택칸 `부모.자식`, 화면용 저장 노드 → `SaveGLB`, 안 쓰는 Pixal3D 갈래 제거). 게임용으로 면 70만 → **4만(석상)/2.5만(나머지)**, 텍스처 4096 → **1024**. 사용: `node tools/comfy_trellis.mjs <png...> --install` (끝나면 줄여서 `assets/models/` 에). 처음엔 템플릿의 노드 순서가 이 ComfyUI 버전과 달라 3번 고쳐서 성공.
- **새 도구 `tools/glb_shrink.mjs`** (Python 없는 PC 용, `.py` 와 같은 일): 텍스처 PNG → JPEG 85(Windows WPF), 접선(TANGENT) 빼기, 꼭짓점 번호 4 → 2바이트. 원본 3~5MB → **0.9~1.8MB** (석상 1.8, 보물 1.6, 갑옷 1.4, 계단 1.4, 촛대 1.3, 바닥 조각 1.1, 깃발 1.0, 마법진 0.9 — 8개 합 약 10.6MB, 경기 화면에서 필요할 때 받음).
- **새 도구 `tools/glb_view.html`**: `?m=이름,이름` 으로 `assets/models` GLB 를 격자로 돌려 본다(삼각형 수 표시).
- **시간**: 이 PC(RTX 4060 8GB) 한 장 약 40초~5분 (앞에 다른 작업이 있으면 더 김).
- **주의 (등록할 때)**: TRELLIS 결과 재질은 **금속 1** 로 나와 그대로면 아주 어둡다 → `config/models.js` 에 `material: { metalness: 0, roughness: 0.85 }` 를 같이 줄 것 (glb_view 는 이미 그렇게 보여 줌). 계단(`palace_throne_stairs`)은 걸어 오를 수 없으니 장식(충돌 상자 + 낮은 `h`). 석상·갑옷은 엄폐물이라 넣으면 `node tools/sim.mjs --maps palace` 로 다시 재기.
- **검증**: 브라우저(8775) `tools/glb_view.html` 로 8개 모양·색 확인 (스크린샷 `art/models/palace_props_3d_preview.jpg`), 콘솔 오류 없음. 게임 안 배치는 아직.

### 2026-11-30 · 좋아요 실제 Firebase 시험 + 실패 처리 고침
- **사용자**: "네, 시험해" (규칙 게시 후 실제 서버 시험 허락).
- **확인 방법**: 게임 코드(`FirestoreGallery`) 그대로 Node 에서 실제 `ink-escape` 에 — 시험 그림(선 하나) 좋아요 → 수 읽기 → 같은 사람 다시 → 규칙 위반 시도. 브라우저(로컬 8775)에서도 `counts()` 읽기 성공(CORS 문제 없음).
- **고친 것** (`FirestoreGallery.like`): 실제 서버는 보안 규칙이 조건(precondition)보다 먼저 봐서 ① 이미 누른 사람 ② "새 그림인 줄 알았는데 그 사이 남이 먼저 저장" 을 둘 다 **403** 으로 막았다 (예상은 409). → 실패하면 내 좋아요 문서를 읽어 있으면 `already`, 없으면 새 그림 ↔ 있는 그림을 뒤집어 한 번 더, 그래도 안 되면 진짜 거부. 시험 2개 추가(403 already · 403 뒤 재시도 성공) — `npm test` 45/45.
- **결과 (실제 서버)**: 새 그림 첫 좋아요 → 1 · 다른 사람(옛 수 0 으로 앎) → 뒤집어 2 · 같은 사람 다시 → already(수 그대로) · likes 를 99 로 직접 쓰기 403 · 그림 지우기 403 · 로그인 없이 +1 403.

### 2026-11-30 · 술래 그림 좋아요 (Firebase, Steam 으로 바꿀 수 있게)
- **사용자**: "보스가 그린 그림이 마음에 들면 사람들이 자율로 좋아요" + Firebase 무료 안에서 + Steam 으로 옮길 때 문제없게.
- **구조 (SOLID)**: 저장소는 통신 `Link` 처럼 인터페이스 뒤 — `src/net/gallery/index.js`(DrawingGallery 설명 · `NullGallery` · `createGallery` 공장), Firebase 구현 `FirestoreGallery.js`(SDK 없이 REST/fetch, 익명 로그인 토큰은 localStorage, 1시간마다 새로 받기, 30일 정리돼도 새 익명 계정), `GalleryError.js`. 설정 `src/config/gallery.js`(provider·firebase 값·maxShow 12·maxChars 10만). 그림 id `src/shared/drawingId.js`(SHA-256 앞 32자리 — 같은 그림이면 어디서나 같은 id). 화면 `src/client/ui/LikeStrip.js`(저장소를 모르고 인터페이스만 씀). `GameSession.keepDrawing` 이 이번 판 술래 그림을 중복 없이 12장까지 모음 → `App.likeStrip()` 이 결과 화면 아래(로비 버튼 위)에 넣음. **사람 술래 판만**(AI 술래·혼자 테스트는 안 나옴), 술래 본인은 받은 수만 보고 못 누름.
- **저장 모양·비용**: 좋아요를 처음 받을 때만 그림을 저장(`drawings/{id}` { s, v, likes, at }) — 아무도 안 누른 그림은 저장 안 함. 좋아요 = 한 묶음(commit)에 그림 likes +1 + `drawings/{id}/likes/{uid}`. 결과 화면 읽기 = 그림 수만큼(likes 칸만). 무료 한도(읽기 5만/일·쓰기 2만/일·1GiB)에 비해 아주 작다.
- **보안 규칙** `firestore.rules`(저장소 루트 = 원본): 누구나 읽기, 쓰기는 익명 로그인 + 1인 1회(내 likes 문서가 이번에 처음 생길 때만) + likes 는 정확히 +1 + 그림 크기 10만 자 이하·칸 이름 제한 + id 형식 검사. 지우기·고치기 거부. **사용자가 콘솔 규칙 탭에 게시해야 동작** (Firebase 준비 칸).
- **시험**: `tests/gallery.test.mjs` 5개(가짜 fetch — id, 읽기, 새 그림 묶음, 있는 그림 +1·뒤집어 재시도, 이미 누름·크기·NullGallery). `npm test` 45/45. 브라우저(8775)에서 가짜 저장소로 결과 화면 좋아요 칸 표시·누르기 확인(스크린샷), 콘솔 오류 없음, smoke 통과. **실제 Firebase 로는 아직 안 눌러 봄** (규칙 게시 + 사용자 허락 뒤).
- 화면 글씨 `likes.*` ko·en, 스타일 `style.css` `.like-*` (폰트 토큰만).

### 2026-11-30 · 맵별 밸런스 (궁전·미로 모두 술래 승률 ~50%)
- **사용자**: "맵별로 맞추기" (보정 전 AI 보통 기준 궁전 ~40% · 미로 ~60%).
- **구조**: 새 표 `balance.ink.byMap[맵 id] = { monHp, monDmg }` — 인원수 보정(`byPlayers`)에 곱한다. 계산은 새 파일 `src/shared/inkProfile.js inkProfileFor(b, {solo, playerCount, mapId})` 하나로 모음 → 방장 `Match`(술래 상태)와 술래 화면 미리보기 `TaggerView.inkProfile()` 이 같은 함수를 쓴다. 표에 없는 맵은 배율 1 → **새 맵(미술실 등)은 byMap 에 한 줄**. 옵션 창 글씨 `opt.ink.map.monHp/monDmg` ("{map}: 몬스터 … 배율", ko·en) + `OptionsView.labelOf`·options 시험 규칙 한 줄.
- **값**: 몬스터 피해만 — 궁전 **1.1**, 미로 **0.9** (HP 는 1). 궁전은 넓어서 멀리서 쏘기 쉽고, 미로는 좁아서 몬스터가 잘 닿는다.
- **결과 (명중 75%, 칸마다 300판, 술래 승률 1/2/3/4인)**: 보통 궁전 50·55·51·50 / 미로 51·45·50·50. 쉬움 궁전 20·21·23·26 / 미로 34·17·19·29. 어려움 궁전 82·69·63·85 / 미로 68·61·63·74 — 모든 맵·인원에서 쉬움 < 보통 < 어려움.
- **검증**: `npm test` 40/40 (맵 보정 시험 추가), 로컬 smoke 통과, 브라우저(8775)에서 `inkProfileFor` 값(궁전 4인 피해 1.32, 미로 1인 0.675)·옵션 이름·콘솔 오류 없음 확인. 사람 판은 아직.

### 2026-11-30 · AI 술래 난이도 간격 조정 (쉬움 ~25% · 보통 50% · 어려움 ~75%)
- **사용자**: "Yes, fix AI levels" (앞 기록에서 쉬움이 보통보다 세다고 보고한 것을 고치기).
- **먼저 바로잡은 것**: 그 "순서 뒤집힘"은 모의전 도구 잘못이었다 — `--level easy` 로 돌리면 봇 움직임(반응·피하기·거리 두기)도 쉬움으로 바뀌어 봇이 더 잘 죽었다. `tools/sim.mjs` 를 고쳐 봇 움직임은 `--bot`(기본 normal)으로 고정, 명중률만 `--acc`. 다시 재니 순서는 원래 맞았다: 쉬움 30/14/14/12% · 보통 50% · 어려움 78/79/75/95% (1/2/3/4인, 인원당 200판).
- **고친 값** (`balance.ai.levels`, 간격만): 쉬움 `gapSec` 30~40→**22~30초** (2~4인에서 너무 쉬웠다), 어려움 6~10→**10~14초** (4인 95% 로 너무 셌다 — 인원이 많으면 잉크가 넘쳐 간격이 곧 세기). 1인은 잉크가 부족해 간격 영향이 작다.
- **결과 (명중 75%, 인원당 300판)**: 쉬움 **31 · 17 · 19 · 29%**, 보통 **49 · 49 · 52 · 50%**, 어려움 **78 · 66 · 65 · 75%** — 모든 인원에서 쉬움 < 보통 < 어려움.
- **실제 게임 참고**: 게임에선 방장이 고른 난이도 하나가 AI 술래와 봇 실력을 같이 정한다(11-29 사용자 결정) — 위 숫자는 사람 플레이어(봇 '보통' 움직임) 기준.
- **검증**: `npm test` 39/39, 로컬 smoke 통과, 브라우저(8775)에서 새 간격 값 확인·콘솔 오류 없음.

### 2026-11-30 · 밸런스 모의전 도구 + 1~4인 승률 50:50 맞춤
- **사용자**: "승률 5:5, 명중률 75% 기준으로 시뮬레이션 돌려서 맞춰 봐", "1~4인 모두, 사람이 많으면 플레이어가 유리하니 인원수 보정안도", "술래는 AI 보통을 평범한 사람으로", "숫자는 다 계산해서 최적으로".
- **모의전 도구** `tools/sim.mjs` (새 파일, 게임 코드는 안 바꿈): 실제 방장 코드(`Match`·`AiTagger`·`BotPlayers`)를 화면 없이 Node 작업자 스레드로 병렬 실행. 봇 실력 = 술래와 같은 난이도인데 명중 확률만 `--acc`(잰 명중률 = 맞은 발/쏜 발)에 맞춘다. 판마다 고정 씨앗 → 같은 명령 = 같은 결과. 출력: 술래 승률, 전멸 시각, 첫 사망 시각, 잰 명중률, 처치·소환·보스 수, 일반 몬스터 생존 시간, 받은 피해와 출처(근접/탄/상태). `--set '<balance 일부 JSON>'`·`--attr '<속성 표 JSON>'` 로 값을 잠시 바꿔 본다. 이 PC(12스레드)에서 600판 약 30초.
- **처음 값(명중 75%)**: 술래 승률 1인 100% · 2인 98% · 3인 71% · 4인 15% (사용자 말대로 인원이 많을수록 플레이어 유리). 받은 피해 출처: 근접 15~28% / 원거리 탄 43~51% / 화상·독 29~37% — 독 한 번(4×4초=16)이 탄(6)보다 셌다. 플레이어는 HP 가 저절로 차지 않아서 1인은 몬스터마다 깎이는 피해가 쌓여 진다.
- **바꾼 값** (`balance.js`, `shared/attributes.js`):
  - 모든 인원 공통: `monster.hpPerInk` 30→20 (잉크 20 그림 = HP 400 → 혼자 약 5초), `meleeDps` 8→10 (닿으면 더 아프게), `projDmg` 6→5, 화상 3→2/초, 독 4→2/초 (속성 표). 총(10×초당 10발)은 그대로.
  - **인원수 보정 새 값** `ink.byPlayers[n].monHp`·`monDmg` (모든 몬스터 HP·피해 배율, 피해는 근접·돌진·탄·화상·독 모두): 1인 1.0·0.75 / 2인 1.3·0.8 / 3인 1.7·1.0 / 4인 2.0·1.2. monHp 는 팀 화력에 맞춰 잡는 시간이 비슷하게, monDmg 는 인원마다 이분 탐색으로 50% 에 맞춤. 보스도 monHp 를 받으므로 `bossHp` 는 모두 1.0 으로(예전 1·1.3·1.6·2.0 과 4인 보스 HP 가 같다). 잉크 최대·충전은 그대로.
  - 코드: `entities.createTagger`(monHp·monDmg 저장) → `SpawnSystem`(판정에 넘김) → `StatCalculator.stats`(곱하기, `scaleOnHit` 화상·독) · 술래 화면 미리보기 `TaggerView.inkProfile()` 도 같은 값(미리보기 HP = 실제). 옵션 창 글씨 `opt.ink.monHp/monDmg`(+solo) ko·en.
- **결과 (명중 75%, AI 보통, 인원당 300판)**: 술래 승률 **1인 49% · 2인 49% · 3인 52% · 4인 50%**. 술래가 이길 때 전멸 시각 평균 5.5~7.3분, 받은 피해 출처 근접 20~27 / 탄 50~53 / 상태 22~27.
- **민감도(참고, 인원당 120판)**: 명중 50% → 술래 94~99% (초보는 많이 어렵다), 명중 90% → 술래 15~21%. (여기서 잰 AI 쉬움·어려움 숫자는 봇 움직임도 같이 바뀐 잘못된 측정이었다 — 바로 위 기록에서 바로잡음.) **맵 차이**: 궁전은 술래 승률 약 40%, 미로는 약 60% — 이후 "맵별 밸런스" 기록에서 보정함.
- **한계**: 봇은 사람만큼 피하거나 숨지 않는다(탄 피하기는 좌우 이동뿐). 실제 사람 판으로 확인 필요.
- **검증**: `npm test` 39/39 (인원수 보정 시험 1개 추가), 로컬 smoke `{"monsters":1,"errors":[]}`, 브라우저(로컬 8775)에서 보라 덩어리 그림 HP 288/374/490/576 · 근접 7.5/8/10/12 확인.

### 2026-11-30 · 남은 성능 작업 (그림자 줄이기 · 경기 중 로비 무대 없애기 · 작은 버그 2개)
- **사용자**: 다음 할 일 0-1 "남은 성능 작업" 고름.
- **그림자** (`player/SceneBuilder.js applyShadows`): 가장 긴 변이 `config/graphics.js SHADOW_MIN_SIZE`(0.6m)보다 작은 맵 조각은 그림자를 안 던짐(`pieceSize` — 인스턴스면 가장 큰 인스턴스 하나, 자식 안 셈). 재질에 `userData.noCast` 가 있어도 안 던짐 → `DungeonKit` 외곽선 재질(검은 뒷면 껍데기, 벽·기둥·소품보다 3.5% 큼)에 표시 — 벽 그림자를 한 번 더 그리던 것. 결과: 궁전 그림자 메시 50→25개(인스턴스 249→177, 그림자 삼각형 22.1만→21.8만 — 삼각형은 벽·큰 GLB 몫이라 거의 그대로, 줄어든 건 그림자 패스 그리기 횟수), 미로 47개 남고 26개 끔. 꺼진 건 외곽선 껍데기 + 탈출문 X사슬 고리(0.44m) 24개뿐 — 눈에 띄는 차이 없음. 새 소품도 크기로 자동 적용.
- **경기 중 로비 무대** (`ui/screens.js LobbyView`): `dispose()`(경기·결과 화면으로 갈 때)가 멈추기만 하던 3D 무대를 아예 버림(WebGL 컨텍스트·텍스처·그림자 지도·후처리 타깃을 비움). `ensureStage()` 로 `render()`·`resume()` 때 다시 만든다. 로비 DOM·상태·언어 구독은 그대로.
- **작은 버그**: `tagger/TaggerCam.resize` 가 자동 해상도 배율(`gfx.scale`)도 비교(`_sc`) — 예전엔 배율이 내려가도 술래 화면 해상도가 그대로였다. `render/ModelLibrary._load` 실패 시 `waiters` 지움(바꿔 끼울 함수·화면을 붙잡지 않게). `CharacterStage.dispose` 공용 자원 문제는 11-29 에 이미 고쳐져 있었다(확인만).
- **안 한 것**: ⑤ 정적 맵 `matrixAutoUpdate` — 궁전 장면 물체가 417개뿐이고 4초 동안 움직인 건 6개라 얻는 게 프레임당 0.1ms 미만, 대신 탈출문 열림 연출이 깨질 위험이 있어 하지 않음. ④ MSAA 이중은 총 모양이 바뀌는 문제라 사용자 결정 대기(다음 할 일 0-1).
- **검증**: (푸시 뒤 사용자가 Node 를 설치해서) `npm test` 38/38, smoke 로컬·배포 사이트 둘 다 `{"monsters":1,"errors":[]}`. 배포 사이트에서 혼자 테스트 경기 진입·로비 무대 없음·4xx 없음. 로컬 미리보기(PowerShell 정적 서버)에서: 혼자 테스트 궁전 — 경기 중 `lobby.stage === null`·옛 무대 컨텍스트 `isContextLost()=true`, 화면 전과 같음 → `match.finish` 로 결과 화면 → 로비로 돌아가기: 무대 새로 만들어짐(캐릭터 1, 그리기 돌아감) → 미로 경기 → Tab 술래 화면 정상, `gfx.frame` 으로 배율 0.8 강제 시 술래 픽셀비 1→0.8(플레이어와 같음) → 없는 GLB 불러오기 실패 후 waiters 비워짐·콜백 안 불림. 콘솔 오류 없음.

### 2026-11-29 · 1인칭 앞발을 총 쪽으로 (엄지가 닿게)
- 사용자: "손을 총에 살짝 오른쪽으로, 엄지 닿을 정도로". 동물마다 손 모양이 달라 좌우 자리를 따로 잼: `AnimalModels.FRONT2_DX` 시바 −0.030 · 토끼 −0.039 · 곰 −0.047 · 고양이 −0.047 (총 안으로 들어간 앞발 점 1~2개 = 엄지가 표면에 닿음). 곰·고양이는 예전 −0.045 에서 이미 3·6점 파고들어 오히려 조금 뺌.
- 검증: 4종 화면, `npm test` 38/38.

### 2026-11-29 · 빛·몬스터 체력바가 물체에 박혀 잘리지 않게 (벽 뒤면 숨김)
- 원인: 탈출문 자물쇠 뒤 빨간 빛(스프라이트)이 문 안쪽에 있어 앞의 문살이 갈랐고, 몬스터 체력바·속성 아이콘은 몬스터 종이 윗부분·근처 벽에 박혔다.
- 사용자 결정: 박혀 잘리는 것만 고치고, 벽 뒤로 숨으면 지금처럼 안 보이게(벽 너머로 몬스터 위치가 드러나지 않게).
- 어디: 새 `client/render/OnTop.js` — `drawOnTop(obj)`(깊이 검사 끔 + 그리기 순서 30), `seenFrom(map, camera, x, z)`(카메라가 벽보다 높으면 참, 아니면 맵 시야 검사). `MonsterRenderer`: 체력바·아이콘에 적용, 매 프레임 `seen` 이면만 보임. `EscapeGate`: 자물쇠 빛에 적용, `viewFrom()` 이 문짝 앞 1.2m 가 보이는지로 숨김 — `WorldRenderer.update` 가 문마다 부름.
- 검증: 탈출문 앞 화면(빛 고리가 문살 위에 온전히), 다친 몬스터 체력바 표시, `npm test` 38/38.
- 다른 빛(창문 빛줄기·샹들리에·탈출 통로 빛)은 일부러 그대로 — 벽·문 너머에서 새어 나오는 빛이라 가려지는 게 맞다. 더 생기면 `drawOnTop` + `seenFrom` 으로.

### 2026-11-29 · 새 1인칭 앞발 4종 (사용자 Tripo: 주먹+팔뚝)
- **파일**: 다운로드 tripo_convert_21d3f28b=고양이, 70e37a21=시바, 8fcbdc5f=곰, 1baa6e22=토끼 → `assets/models/paw_<동물>.glb` (면 9천~2만, 텍스처 1K, 원본 좌표 X -0.5~0.5·바닥 y 0, 팔뚝 -X·주먹 +X). 사용자 참고 그림(엄지를 세운 주먹, 팔은 화면 왼쪽 아래에서 비스듬히)대로 **만든 방향 그대로 쓴다**.
- **어디**: `config/models.js` 앞발 `size: PAW_SIZE 0.38, rotateY 0`. `render/AnimalModels.js`: `PAW2`(주먹 구멍 grip, scale 0.6), `FRONT2`(총 방향에 더하는 기울기 rot [-0.25,0.25,0.2], 자리 dx -0.045·dy 0.045·dz -0.1 — 앞몸통 아래면·중심 기준), `placeRigid()` = 모델 방향을 총 방향에 붙이고 주먹 구멍을 목표 점에. 새 앞발이면 코드 팔뚝(buildArm)을 붙이지 않음(`hand.v2`), 모델이 늦게 오면 `onBuilt` 로 다시 앉힘. 뒷손(숨김)·임시 앞발은 예전 PAW_RIG 그대로.
- **검증**: 레이 홀짝 검사로 "총 안에 들어간 앞발 점"(1,270개 표본) 시바 0·곰 2·토끼 0·고양이 4, 잘린 팔 끝(원본 X 하위 10%) 화면 NDC y 최대 −1.17·−1.13·−1.08·−1.15(화면 아래 밖). 4종 화면 확인. `npm test` 38/38.
- 다음에 다시 맞출 때: 브라우저 콘솔에서 `globalThis.__paw2 = {...}` 를 쓰려면 `tune2` 를 `() => globalThis.__paw2 || {}` 로 잠시 바꾸고 `weapon.view.userData.poseHands()`.

### 2026-11-29 · 봇 플레이어 (방장이 0~3명 · 사람처럼 다 · AI 난이도 하나로)
- **어디**
  - `server/ai/BotPlayers.js` (경기 시스템, 길찾기 다음·몬스터 앞): 봇마다 할 일 — 문이 열렸으면 탈출 → 쓰러진 팀원 부활(대기 시간 지남·주변 안전) → 보급 상자 → 싸우기(조준 반응 시간 뒤 연사·탄창·재장전, 거리별 명중 굴림, 뭉치거나 보스면 지우개 수류탄, 가까우면 물러서기, 아니면 좌우로 움직여 탄 피하기) → 사람 팀원 따라다니기. 움직임은 서버 계산(몸 폭 직선 또는 목표 칸 길찾기 표, 달리기 기력), 행동은 사람과 같은 `COMMANDS`(SHOT·HIT·GRENADE·REVIVE).
  - 실력 `config/balance.js ai.bot.{easy,normal,hard}` (명중·반응·사거리·좌우 회피·거리 두기·수류탄 기준·안전 거리·따라가기 거리). AI 술래는 잉크가 70% 이상 남으면 간격 절반(`ai.inkRich`) — 인원이 많아 잉크가 넘칠 때 놀지 않게.
  - `server/Lobby.js`: `settings.bots`(0~3) → `resolveRoster` 가 사람 플레이어 뒤에 `BOT n`(남는 동물, `bot: true`)을 채움(사람+봇 최대 4), `botLevel = aiLevel`. 사람 술래 + 봇만도 가능. `entities.createPlayer` 에 `bot`.
  - 화면: 로비 `ai-box` 에 봇 0~3(방장) + AI 난이도(AI 술래나 봇이 있을 때). 클라이언트는 봇을 원격 플레이어처럼 그대로 그림(팀 카드·3D 몸·총소리·궤적). 번역 ko·en.
- **검증**: 새 시험 `tests/bots.test.mjs` 4개(로비 배정, 움직이고 쏴서 잡기, 궁전·미로 탈출, 팀원 부활) → `npm test` 38/38. 브라우저: 사람1+봇3+AI 술래, 봇이 문어 몬스터를 쏨.
- **모의(봇 4명 대 AI 술래, 10분)**: 궁전 쉬움 = 플레이어 승(탈출), 보통 142초·어려움 73초 전멸 / 미로 쉬움 272초·보통 242초·어려움 126초 전멸. 일반 몬스터 체력이 그림 면적에 따라 1,500 까지 가서 오래 버티고 봇 HP 가 조금씩 깎인다. 사람과 섞어 해 보고 조정할 것.

### 2026-11-29 · 술래 관전 카메라를 배틀그라운드 관전처럼
- 사용자 결정: 오른쪽 버튼 끌기로 회전(왼쪽 클릭 = 소환 자리 그대로), 돌린 방향 유지(새로 관전하면 등 뒤에서 시작), 어깨 너머 3.5m + 휠로 1.8~9m.
- 어디: `tagger/TaggerCam.js` — `FOLLOW` 값(거리·머리 높이 1.45·오른쪽 어깨 0.6·내려다보는 각 0.22 등), `orbit {yaw,pitch,dist}`, `followSpot()` 이 벽 레이캐스트로 카메라를 당김(벽 0.35m 앞), 따라가기 부드럽게(지연 작게), 시야각 55→65, 가까울 땐 머리 위 화살표 숨김. 안내 문구 `tagger.followTitle` ko·en.
- 검증: 혼자 테스트 → 술래 화면 → 플레이어 카드: 시바 등 뒤 어깨 너머 시점, 오른쪽 끌기로 yaw·pitch 바뀜, 휠로 거리. `npm test` 34/34.

### 2026-11-29 · AI 술래 (술래 자리가 비면 AI · 쉬움/보통/어려움 · 미리 만든 그림 10장 + 내 그림 저장)
- **사용자 결정**: AI 술래 먼저(봇 플레이어는 나중), 그림은 미리 만든 그림 + 사람 그림 저장, 난이도 3단계(방장), 술래 자리가 비면 AI.
- **어디**
  - `server/ai/AiTagger.js` (경기 시스템 하나, `Match` 가 `roster.ai` 일 때 소환 시스템 앞에 끼움): 사람처럼 `SpawnSystem.request` 로 요청만 → 잉크·보스 대기·소환 금지 반경·판정은 사람과 똑같이. 노릴 사람(아무나 / smart 면 HP 가장 낮은 사람의 앞길 ±72°), 자리(near 거리, 모든 플레이어에서 금지 반경+0.5), 그림(저장 그림 40% / 미리 만든 그림, 보스는 큰 그림 4종), 속성 무작위. 보스는 쓸 수 있게 될 때마다 한 번 굴려 정하고, `saveForBoss`(보통·어려움)면 그동안 잉크를 모은다. 보급 카드는 고르지 않음(시간 지나면 무작위).
  - 난이도 수치 `config/balance.js ai.levels` (옵션 창에서는 뺌 — `balanceStore.EDITABLE`). 목록 `shared/protocol.js AI_LEVELS`.
  - 그림 `shared/ai/presetDrawings.js` 10장(덩어리·박쥐·가시공·문어·뿔악마·유령·거미·용·눈알·덩치) — 판정: 비행 2·돌진 2·원거리 5.
  - `server/Lobby.js`: `aiTagger()`(술래를 누른 사람이 없고, 혼자이거나 '랜덤'이 없을 때) → `resolveRoster` 가 `taggerId 'ai'`, `ai: { level }`. 혼자서도 방 만들고 시작 가능. `settings.aiLevel`. `view().aiTagger`.
  - `server/GameServer.js` `savedDrawings()` 주입 → `main.js` 가 `client/state/DrawingStore.js`(localStorage, 최근 30장) 를 넘긴다. `TaggerView` 가 소환 성공한 그림을 저장.
  - 화면: 로비 역할 아래 `ai-box`(안내 + 난이도 버튼, 방장만 누름), 혼자+AI 면 시작 버튼 바로 활성. `GameSession.nameOf('ai')` = "AI 술래 (어려움)". 번역 ko·en.
- **검증**: 새 시험 `tests/ai.test.mjs`(그림 10장 판정, 로비 AI 조건, 소환·금지 반경, 저장 그림 사용) → `npm test` 34/34. 10분 모의(1인/3인): 쉬움 17/17, 보통 22/36~48, 어려움 18(보스5)/35(보스6) — 실제 해 보고 `ai.levels` 조정. 브라우저: 혼자 방 만들기 → AI 안내·난이도, 시작 → AI 가 몬스터 소환, 오류 없음.
- **남은 것**: 봇 플레이어. 원격 참가자가 그린 그림은 그 사람 PC 에 저장(방장 AI 는 방장 PC 그림만 씀).

### 2026-11-29 · 미로에서 궁전 물건 빼기 (맵끼리 물건 겹치지 않게)
- 사용자 선택: 고딕 기둥·벽 장식 패널·천장 무늬. `config/themes.js` 미로: `tex.ceiling` 없음, `models.pillar` 없음(→ 돌벽 텍스처 돌기둥, SceneBuilder 기본), `arch: null`.
- 코드 돌 천장(`DungeonKit.ceilingMaterial` 대체 경로)이 빛을 못 받아 새까만 빈 공간처럼 보여 스스로 살짝 밝힘(emissive 0.3).
- 검증: 미로 1인칭(돌기둥·돌 타일 천장, 건축 모듈 0개), 대기실 미로 배경, `npm test` 29/29.

### 2026-11-29 · 보스가 소품에 막히면 돌아오게 + 미로 천장 아치 들보 뺌
- **보스 길** (사용자 사진: 보스가 통 앞에서 직선으로만 오다 막힘): 몬스터는 "보이면 곧장" 갔는데, 보이는지를 가는 선 하나(벽만)로 봐서 큰 몸·통·상자를 몰랐다.
  - `shared/map/GameMap.js clearPath(ax,az,bx,bz,r)`: 가운데·양 옆 세 줄 벽 검사 + 길 위 소품을 몸 폭만큼 넓혀 검사.
  - `server/systems/MonsterSystem.js`: 몸 폭으로 곧장 갈 수 있을 때만 직선, 아니면 길찾기 표(벽·소품 칸을 피함)를 따라 돌아온다. 가려는 거리의 25% 도 못 가는 게 0.5초 넘으면 2.5초 동안 길 따라가기(`STUCK`). 같은 칸·길 없음이면 곧장.
  - 새 시험 `tests/monster_nav.test.mjs`: 통을 사이에 둔 보스(반지름 1.6)가 12초 안에 닿음 — 예전 코드로 돌리면 실패하는 것 확인.
- **미로 천장**: 사용자 "어울리지 않음" → `config/themes.js` 미로 `arch` 에서 서까래(`ceil_rafter_module`) 뺌. 궁전에만.
- 검증: `npm test` 29/29.

### 2026-11-29 · 천장 들보·벽 패널 겹침 없앰 + 대기실 캐릭터 바꿀 때 옛(공 모양) 모델 안 보이게
- **겹침** (`render/ArchKit.js`): 궁전 천장 서까래 고리(반지름 17m)가 안쪽 벽 덩어리(천장까지)를 관통 — 12개 중 8개. → 각도를 144칸으로 훑어 들보 폭(±4.8m) 전체가 바닥 칸 위인 자리만, 서로 2π/14 이상 떨어지게 최대 12개 (지금 7개). 벽 몰딩 패널은 탈출문 3곳에 정확히 겹쳐 있었다 → 문 중심 3.5m(`DOOR_CLEAR`) 안은 비움(24→21). 미로 방 서까래도 같은 검사(`spanClear`, 벽·기둥·문 칸 피함). 바닥 소품(상자·통·잉크병)끼리는 겹침 없음(재 봄).
- **대기실 캐릭터** (`ui/CharacterStage.js putBody`): 동물 GLB 를 고를 때 받게(lazy) 바꾼 뒤, 받는 동안 공 모양 임시 모델이 잠깐 보였다 → 모델이 올 때까지 지금 몸을 그대로 두고 오면 바꿈(그사이 또 바꾸면 마지막 것만, 못 받으면 임시 모델).
- **검증**: 궁전 서까래 7·패널 21, 미로 서까래 5, 천장 화면 확인, 고양이 첫 선택 시 임시 모델 0회, `npm test` 27/27.
- 사용자 질문 답(기록): 크롬만 렉 → `chrome://gpu` WebGL 하드웨어 가속·크롬 그래픽 가속 설정·윈도우 그래픽 설정 고성능 GPU·에너지 절약 모드·F3 fps 비교를 안내함(결과 대기).

### 2026-11-29 · 몬스터 오라 입자 네모 → 둥근 입자
- 사용자 요청. `player/MonsterRenderer.js`: 오라 `PointsMaterial` 에 텍스처가 없어 네모 점이었다 → `auraDot()`(흰 동그라미, 가장자리 흐림, 몬스터끼리 같이 씀)을 `map` 으로, 점마다 밝기(`vertexColors`)로 발밑에서 생겨 머리 위에서 사라지게(sin). 크기 일반 0.14→0.22, 보스 0.3→0.45 (흐린 가장자리만큼).
- 검증: 혼자 테스트로 몬스터 소환해 화면 확인(둥근 흐린 점), `npm test` 27/27.

### 2026-11-29 · 1인칭 팔뚝 외곽선 없앰
- 사용자 요청. `render/AnimalModels.js buildArm` 의 `addInk(g, 1.14)` 제거 → 팔뚝(코드 원통·소매·띠)에 검은 잉크 외곽선 없음. 앞발 GLB 는 원래 외곽선 없음(임시 코드 앞발 `buildPawView` 의 외곽선은 그대로 — GLB 못 받을 때만 보임).
- 검증: 뷰모델 안 잉크 메시 0개, 시바·곰·고양이 화면 확인, `npm test` 27/27.

### 2026-11-29 · 1인칭 총 재질 (PBR 살림 + 맵 테마 조명·반사)
- **원인**: `AnimalModels.toViewModelMaterial` 이 총 GLB 의 Standard 재질(색·노멀·거칠기·금속 맵)을 Lambert 로 바꿔 굴곡·반사가 사라져 평평한 장난감처럼 보였다. 뷰모델 조명은 맵과 무관한 고정 흰빛.
- **어디**
  - `render/AnimalModels.js` `toViewModelGunMaterial`: 총은 원래 재질을 복제해 쓰고 metalness·roughness 를 1(맵이 정함)로, 색 ×1.35 (`GUN_VM`). 임시(코드) 총은 예전 Lambert.
  - 새 `player/ViewmodelLook.js` `applyViewmodelLook(weapon, renderer, theme)`: 뷰모델 층 조명을 테마의 반구광·키(흰색 쪽 55% 섞음)·림 색으로, 테마 색으로 만든 작은 환경(밤하늘~돌바닥 그라데이션 + 따뜻한 샹들리에 판 + 보라 창빛 판)을 PMREM 환경맵으로 → 금속 모서리·굴곡이 읽힘. 세기는 파일 위 `LOOK`. `PlayerView` 가 무기를 만든 뒤 부르고, `Weapon.dispose` 가 환경맵을 지운다.
  - 앞발(손)은 그대로 Lambert — 사용자가 새 모델을 준다.
- **검증**: 궁전 1인칭에서 총 재질 Standard·노멀맵·환경맵 적용 확인, 모서리 하이라이트·보라 림이 보임. `npm test` 27/27. 미로 맵도 확인: 테마 반구광(0x8fa2d8)·키 빛을 따라 차가운 푸른 하이라이트, 4xx 없음.

### 2026-11-29 · 궁전 바닥 줄눈 어둡게
- **무엇을·왜**: 사용자 "오브젝트가 이상해 보이는 게 외곽선 때문?" → 맵·캐릭터엔 외곽선이 없고(잉크 선 꺼짐), 바닥 타일의 금색 줄눈이 궁전 조명(반구광 6.4·노출 1.55)에서 거의 흰색으로 떠 격자 외곽선처럼 보이는 게 큰 원인. 사용자가 "바닥 줄눈부터" 고름.
- **어디**: `assets/tex/palace_floor.webp` 의 따뜻한 밝은 픽셀(금색 줄눈·하이라이트, 4.9%)만 밝기 0.35배·채도 0.6배 → 어두운 청동. 대리석 보라 결·빨간 마름모는 그대로. 도구 `tools/tex_darken_grout.py` (사용자가 바닥 텍스처를 새로 주면 같은 명령으로 다시 처리 가능).
- **검증**: 텍스처 전후 비교, 궁전 1인칭에서 흰 격자선 사라짐, `npm test` 27/27.
- (이후 총 재질·팔뚝 외곽선도 처리함 — 위 기록)

### 2026-11-29 · 대기실 캐릭터 총 들기 + 가끔 제자리 걷기·달리기
- **무엇을**: 사용자 "대기실에서도 캐릭터가 총 들고, 걷고 달리는 모션도 가끔 랜덤으로".
- **어디** (`ui/CharacterStage.js`): 대기실에서 동물은 `createCharacterModel(kind, { gun: true })` (악마는 연필이라 총 없음). 딴짓 목록 `PLAYER_ACTS = ['walk','run']`, `LOBBY_MOVE`(절반 확률로 그냥 서 있음, 걷기 3.2m/s 2.8초·달리기 6.5m/s 2초) → 매 프레임 `findRig()` 로 찾은 `CharacterRig.update(dt, 속도)` 가 걷기·달리기 클립을 제자리에서 재생. 총은 경기처럼 앞(=카메라)을 겨누면 막대처럼 보여 대기실에선 `LOW_READY (-0.9, 0.7, 0)` 으로 총구를 아래로 든다 (`AnimalModels.createAnimalModel` 이 `holder.userData.gun` 을 남김).
- **검증**: 시바 대기·걷기·달리기 화면 확인, `npm test` 27/27.

### 2026-11-29 · 창문 빛 전체·바닥 번짐 / 대기실 캐릭터 무광·악마 정지 / 성능 3가지
- **창문 빛** (`render/PalaceAtmosphere.js`): 예전엔 창 윗변 한 점에서 판 2장(십자)이 뻗어 "면처럼"·"창 윗쪽에서만" 보였다 → 창 유리 직사각형(`WIN yB 2.7~yT 7.0, 반폭 1.05`)을 빛 방향(`SLOPE 0.85`, 1m 내려올 때 0.85m 안쪽)으로 바닥까지 밀어낸 **빛기둥**: 가로 판 4·세로 판 4를 옅게 겹침. 판을 옆에서 볼수록 투명(`aPlaneN` + `onBeforeCompile` 로 |법선·시선| 흐림). 바닥엔 창을 비춘 자리(`windowPatchTexture`: 가장자리 넓게 흐림 + 옅은 창살) + 둘레 옅은 빛 웅덩이. 빛 웅덩이 메시는 창 빛까지 모은 뒤 만든다(순서 이동).
- **대기실** (`ui/CharacterStage.js`): 캐릭터 재질을 매 프레임 새로 붙은 것만 Lambert 로(`makeMatte`, 색 × `LOBBY_CHAR_GAIN 0.6` — 흰 털이 블룸 기준 0.85 를 넘어 빛나던 것). 술래·악마 낙서 끔(`f.tagger = false`, 낙서 코드는 남김).
- **성능**: `FrameRenderer` 그림자 지도 `autoUpdate=false` + 초당 `SHADOW_HZ 20`(config/graphics.js, 로비는 `MENU_FPS`)만 다시 그림. `PlayerView`·`TaggerCam`·`CharacterStage` dispose 에 `forceContextLoss()`(판이 끝나면 GPU 메모리 바로 비움), `CharacterStage.dispose` 는 라이브러리와 같이 쓰는 지오메트리·재질을 더는 dispose 하지 않음(다른 화면이 다시 올리며 끊기던 것). `Hud.update` 는 값이 바뀔 때만 DOM 에 씀(`setText`·`setWidth`·`setHidden`·`setClass`·`setHtml`).
- **검증**: `npm test` 27/27. 브라우저: 창 빛 화면 확인, 대기실 악마 8초 동안 동작 없음·재질 Lambert, 시바 흰 배 번짐 없음, HUD 탄약·타이머 갱신, 판 정리 후 `isContextLost()=true`, 다시 대기실·경기 정상.

### 2026-11-29 · 1인칭 총을 정면으로 + 오른쪽에 붙임 (사용자 참고 그림 3번째)
- **무엇을**: 앞 작업의 대각선 구도가 "너무 대각으로 보임, 정면을 안 봄" → 참고 그림처럼 총이 화면 오른쪽에서 앞을 보게, 오른쪽에 더 붙게.
- **어디**: `Weapon.js` `VIEW_POS (0.47,-0.27,-0.3)` · `VIEW_SCALE 2.2` · `AIM_DIST 20`(시선과 거의 나란히) · `VIEW_ROLL 0.12` → 총구가 화면 NDC (0.23,-0.36). `AnimalModels.js` 앞손 `FRONT_FINGERS (0.6,0,-0.8)` · `FRONT_ARM_DOWN (-0.25,-0.75,0.6)` → 손이 총 바로 아래, 팔은 아래로.
- **검증**: 시바·곰·토끼·고양이 4종 화면 확인.
- 참고: 로컬 `python -m http.server` 는 브라우저가 옛 모듈을 캐시해 둘 수 있다 — 고친 게 안 보이면 `fetch(url,{cache:'reload'})` 후 새로고침.

### 2026-11-29 · 자동 해상도 오작동 수정 + 그림 메모리 줄이기 (사용자: 게임이 대기실보다 흐릿함, 켜자마자 CPU·램 높음, 144Hz 모니터)
- **원인 (화질)**: `App.loop` 의 60fps 제한이 rAF 를 건너뛰는 방식이라 144Hz 화면에서는 3칸마다(20.8ms = 48fps) 그렸다 → `gfx.frame` 이 '느리다'(20.0ms 초과)로 보고 해상도를 0.5배까지 낮추고, 올리는 조건(17.67ms 미만)을 영영 못 채웠다. 75Hz 도 같음. 거기에 scale 이 전역이라 다음 판·로비까지 이어졌다.
- **어디**
  - `src/client/App.js loop`: 다음 기준 시각을 간격만큼 **누적**(`_last += iv`, 2칸 넘게 밀리면 새로 시작) → 60·75·144·165·240Hz 모두 약 60fps, '느림' 판정 없음(노드로 계산 확인). 프레임 시간(dt)은 실제 앞 프레임(`_prevT`) 기준. 판 시작 때 `gfx.resetScale()`.
  - `src/client/render/GraphicsSettings.js`: 최저 배율 0.5 → **0.8**, `resetScale()`(배율 1 + 시작 3초는 재지 않음 `graceMs`).
  - `src/config/graphics.js`: 보통(mid) `maxWidth` 1600 → 2560 (1800px 화면도 제 해상도).
  - **텍스처**: 앞발 4종 `paw_*.glb` 2K×3 → 1K (파일 3.5MB → 1.1MB, 풀린 크기 67MB → 17MB). 기둥 `arch_pillar_ornate.glb` 는 가까이 보이는 색(basecolor)만 2K 유지, normal·rm 은 1K (67MB → 34MB). 도구 `tools/glb_shrink.py --keep basecolor` 옵션 추가.
  - **캐릭터 지연 받기**: `config/models.js` 곰·토끼·고양이·악마에 `lazy: true` (시바만 시작할 때). `AnimalModels.createAnimalModel` 이 없는 동물을 만들 때 `library.load(kind)` → 누가 고르면 그때 받는다.
- **검증**: `npm test` 27/27. 로컬 브라우저: 시작 때 GLB 는 총·시바·로비 소품만, 곰을 고르면 `bear.glb` 를 받아 대기실에 곰이 섬, 게임에서 `paw_bear.glb`(1K) 정상, 4xx 없음. (콘솔의 "An unknown error occurred when fetching the script" 는 작업 전부터 있던 것 — 내장 브라우저에서 서비스 워커 등록 실패로 보임, 게임 동작 영향 없음)
- **안 한 것**: 위 "다음 할 일 0-1" 성능 목록 (사용자가 이번엔 위 두 가지만 고름).

### 2026-11-29 · 1인칭 총 가까이 + 앞손만 / 대기실 단상 = 왕좌 앞 발판
- **무엇을**: 사용자 참고 그림(2번째) — 총이 개머리판까지 다 보이고 뒷손이 보이던 것을, 총을 가까이 크게 + 앞손만 보이게. 대기실 캐릭터 단상을 궁전 왕좌 앞 발판으로.
- **어디**
  - `src/client/player/Weapon.js`: `VIEW_POS (0.28,-0.24,-0.26)`, `VIEW_SCALE 2.0`, `AIM_DIST 1.1`, `VIEW_ROLL 0.35`. 값은 인스턴스 `weapon.vm` 에 복사해 쓴다 — 콘솔에서 `__app.views.player.weapon.vm` 을 바꾸고 `._aimed = null` 이면 바로 다시 겨눔(구도 맞출 때).
  - `src/client/render/AnimalModels.js`: `SHOW_REAR_HAND=false`·`SHOW_FRONT_HAND=true`, 앞손 `FRONT_FINGERS (0.9,0,0.45)`(손가락 오른쪽·살짝 뒤 → 팔이 왼쪽 아래에서), `FRONT_ARM_DOWN (-0.7,-0.65,0.2)`.
  - `src/client/ui/CharacterStage.js`: 단상 = `placeModel('prop_pad', { fit: 지름 PAD_W 1.9, 높이 PAD_TOP })` (맵 발판 3m·0.69m 비율 → 0.44m, 못 받으면 예전 원기둥). 캐릭터 발·빛 테두리·낙서·이름표 높이를 `PAD_TOP` 기준으로. 윗면 노란 빛은 0.16 → 0.05 (발판 무늬가 바래서).
- **검증**: 시바·곰·토끼·고양이 4종 1인칭(총구 불꽃이 화면 가운데), 대기실 시바·곰 단상. `npm test` 27/27.

### 2026-11-29 · 1인칭 총 각도·손잡이 쥔 손 (사용자 참고 그림 구도)
- **무엇을**: 사용자가 참고 그림(오른쪽 아래에서 화면 가운데를 겨누는 큰 총 + 손잡이를 쥔 손 하나)과 지금 화면(총이 작고 낮음, 왼팔 원통이 화면 가운데를 가림, 쥔 손은 화면 밖)을 비교해 줌.
- **원인**: 손잡이·오른손이 화면 아래 밖(뷰 y -0.30 → 투영 y -1.27), 총신이 15m 앞 가운데를 겨눠 거의 정면으로 보여 짧아 보임, 왼손 팔뚝이 화면 가운데를 가로지름, 곰·토끼·고양이는 손목 실측 자리가 손 위쪽이라 팔뚝이 손잡이 위에서 개머리판 뒤로 뻗음.
- **어디**
  - `src/client/player/Weapon.js`: `VIEW_POS [0.31,-0.13,-0.47]`(올려서 손잡이·손이 화면 오른쪽 아래에), `view.scale 1.4`(총이 크게), `AIM_DIST 1.4`(총신이 1.4m 앞 가운데를 겨눔 → 오른쪽 아래→가운데 대각선), 새 `VIEW_ROLL 0.16`(살짝 캔트 — 쥔 손이 총몸 아래 가려지지 않게, 킥백 비틀림에 더해짐).
  - `src/client/render/AnimalModels.js`: `SHOW_FRONT_HAND = false`(앞몸통 받치는 왼손 숨김 — 참고 그림처럼 쥔 손 하나, true 면 다시 보임), `REAR_TARGET_X 0.060→0.022`(손을 손잡이 쪽으로 — 쥐는 모양이 보이게), `REAR_ARM_DOWN (0.62,-0.68,0.38)`(팔뚝이 화면 오른쪽 아래로), 오른팔은 손목 실측점 대신 **손바닥 홈(`rig.grip`)에서 시작**하고 손목 축을 섞지 않음(`placeArm(..., axisMix 0)`) → 4종 모두 같은 방향.
- **검증**: 뷰모델만 띄우는 실험 페이지(게임 `Weapon`·`createViewModel` 그대로, 디버그 측면 카메라)로 반복 조정, 4종(시바·곰·토끼·고양이) 같은 구도 확인 `art/style/viewmodel/2026-11-29_four_animals.jpg`, 실제 게임 전/후 `art/style/viewmodel/2026-11-29_before_after.jpg`. `npm test` 통과, smoke `errors: []`·`monsters: 1`.
- **참고 그림**: `art/style/reference/fps_viewmodel_ref.jpg` (사용자가 원하는 그래픽·총·총 잡는 손).
- **남은 것 (참고 그림과의 차이)**: ① 손이 손잡이를 단단히 감싸 쥔 느낌 — 지금 앞발 GLB 가 둥근 주먹이라 약함 → Tripo 로 **손가락이 말린 그립 전용 손**(4종)을 받으면 가장 크게 좋아짐 ② 총 표면 디자인(낙서·장식·문양) — 총 모델/텍스처 교체 필요 ③ 참고 그림의 그래픽(어두운 던전 + 손그림 몬스터)은 `docs/art_direction_dark_palace.md` 방향과 함께.

### 2026-11-29 · 1인칭 앞발을 IMG_1240 구도로 다시 앉힘 + 건축 경량화(삼각형 -44%) + 기둥 2K + 미로 창문 + 원거리 선명도 (main)
- **앞발 재작성 (`src/client/render/AnimalModels.js`)**
  - 손 프레임을 종마다 실측해 표로 둔다: `PAW_RIG[kind] = { fingers, palm, grip, wrist, armDir }` (게임 프레임 m: 가장 긴 변 0.16 · rotY π · 손목 y=0).
    - 시바는 발가락이 위(+Y), 곰·토끼·고양이는 옆(-X) — **종마다 손 방향이 다르다**. 손가락×손바닥 = 막대(그립) 축.
  - `placeHand()`: 손 로컬 (손가락, 손바닥) 두 축을 총 쪽 목표(REAR/FRONT_PALM · REAR/FRONT_FINGERS)에 겹치는 회전을 만들고, 손바닥 홈(`grip`)이 목표 점에 오게 앉힌다 → 손가락·손바닥·손목이 따로 놀지 않는다.
    - 오른손(손잡이): `REAR_GRIP_Y -0.074`(방아쇠울 바로 아래), `REAR_TARGET_X 0.060`, 손바닥은 총 쪽(-X), 손가락은 그립 앞쪽.
    - 왼손(앞몸통): `FRONT_TARGET (0.012, -0.030, hg.z-0.025)`, 손바닥 위(+Y), 손가락 오른쪽(+X). 4종 관통 0(시바 3.9% → `frontLift`로 조정 중).
  - **팔뚝**: 손과 분리된 `hand.arm` 그룹을 손목 실측점에 붙이고, +Y 로 만든 원통을 화면 방향으로 돌려 뻗는다. 방향 = 손목축 0.15 + 아래방향 0.85 (왼팔 `(-0.16,-0.96,0.22)`, 오른팔 `(0.22,-0.95,0.22)`) → 손목에서 시작해 화면 아래로 빠진다(옆으로 뻗지 않음). 굵기 0.028~0.038(손목 지름 5.6~7.6cm), 잉크 외곽선 포함.
  - **총 구도 (`Weapon.js`)**: `VIEW_POS [0.36,-0.30,-0.42]`, `view.scale 1.15` — IMG_1240 처럼 오른쪽 아래에서 조준점 쪽으로, 총몸이 크게.
- **건축 경량화 (`assets/models/arch_*.glb`, `ceil_rafter_module.glb`)** — `tools` 없이 `python3 tmp_ink/decimate_glb.py <in> <out> <목표삼각형> [--tex-from <2K.glb>]` (fast-simplification, 정점 위치를 노드 변환까지 구워 감면)
  - `arch_pillar_ornate` 9,635면 유지(원본 메시 그대로, **2K 텍스처**로 교체 — UV 이음새 보존), `arch_wall_molding` 9,596→4,200, `arch_wall_arch_rib` 9,531→4,200, `ceil_rafter_module` 8,469→3,900.
  - ⚠ **감면본은 UV 이음새가 깨질 수 있다** (`nearest_map` 이음새 건너뛰기). 기둥은 원본 메시로 되돌렸고, 나머지 3종은 원거리 장식이라 유지.
  - 씬 삼각형(인스턴스 합): 궁전 561,924 → 313,620 (**-44%**), 미로 508,157 → 317,995 (**-37%**).
- **미로 네모 장식 (`ArchKit.js buildGridArch`)**: `roomWallPlaces` 결과에 `y: 2.7` 을 주고 `fit {x:2.4, y:1.5}` → 바닥이 아니라 벽 위쪽(2.7~4.2m) 창문 자리.
- **원거리 선명도**
  - `GraphicsSettings.pixelRatio`: `min(devicePixelRatio, 1.5) × cap` (cap = 저사양만 maxWidth 제한, 그 외 0.9~1). 예전엔 2560 화면에서 0.62배로 그려 늘렸다.
  - `Images.js` 텍스처 anisotropy 8, `ModelLibrary` GLB 텍스처 anisotropy 8 + `LinearMipmapLinearFilter`.
  - `themes.js` 안개: 궁전 near 11→26 / far 64→110, 미로 15→30 / 76→130.
- **검증**: 궁전·미로 혼자 테스트 1인칭(시바·곰·토끼·고양이 4종 + 좌/우 클로즈업), 미로 기둥 근접 — `pageerror 0`, 4xx 0. 스크린샷 `downloads/ink_escape_paw_preview/`.
  - 기둥 근접(`maze_spot0.png`)에서 2K 텍스처가 깨끗한 것 확인. 앞발-그립/앞몸통 접촉은 레이 홀짝 판정으로 오른손 4종 모두 관통 0.


### 2026-11-29 · 1인칭 앞발 관통 제거 + 그립 각도 정밀 보정 / 벽 횃불 제거 + 샹들리에 은은한 온기 (main 배포)
- **무엇을 (사용자 지시 2건)**:
  1. 1인칭 앞발 두 가지 결함 — ① 왼발(앞몸통 받치는 손)이 총 핸드가드/총열을 **관통** ② 오른발(손잡이 쥐는 손)이 권총 그립 각도와 **다르게 비껴** 붙음.
  2. "샹들리에·횃불 주황 조명이 너무 강함 → 은은하게 노랑 섞어서", 이어서 "사실 횃불은 없어도 된다 (밝기는 그걸로 조절하는 게 아니니까)" → **궁전·미로의 벽 횃불 제거**, 샹들리에만 은은한 웜톤 유지.
- **총 실측 (다시 재지 말 것 — `gun.glb` 정규화 프레임 = 가장 긴 변 0.62m, 총구 -Z)**:
  - 손잡이(grip) 중심 `(0, -0.104, +0.113)`, 손잡이 축은 아래로 가면서 뒤로 **5°** 젖혀짐(거의 수직).
  - 앞몸통(핸드가드) 아래면 `y -0.013`, 옆면 `x ±0.037`, 앞뒤 중심 `z -0.18` (구간 z -0.235~-0.10). 탄창은 z -0.13~-0.08 에서 y -0.14 까지 매달려 있다.
  - 측정 도구: `.work/inkprobe/vm.html` (+ `m*.py`) — 실제 `Weapon` 을 띄워 모델 좌표·슬라이스·레이 관통 판정을 재고, 디버그 카메라로 다각도 렌더. 다시 필요하면 그대로 쓰면 된다(`sh /workspace/.work/srvall.sh .work/inkprobe/m8.py 태그`).
- **어디 (앞발)**:
  - `src/client/render/ModelLibrary.js` — 총 모델에서 `gripTilt`(손잡이 축 기울기)와 `handguard`(앞몸통 아래면·옆면·앞뒤 중심)를 **자동 실측**해 `userData` 에 붙인다(`findGripTilt`·`findHandguard`, 표본 함수 `samplePoints`). 총 모델이 바뀌어도 값이 따라온다.
  - `src/client/render/AnimalModels.js` `createViewModel` — 손 구조를 **root(자리) + fist(손, 총 축에 맞춘 회전) + arm(팔뚝, 회전 없음)** 으로 분리하고 `poseHands()` 가 총의 행렬로 두 손을 앉힌다.
    - 오른발: 손가락 굳은 구멍(앞발 모델 로컬 +X)을 **손잡이 축**에 맞추고 `REAR_ROLL 90°` 로 손등이 카메라를 보게. 오프셋 `REAR_OFFSET = [0.045, -0.06, 0.03]`(모델 단위).
    - 왼발: 구멍을 총 길이에서 45° 비스듬히, 손 중심을 앞몸통 **아래·왼쪽 바깥**으로 `FRONT_OFFSET = [-0.05, -0.06, 0]` 만큼 띄운다(미러 유지).
  - `src/client/player/Weapon.js` `aimGun` — 총을 조준점으로 돌린 뒤 `view.userData.poseHands()` 로 손을 다시 앉힌다(예전처럼 손 위치만 회전시키던 배열 `userData.paws` 는 없앴다).
  - **값을 바꿀 때**: 오프셋은 총 길이 0.62 = 1 인 모델 단위(앞발 0.16m ≈ 0.21). 손을 총에서 더 띄우려면 x(오른발은 +, 왼발은 −)·y(아래)를 키운다.
- **검증 (앞발)**: 레이 홀짝 판정 3방향으로 "앞발 정점이 총 부피 속" 비율을 측정 — **왼발 4종 모두 0**, 오른발은 시바 2 / 곰 17 / 토끼 0 / 고양이 1 (표본 835개, 최대 깊이 1.4cm — 손가락이 손잡이 표면을 스치는 정도로 가려져 보이지 않는다). 1인칭·좌·우·위 4각도 렌더로 총몸을 뚫고 나오는 곳이 없는 것을 눈으로 확인. 4종 같은 오프셋·같은 크기로 확인.
- **어디 (조명)**:
  - `src/config/themes.js` — `palace`·`maze` 에 `torches: false`, 횃불·가짜 빛 색을 `0xffc27a`(노랑 섞인 온기)로. 미로는 횃불이 빠져 기본 환경광을 올렸다(반구광 3.8→4.8, 키 2.0→2.2).
  - `src/client/player/SceneBuilder.js` — `theme.torches === false` 면 **벽 횃불 메시·불꽃·빛무리를 아예 만들지 않는다**(맵 데이터 `map.torches` 는 그대로 — 소품 배치·미니맵·맵 계약이 쓴다).
  - `src/client/render/PalaceAtmosphere.js` — 횃불이 없으면 그 **바닥·벽 빛 웅덩이도 만들지 않는다**(광원 없는 빛이 떠 보이지 않게). 샹들리에 웅덩이는 5.2m·0.26 으로 은은하게.
  - `src/client/render/PalaceBuilder.js` — 샹들리에 빛무리를 **노랑~연주황 전용 그라데이션**으로 바꾸고(기본 `glowTexture` 는 바깥이 붉은 주황이라 불덩이처럼 보였다) 크기 4.2×2.3·불투명도 0.3.
  - `src/client/render/DungeonKit.js` `buildTorch` — 남아 있는 곳(던전 테마·로비)의 빛무리도 `0xffc27a`·0.36 으로 낮춤.
- **검증 (조명)**: 궁전·미로 각각 혼자 테스트로 1인칭 3~4시점 캡처 — 횃불 불꽃/빛무리 0, 샹들리에가 노란 촛불빛, 미로는 횃불 없이도 벽·기둥·바닥이 읽힌다. `pageerror 0`, 4xx/404 0. 스크린샷: `downloads/ink_escape_paw_fix/`.
- **남은 것**: 앞발 손가락이 그립을 감싸는 느낌은 모델 자체가 "C자 주먹"이라 완벽하지 않다(손등/손바닥 방향을 돌려 가리는 정도). 더 좋게 하려면 Tripo 에서 **손가락이 말린 그립 전용 손**을 뽑는 것이 가장 크다.

### 2026-11-29 · Tripo 8종 GLB 적용 (1인칭 앞발 4 + 건축 모듈 4) + 고딕 천장 (main 배포)
- **무엇을 (사용자 지시)**: 사용자가 Tripo Pro 로 변환한 `downloads/ink_escape_gfx_upgrade_glb/*.glb` 8종을 게임에 직접 적용하고 main 에 푸시.
- **에셋 (`assets/models/`, `assets/tex/`)**:
  - `paw_shiba/bear/rabbit/cat.glb` — 2D 그림을 부풀린 옛 앞발 메시를 **Tripo 3D 손(손목~손가락, 9.0~9.8k 삼각형)** 으로 교체. 원본 그대로(2K 텍스처 3장).
  - `arch_pillar_ornate.glb` — 원본은 **약 35° 대각선**으로 들어온다(README_prompts.md: "임포트 후 세로로 세우면 됩니다"). 임포트 전에 `POSITION/NORMAL` 을 주성분 축→+Y 회전으로 **수직으로 굽고**(스크립트: `tmp_ink/straighten.py`, 결과 bbox 0.241×1.188×0.241) 저장했다. 다시 만들려면 같은 스크립트를 원본에 돌리면 된다.
  - `arch_wall_molding.glb`(벽 몰딩 패널) · `arch_wall_arch_rib.glb`(벽-천장 아치 리브) · `ceil_rafter_module.glb`(천장 아치 서까래). 2K 텍스처는 웹 로딩을 위해 **1024 로 줄였다**(`tools/glb_shrink.py --max 1024`, 4종 20MB → 5.3MB). 원본 2K 는 `downloads/ink_escape_gfx_upgrade_glb/` 에 그대로 있다.
  - `assets/tex/palace_ceiling.webp` — 사용자가 만든 고딕 볼트 심리스(1024)를 webp 로. `config/assets.js` 의 `tex.palace_ceiling`.
- **어디 (코드)**:
  - `src/config/models.js`: paw 4종 `size 0.16·rotateY π·anchor 'bottom'`(손목이 원점) / 건축 4종 `prop()` 로 등록(lazy).
  - `src/client/render/ArchKit.js` (새 파일): 모델 하나를 **InstancedMesh** 로 깔다 — 정규화된 모델에서 지오메트리·재질을 한 번만 꺼내 공유(텍스처 재업로드 없음), 종류별 드로우콜 1회. `fit`(목표 m)·`layer`(천장 레이어)·`glow`(빛이 안 닿는 천장 부품의 자체 발광)·`cast` 옵션. 자리 계산은 `ringPlaces`(궁전 둥근 벽 24) · `roomWallPlaces`(미로 방 벽면, 뒤가 진짜 벽인 곳만·문 6m/횃불 2.6m 회피) · `rafterGroups`(방을 가로지르는 천장 아치, 폭별로 묶음).
  - `src/client/player/SceneBuilder.js`: 기둥을 `placeModel` 12번(드로우콜 12) → `instancedModel` 1회로. GLB 가 도착하면 돌 상자 기둥을 `visible=false`. 천장은 `ceilingMaterial()`. 맵별 `buildRoundArch`/`buildGridArch` 호출.
  - `src/client/render/PalaceBuilder.js` · `DungeonKit.js`: `ceilingMaterial(theme, kit, w, h, tile)` — 테마에 심리스 볼트가 있으면 그것(자체 발광 0.26 으로 아래를 보는 면에서도 무늬가 읽히게), 없으면 예전 돌 천장.
  - `src/config/themes.js`: palace·maze 둘 다 `models.pillar = 'arch_pillar_ornate'`, `arch = { panel, rib, rafter }`(미로는 rib 없음), `tex.ceiling`.
  - `src/client/render/AnimalModels.js`: `putPaw`/`buildGlbPaw` 를 **코드 팔뚝 + GLB 손** 합성으로 바꿨다 — 손 모델은 손목이 원점이라 팔뚝(`buildArm`, 굵기 1.5배)이 그 아래에서 화면 밖으로 이어진다. 손 가운데(쥐는 자리)를 홀더 원점에 맞추고(`-h*0.5`), 왼손(앞못 손)은 X 미러 + `side: DoubleSide`. 재질은 뷰모델 조명(Lambert, gain 0.7).
- **배치 결과**:
  - 궁전: 기둥 12(교체) · 둥근 벽 몰딩 패널 24(벽면 0~2.3m — 창은 2.3m 위에서 시작해 겹치지 않음) · 벽-천장 리브 12(밑동이 벽, 끝이 천장) · 천장 서까래 고리 12(r=17).
  - 미로: 기둥 17(상자 기둥 교체) · 방벽 몰딩 패널 20 · 천장 서까래 18(방 폭별).
  - 천장 부품(리브·서까래)은 전부 `CEILING_LAYER(1)` → **술래 3D 탑뷰에서는 안 보인다**(시야 안 가림). 충돌은 격자 판정 그대로라 새 장식은 통행에 영향 없음(패널 두께 0.14m, 벽면에 붙음).
- **검증 (로컬 헤드리스 크로미움 + swiftshader, 1280×800)**: 궁전·미로 각각 혼자 테스트 시작 → 1인칭 3시점(앞·천장·중앙) + 술래 탑뷰 캡처해 눈으로 확인. **`pageerror 0`, 4xx/404 0**. F3 실측(궁전 1인칭, 50% 해상도): **드로우콜 84 · 삼각형 880k** (2026-11-28 같은 화면 70 · 470k → 장식분 +큰 폭. 그린 양 문제 시 `ArchKit` 의 패널/서까래 개수만 줄이면 된다). 씬 전체(안 보이는 것 포함, 궁전 1.22M / 미로 1.46M).
  - 배포 후 라이브(GitHub Pages, `d4f4e37`)에서 다시 확인: 궁전·미로 각각 로비→혼자 테스트→1인칭(앞·천장)과 술래 3D 탑뷰. 새 GLB·텍스처 전부 **HTTP 200**, 실패한 리소스 0. 스크린샷: `downloads/ink_escape_gfx_applied/` (00 로비, 01 궁전 1인칭, 02 궁전 천장, 03 궁전 탑뷰, 04 미로 1인칭, 05 미로 탑뷰, 06 앞발 클로즈업).
- **못 한 것**: 이 환경에 `node` 가 없어 `npm test`·`tools/smoke.cjs` 는 못 돌렸다. 브라우저 로드·플레이 화면으로 대신 확인.

### 2026-11-29 · 어둠의 미로 성채 맵 + 로비 맵 고르기 (사용자 사진 IMG_1324)
- **무엇을**: 맵 2종을 로비에서 고를 수 있게 하고, 새 미로형 맵 `maze`(한국어 '어둠의 미로 성채' / 영어 'Dark Labyrinth Keep')를 추가.
  - 맵: 57×57칸(114×114m). 가운데 교차 홀(22×22m, 동서남북 4갈래 팔) + 방 10개(A 감옥·B 북 현관·C 성채 홀·D 창고·E 막다른 방·F 동쪽 방·G 막다른 방·H·I·J) + 복도 19개(주회랑 4칸=8m, 연결로 3칸=6m) + 우회로 고리 2개 + 막다른 방 2개.
  - 탈출문 3곳(북 y0-1 x28-30 / 서 x0-1 y32-34 / 동 x55-56 y35-37). 문은 3칸(6m) 폭, 안쪽 진입로는 4~5칸으로 넓혀 보스가 지나가게.
  - 기둥 23개(큰 방·홀 모서리, 출입구에서 2칸 이상), 소품 23개(통·상자·잉크병, 충돌 O, 작은 막다른 방엔 없음), 횃불 60개(벽면 9m 간격, 문 7m 이내 제외).
- **왜**: 사용자 요청 — IMG_1324 같은 복잡한 방·복도·교차로·막다른 방 구조의 새 맵을 추가하고, 로비에서 기존 원통 홀(궁전)과 새 맵 둘 다 고를 수 있게. 복도는 보스 통과 필수, 탈출문 3곳, 지하 성채·감옥 컨셉.
- **어디**:
  - `src/shared/map/maps.js`: `buildMaze()` 추가, `MAPS.maze` 등록, `PLAYABLE_MAP_IDS = ['palace','maze']` 내보냄 (로비 버튼 순서).
  - `src/server/Lobby.js`: `setSettings` 가 `mapId` 도 받는다 (`PLAYABLE_MAP_IDS` 만 허용, 방장만 — 기존 `err.hostOnlySettings` 그대로). 기본 `palace`.
  - `src/client/ui/screens.js`: 로비 사이드에 '맵 (방장이 고름)' 줄 + `대마왕의 궁전`/`어둠의 미로 성채` 버튼. 남의 방에서는 비활성. 고르면 `MSG.SETTINGS { mapId }` → 서버 로비 → `MATCH_START.mapId` → 클라이언트 `createMap(mapId)`(기존 배선 그대로).
  - `src/config/themes.js`: `THEMES.maze`(던전 돌벽·분필 낙서·횃불 + 궁전 문 GLB + 차갑고 어두운 빛) / `MAP_THEME.maze`.
  - `src/client/tagger/TaggerCam.js`: 격자(미로) 맵은 탑뷰 각도를 43°→54°로 더 위에서 내려다보게 (`GRID_TOP_PITCH`). 둥근 궁전 맵은 기존 그대로.
  - `src/shared/i18n/strings.js`: `map.maze`·`lobby.map` (한/영). `style.css`: `.role-btns.map-btns` 2칸 그리드.
- **보스 vs 복도 폭 (검증 근거)**: 보스·초대형 충돌 반지름은 `src/shared/judge/StatCalculator.js` 의 `radius: clamp(width*0.3, 0.3, 1.6)` → 최대 1.6m(지름 3.2m). 주회랑 8m(여유 4.8m), 연결로 6m(여유 2.8m), 탈출문 6m(여유 2.8m). 실제 코드(`createMap('maze')` + `GameMap.collideCircle`)로 칸 중심에 설 수 있는지 훑는 BFS 를 돌려 확인: **플레이어(0.45m)·보스(1.6m) 모두 갈 수 있는 칸이 전부 스폰과 연결(끊긴 곳 0)**, 방 11곳 모두 보스가 들어감, 문 앞 도달 가능.
- **보스 이동 시뮬레이션**: 실제 `FlowField`(몬스터 길찾기) + `GameMap.collideCircle` 로 반지름 1.6m 원을 스폰에서 A·C·D·F·H·I·J·막다른 방 E·G·세 문 앞까지 걸어가게 해 봄 — **전부 도착(13~18초), 3초 이상 끼인 곳 0**.
- **검증(로컬, 헤드리스 크로미움)**: 로비 맵 버튼 2개(궁전 on → 미로 클릭 시 미로 on, 로비 3D 배경도 던전 톤으로 바뀜) · 혼자 테스트 시작 후 `session.map.id === 'maze'`, 문 3·횃불 60·소품 23 · 1인칭(홀·복도·성채 홀·북문·서문·막다른 방) · 술래 3D 탑뷰 + 2D 미니맵 · `pageerror 0`, `4xx/404 0`. 궁전 맵도 그대로 뜨는 것 확인(회귀 없음). 스크린샷: `downloads/ink_escape_maze_map/`.
- **참고**: `node` 가 없는 환경이라 `npm test` 는 못 돌렸다(맵 검증은 브라우저에서 실제 모듈을 불러 BFS 로 대신함). 미니맵·탑뷰는 맵 데이터에서 자동 생성이라 별도 코드 없이 동작.

### 2026-11-28 · 로비 이름표 한 줄 + 술래 악마 얼굴 아이콘 3D 통일 (사용자 사진 지적 → main 배포)
- **무엇을 (사용자 지시)**: 로비 사진 2장(`IMG_1260`, `IMG_1261`) — ① 머리 위 노란 이름표가 `👑 이름` / `🎲 역할` 두 줄로 쌓여 오른쪽이 비어 보인다 → **한 줄**로 ② 캐릭터 카드 5종 중 `Devil Bat-Cat` 만 2D 플랫 아이콘이라 혼자 그림체가 다르다 → 앞 4종과 같은 3D 초상화로.
- **이름표 한 줄 (`src/client/ui/CharacterStage.js` `makePlateTexture`)**: 내용은 `👑 이름 · 🎲 역할` + (READY/WIN 배지). 글자 폭을 재서 **상자 폭을 내용에 맞추고**(옛 고정 512px 캔버스 → 동적 폭), 캔버스를 2배(`PLATE_DS`)로 그려 또렷하게. 스프라이트는 높이 0.27m 고정 + 폭은 캔버스 비율, 5인 로비 간격(2.05m)에서 겹치지 않게 **최대 폭 1.78m**(넘으면 비율 유지로 축소). `f.plateY` 는 이제 **아랫변**이라 머리 위 여백이 두 줄일 때와 같다.
  - **함정 2개 (다시 겪지 말 것)**: ⓐ 이모지(👑·🎲)는 `measureText` 폭과 실제 그려지는 폭이 달라 글자가 잘렸다 → 이모지는 **정해진 자리(슬롯)에 가운데로** 그리고 상자 폭은 이모지가 없는 글자 폭으로만 계산한다. ⓑ Jua 는 한글 음절별 조각(unicode-range)으로 나뉘어 있어 조각이 오기 전에 잰 폭은 실제보다 좁다 → `requestPlateFonts()` 가 `document.fonts.load('48px Jua', 이름·역할 글자)` 로 조각을 미리 불러온 뒤 `refreshPlates()` 로 다시 그린다. **`FontFaceSet.load` 첫 인자에 fallback 목록(`"Jua", "Malgun Gothic", sans-serif`)을 붙이면 Jua 조각이 안 불러와진다** — `48px Jua` 처럼 글꼴 이름만 준다.
  - 캐릭터 카드 이름표(`style.css` `.animal > span`): 두 줄 자리를 늘 비워 둬서 영문 `Devil Bat-Cat` 만 두 줄이 되어도 카드마다 글자 높이가 같다.
- **술래 악마 얼굴 (`assets/ui/faces/devil.webp`, `src/config/assets.js` 의 `face.devil`)**: 앞 4종과 **같은 방식**(이미지 AI 초상화 → 체커보드 배경 제거 → 192px 투명 webp)으로 맞췄다. 원본 `assets/source/devil_face.png`, 다시 만드는 법 `python3 tools/face_devil.py`(Pillow·numpy·scipy; 테두리에서 이어진 밝은 회색만 지우고 가장자리 색은 안쪽 색으로 바꿔 회색 테두리 제거). `drawAnimalFace` 가 `img('face.devil')` 을 먼저 쓰므로 로비 카드·참가자 줄·술래 HUD·결과 화면에 자동 적용되고, 이미지가 없을 때만 예전 코드 그림(`drawDevilFace`)으로 떨어진다.
  - 참고: `assets/models/devil.glb` 를 직접 렌더해 얼굴 초상화를 만들 수도 있었지만(시험해 봄) 손에 든 연필이 얼굴 옆을 가로질러 카드 아이콘에 어울리지 않았다.
- **검증**: Playwright(헤드리스, 1280×800·2배)로 한글·영문 로비, 캐릭터 5인 배치(긴 이름 + READY 배지), 술래 악마 선택 후 Tab 술래 화면까지 캡처해 눈으로 확인 — `pageerror 0`, `4xx/404 0`. 이름표 화면 크기: 1인 341×55px(이름 글자 32px), 5인 68~121×18px(이전 두 줄 이름표와 같은 글자 크기, 겹침 없음).
- **남은 것**: 5인 로비에서 이름표 글자가 10px 수준이라 아주 작다(옛 두 줄 이름표도 같았다). 더 키우려면 무대 카메라를 당기거나 이름표 최대 폭을 늘려야 한다.

### 2026-11-28 · 선 없는 다크 궁전 렌더 1·2단계 + 사용자 지적 2곳 보완 (시험 적용 → main 배포)
- **무엇을 (사용자 지시)**: "선 없이 자연스러운 다크한 마왕의 방"(`docs/art_direction_dark_palace.md`) 1·2단계를 게임 전체에 넣고, 시험 적용분에서 사용자가 고른 2곳만 다듬었다 — ① 낮은 시점(홀·탈출문)에서 바닥에 보라색 넓은 띠가 납작하게 깔리지 않게 ② 술래 3D 탑뷰의 맵·캐릭터 가독성. 곁들여 영문 헤더의 'Off' 중복 라벨 정리.
- **그림체 두 갈래 (`src/client/render/FrameRenderer.js`, 새 파일)**: 부르는 쪽(1인칭·술래·로비)은 `begin → (overlay) → present` 만 지킨다. `ink` = 예전 잉크 선+셀 명암(`InkRenderer`), `post` = 선 없는 기본 렌더(`PostRenderer`, 새 파일: HDR 반투명 텍스처 → 절반 해상도 블룸 2회 → ACES 톤매핑 + 색보정(그림자 차갑게/밝은 곳 따뜻하게) + 비네팅), `plain` = 후처리 없이 그리기(그래픽 '끄기'). 그림체는 `GraphicsSettings` 의 `inkStyle`(localStorage `inkEscape.ink`)로 품질과 분리.
- **조명 (`SceneBuilder.js`, `themes.js`)**: 진짜 조명 3개까지만 — 반구광(차가운 밤 0x8794d6) + 키(창으로 드는 달빛, **PCFSoft 실시간 그림자** 2048) + 보라 림(실루엣 분리). 횃불·샹들리에·문·창은 진짜 빛 대신 가짜 빛. 그림자는 `applyShadows()` 가 불투명 메시에만(반투명·가산·`noCast` 제외).
- **공기 (`src/client/render/PalaceAtmosphere.js`, 새 파일)**: 가짜 빛 3덩어리만 늘린다 — 따뜻한 빛 웅덩이(바닥·벽, 가산 원형 판 36장을 한 메시로) · 스테인드글라스 빛줄기 · 붉은 불티 120개(Points) · 바닥 안개. 창 아래 빛 웅덩이는 빛줄기가 끝나는 자리.
- **보완 ① 빛줄기**: 판 하나를 비스듬히 눕혀 두면 낮은 시점에서 판의 끝·모서리가 그대로 보였다 → 빛줄기 축을 따라 **90° 엇갈린 두 판(십자)** 으로 세우고, **가로는 가장자리로·세로는 바닥에 닿기 전에 알파가 0으로 사라지는 캔버스 텍스처**(`shaftTexture()`)를 입혔다. 빛줄기는 바닥 0.45m 위에서 끝나 바닥과 교차하지 않는다. 창 아래 빛 웅덩이도 알파 0.1→0.075, 반지름 2.8→2.6.
  - **진단 (중요)**: 화면에서 "바닥의 넓은 보라 띠"로 보이던 것의 **대부분은 빛줄기가 아니라 바닥의 반사광**이었다. 궁전 바닥이 `MeshStandardMaterial(roughness 0.38, metalness 0.15)` 인 윤난 흑요석이라, 보라 림 라이트의 거울 같은 하이라이트가 바닥에 넓은 띠로 깔렸다(그룹·빛줄기·빛 웅덩이를 꺼도 그대로, 림 라이트를 끄면 사라짐 → 픽셀 값으로 확인). → `PalaceBuilder.js` 바닥 **roughness 0.38→0.7, metalness 0.15→0.02**, `themes.js` 림 1.1→0.6 으로 없앴다. 이제 바닥은 넓게 번지지 않고 은은한 광택만 난다.
- **보완 ② 밝기·탑뷰 가독성**: `themes.js` 반구광 5.8→6.4, `PostRenderer` 기본 노출 1.45→1.55, 술래 화면은 `FrameRenderer` 에 `post: { exposure: 1.62, vignette: 0.1 }` 를 줘서 맵 가장자리까지 읽히게(탑뷰는 맵 전체를 보는 화면). 탑뷰 평균 밝기 40.4 → 46.8(같은 화면 캡처 크롭 기준, 약 +16%).
- **보완 ③ 영문 헤더**: `Graphics: Off | Mid | High` 옆에 `Ink lines: Off | On` 이라 'Off' 가 두 번 보였다 → 영문 라벨 `Ink:` + `style.css` `.gfx-ink-label`(왼쪽 세로줄·여백)로 품질 묶음과 분리. 한국어는 '잉크 선 / 켬 / 끔' 그대로.
- **검증 (헤드리스 크로뮴 + swiftshader, 1280×720)**: `.work/gfx_test/shot.py` 로 네 시점(로비·왕좌·홀/탈출문·술래 탑뷰) 촬영 — `pageerror` 0, HTTP 4xx/404 0. F3: 1인칭 70 draw calls·47만 삼각형, 탑뷰 181 draw calls·80만 삼각형(자동 해상도 50%, 소프트웨어 GPU 라 FPS 는 의미 없음). 영문 헤더 캡처에서 `Graphics Off Mid High | Ink: Off On` 확인. 스테인드글라스 창 앞·비스듬 시점에서 빛줄기가 띠가 아닌 옅은 빛기둥으로 보이는 것 확인.
- **못 한 것**: 이 환경에 **node 가 없어 `npm test`·`tools/smoke.cjs` 를 돌리지 못했다.** 대신 브라우저 로드 시 `pageerror` 0·4xx 0 으로 확인했고, 다음에 node 가 있는 곳에서 `npm test`(27)와 smoke 를 한 번 돌릴 것.

### 2026-11-27 · 최적화: 조명 9→2개, 잉크 한 번에 그리기, 자동 해상도, 성능 표시(F3)
- **측정(헤드리스, 1인칭 그래픽 보통)**: 전 — 조명 9개, 잉크 켬 한 프레임 그리기 124번·삼각형 48만(장면을 두 번 그림). 후 — **조명 2개, 74번·25만**. GPU 부담의 주원인은 그리기 횟수가 아니라 '픽셀 수 × 픽셀당 계산(조명 수·잉크 두 번)' 이었음.
- **1) 조명 (사용자: "조명은 빛나는 느낌만, 게임 자체를 밝게")**: 진짜 점광원 전부 제거 — 횃불 빛 풀·문 빛·탈출구 빛·샹들리에 빛(`SceneBuilder`·`PalaceBuilder`), 로비 횃불 빛·림 빛(`CharacterStage`, 결과 화면 스포트라이트는 그 화면에서만 켬), 술래 화면 보조 빛·주변광(`TaggerCam`). 남은 것: 반구광 + 셀 명암용 위쪽 빛 1개 (`themes.js` `hemi`·새 `key`, 궁전 반구광 5.2 따뜻한 색). 불꽃·빛무리 그림은 그대로라 빛나 보임. `graphics.js torchLights` 삭제.
- **2) 잉크 한 번에 (`InkRenderer`)**: 면 방향을 따로 그리던 두 번째 장면 그리기를 없애고, 색 그리기의 깊이 텍스처에서 윤곽(깊이 차이)과 주름(깊이로 되살린 면 방향, 상하좌우 2곳 이상)을 찾음. 반투명·빛 효과는 그리는 동안 깊이를 안 쓰게 해서 선이 안 생김.
- **3) 자동 해상도 (`GraphicsSettings.frame`)**: 경기 화면 프레임 시간(평균)이 목표의 1.2배를 넘으면 해상도 0.85배씩 낮춤(최저 50%), 4초 연속 여유면 1.08배씩 올림(최대 100%). 바뀌면 각 화면이 resize. `App` 루프가 매 프레임 알려 줌.
- **성능 표시 F3** (`ui/PerfOverlay.js`, 브라우저에 기억): FPS·프레임 ms, 그리는 해상도와 자동 배율 %, 그리기 횟수·삼각형, 잉크 켬/끔·그래픽 단계. 그래픽 안내 문구에 'F3: 성능 표시'. 디버그용 `window.__gfx`.
- **검증**: `npm test` 27, smoke 통과. 헤드리스(소프트웨어 GPU, 약 3fps)에서 자동 해상도가 50% 로 내려가고 성능 표시가 갱신됨. 같은 자리 잉크 켬/끔·밝기 비교 스크린샷 확인(점광원 없앤 뒤 이전과 비슷한 밝기). 실제 그래픽카드 FPS 는 사용자 F3 으로 확인 필요.

### 2026-11-27 · 잉크 스타일을 게임 전체에 적용 + 그래픽 '낮음' → '끄기'
- **무엇을**: 사용자 "낮음을 끄기로 바꾸고 다 적용". 시험(`art/style/ink-test`)에서 정한 방식을 1인칭(전장 + 총·앞발), 술래 3D 화면, 로비·결과 무대에 모두 적용. 그래픽 '끄기'(예전 '낮음', 키 `low`)는 잉크 효과를 끄고 예전처럼 그림(가벼움).
- **어디**: 새 `src/client/render/InkRenderer.js` — ① 색: Standard·Lambert·Phong 재질을 그리는 동안만 `MeshToonMaterial`(64칸 부드러운 3단 명암, 법선 지도 뺌)로 바꿔 그림(원래 재질은 그대로, 번쩍임·색 바꿈은 매 프레임 따라감) ② 면 방향·깊이: 한 번 더 그림 — 스프라이트·점·선·반투명(잘라낸 종이 몬스터는 그림 모양대로)·가산 합성·깊이 안 쓰는 효과는 숨김 → 빛무리·자국·장판엔 선 없음 ③ 합치기: 상대 깊이 차이 = 윤곽, 면이 꺾인 곳(이웃 3곳 이상) = 주름 → 검은 선 + 종이 결, 먼 곳은 선 흐림(1인칭 30→75m, 술래 70→150m), 선 굵기는 화면 높이에 비례. 1인칭 총은 `overlay` 로 투명 배경에 덧그림. 화면 고정 흔들림 없음(선이 물체에 붙어 다님).
  - 쓰는 곳: `PlayerView`(전장 + 총), `TaggerCam`, `CharacterStage` — `renderer.render` → `ink.render`. `config/graphics.js` 에 `ink` 칸, `strings.js` `gfx.low` 끄기/Off·안내 문구.
  - `tools/smoke.cjs`: 잉크 화면이 헤드리스(소프트웨어 GPU)에서 초당 4프레임 정도라 마우스 클릭이 빗나감 → JS 클릭 + 몬스터 등장까지 최대 15초 기다림.
- **검증**: `npm test` 27 통과, smoke(잉크 켬) `errors: []`·`monsters: 1`, 끔도 통과. 같은 자리 끔/켬 비교 `art/style/ink-test/game-off-vs-on.jpg`(로비·1인칭·술래): 기둥·왕좌·잉크병·총에 잉크 선, 툰 명암, 빛무리·카펫엔 선 없음.
- **주의**: 장면을 두 번 그리고 화면 전체 처리를 한 번 더 함 → GPU 부담 증가 (실제 그래픽카드에서 사용자 확인 필요, 무거우면 '끄기'). 평평한 벽·바닥엔 선이 거의 안 생김(배경은 사용자가 잉크 그림으로 바꿀 예정).

### 2026-11-27 · 잉크 스타일 렌더링 시험 (캐릭터 하나 전후 비교, 게임 코드는 아직 안 바꿈)
- **무엇을**: "3D 툴을 써도 허접해 보이는 이유" 답변(그림체 섞임·그림자/톤매핑 없음·빈 맵·애니메이션 부족) 뒤 사용자 요청으로 시바 한 마리 전후 비교. 잉크 쪽 = 셀 셰이딩(`MeshToonMaterial` 3단, 법선 지도 뺌) + **잉크 외곽선 후처리**(깊이·법선 차이 → 2.4px 검은 선, 손 떨림처럼 살짝 흔들림) + 종이 결 + ACES 톤매핑.
- **어디**: 시험 페이지 `art/style/ink-test/index.html`(저장소 루트에서 서버 띄우고 열면 됨, `window.render('before'|'after'|'edge')`), 비교 그림 `art/style/ink-test/compare.jpg`.
- **2차 (사용자: 색 얼룩·점 없애기, 움직일 때 선이 따로 놀면 안 됨)**: 화면 고정 흔들림 제거(움직일 때 선이 미끄러지던 원인), 점 = 법선 주름선은 8방향 중 3곳 이상일 때만 + 윤곽은 깊이 차이, 먼 곳 선 흐리게, 색 얼룩 = 3단 띠 경계를 부드럽게(64칸 램프). 회전·카메라 이동 4장(`move.jpg`)에서 선이 몸에 붙어 따라감 확인.
- **다음(사용자 결정 대기)**: 좋으면 게임에 넣기 — `render/InkPost.js`(후처리, 그래픽 설정 낮음에선 끔) + 모델 재질을 툰으로 바꾸는 곳(`ModelLibrary.normalize`) + 접촉 그림자. 알려진 점: 털 텍스처 위 셀 명암이 약간 얼룩, 몸 안쪽에 작은 점 선(법선 잡음) — 문턱값 조절로 줄임.

### 2026-11-27 · 시작 화면 배경을 궁전 맵 스크린샷으로
- **무엇을**: 사용자 "궁전 버전은 맵 사용하면 되잖아 따와서". 헤드리스로 게임 궁전 맵을 HUD·총 없이 4~6구도로 찍어(눈높이 2.4~4m) 카펫 끝에서 왕좌·샹들리에·기둥·스테인드글라스가 보이는 구도로 `assets/ui/title_bg.webp`(1600×900) 교체. 예전 던전 그림은 git 기록에 있음.
- **검증**: 시작 화면 스크린샷 — 양옆에 궁전 기둥·벽이 어둡게 깔림(가운데는 시작 카드가 가림).

### 2026-11-27 · 옵션(밸런스) 창 — 조작법 옆 ⚙, 적용하면 내가 만든 방 전원에게
- **무엇을**: 사용자 요청 "조작법 옆에 옵션 창, 다 설정 가능, 적용하면 다른 사람도 적용, 지금 값이 기본값, 기본 되돌리기". 사용자 답: 적용 범위 = 내가 만든 방 전원(서버 없음), 누구나 바꿀 수 있음, 항목 = 게임 밸런스 전부(판정·통신 값과 로비에서 고르는 판 시간은 제외).
- **어디**
  - `src/config/balanceStore.js`: `DEFAULTS`(시작 때 balance.js 복사 = 기본값), 바꾼 값만 '규칙' `{ '경로': 값 }`, `applyRules`(BALANCE 를 그 자리에서 기본값으로 되돌린 뒤 규칙을 얹음 — 하위 객체 참조 유지, 음수·문자·없는 경로·판정 값은 버림), `currentRules`, 내 PC 저장 `ink.rules.v1`.
  - 흐름: `main.js` 시작 때 내 규칙 적용 → 방장 서버(`GameServer`)가 로비 상태·경기 시작 메시지에 `rules` 를 넣어 보냄 → 받은 쪽 `App` 이 `applyRules(st.rules)` (경기 중엔 방장 값으로) → 방을 나오면 다시 내 규칙.
  - `src/client/ui/OptionsView.js`: 13개 탭(경기·플레이어·총·수류탄·잉크·소환·몬스터·보스·초대형·보급·증강 플레이어/술래·점수), 칸마다 이름 + 숫자칸 + "기본 N" + ↺, 바뀐 칸 노랑·잘못된 값 빨강·탭에 점, 아래 "바꾼 값 N개", [기본값으로 되돌리기](확인 창) [취소] [적용]. 새 밸런스 값은 balance.js 에 넣고 글씨 한 줄(`opt.<경로>`)만 더하면 자동으로 뜬다.
  - 시작 화면 `🎮 조작법` 옆 `⚙ 옵션` (`screens.js TitleView`), 로비 판 시간 아래 "⚙ 방장 맞춤 규칙 N개"(마우스를 올리면 '이름: 기본 → 값' 목록) / "⚙ 기본 규칙".
  - 글씨: `strings.js` `opt.*` 153개 ko·en, `title.options`, `lobby.rules*`.
- **검증**: `tests/options.test.mjs` — 모든 항목에 ko·en 이름 있음, 적용·거부·되돌리기, 방장 규칙이 로비·경기 시작 메시지로 들어온 사람에게 감. `npm test` 27 통과. 헤드리스: 옵션 창에서 HP 150·데미지 12 적용 → 새로고침해도 저장 유지 → 로비 "방장 규칙 2개" → 경기 HP 150/150, smoke 통과.
- **주의**: 같은 방 안에서 방장만 규칙을 정한다(로비에서 바꿀 수 없음 — 시작 화면에서 바꾸고 방을 만든다). 옛 버전 손님은 rules 를 무시하므로 화면 쪽 값(이동 속도 등)이 다를 수 있다 → 자동 새로고침으로 금방 맞춰짐.

### 2026-11-27 · 소품 위에 올라서기 (점프 높이가 닿으면)
- **무엇을**: 사용자 "오브젝트 위로 점프하면 안 되는데 밟을 수 있게 (점프 높이가 맞다면)". 소품마다 윗면 높이 `h`(맵 데이터: 통 1.1·상자 1.05·발판 0.69·잉크병 0.6·왕좌 3.4). 점프 최고 높이 = jumpV²/2g = 1.225m → 통·상자·발판·잉크병은 올라감, 왕좌는 못 올라감 (2단 점프 증강이면 더 높이).
- **어디**: `GameMap.collideCircle(x, z, r, y)` — 발(y)이 윗면-0.08 보다 높으면 그 소품은 안 막음(몬스터·서버는 y 없이 = 늘 막힘). 새 `groundAt(x, z, r, y)` — 발밑에 걸친, 발 높이로 닿는 가장 높은 윗면. `FpsController.update`: 바닥 0 대신 `groundAt`, 끝에서 걸어 나가면 떨어짐. `maps.js` 소품에 `h`. 다른 사람 화면에도 y 가 이미 스냅샷에 있어 소품 위에 선 모습으로 보임.
- **검증**: `tests/map.test.mjs` 추가(바닥에선 막힘·윗면 위에선 통과·발판 높이 = 윗면·왕좌는 점프로 못 닿음). 실제 컨트롤러로 프레임 추적: 상자 앞 1.6m 에서 W+점프 → y 1.05 착지 → 위를 걸어 반대편으로 떨어짐, 통 1.1 동일, 왕좌는 막히고 앞 발판(0.69)에 올라섬. `npm test` 통과, smoke 통과.

### 2026-11-27 · 총 타격감 (킥백·반동·FOV·3겹 총소리·크로스헤어 블룸·히트마커·피격 번쩍·탄피)
- **무엇을**: 사용자가 붙여 준 Unity/UE5 용 "표준 FPS 타격감" 수치를 우리 Three.js 코드에 (Fast In, Slow Out). 사용자 답: 약한 실제 반동, 궤적 계속 없음, 빨간 히트마커 = 처치 한 발, 탄피 = 1인칭만·코드.
- **어디**
  - 숫자: `src/config/gunfeel.js`(보이는·들리는 것: kick·fovPunch·crosshair·hitmarker·hitFlashSec·sound·shells) + `balance.js gun.recoil`(발당 위 0.4°·좌우 ±0.2°·최대 6°·0.12초 뒤 복귀) · `gun.spread`(크로스헤어 벌어짐의 0.5배만큼 실제 탄 퍼짐).
  - `src/client/player/GunFeel.js`(three 없음, 테스트 가능): `KickSpring`(뒤 0.04m·위 0.008m·피치 2.5°·롤 ±1.5° 즉시 → 감쇠 스프링 k210·d13, 연사 누적 2.2배 제한), `CameraRecoil`(시점에 더하는 pitch/yaw, 멈추면 지수 감쇠), `FovPunch`(+1.2° → 0.1초), `CrosshairBloom`(10px, 발당 +5, 최대 45, 걷기+6·달리기+14·공중+18, Lerp 12, `spreadRad`).
  - `Shells.js`: 1인칭 탄피 — 카메라 기준 배출구에서 오른쪽·위로, 회전·중력·바닥 튐(0.35)·바닥에 눕기·2.6초 뒤 작아지며 사라짐, 최대 24개, 첫 튐에 '팅'(`sfx shell`).
  - `Weapon.js`: 예전 `kick` 위치 연출 → `KickSpring`, 고정 퍼짐 → 주입된 `spread()`(원뿔 안 무작위), 쏜 뒤 `onFire()`. `FpsController.recoil`(시점에만 더함 — 마우스 값은 그대로). `PlayerView`: 조립·매 프레임 update·`hud.setSpread`, 몬스터 명중 시 서버 응답 전에 바로 `monsters.flash`, 처치 한 발 `hud.hit(true)` + `sfx hitKill`.
  - `Hud.js` + `style.css`: 크로스헤어 4선을 `--gap` 으로 배치(그림 크로스헤어는 `--cs` 로 크기), 히트마커 X(가운데 빈 막대 2개) 1.3→1.0배·0.12초 페이드, 처치는 빨강.
  - `Sfx.js shot`: 3겹(저음 사인 펀치 + 고역 잡음 '탕' + 32ms 뒤 노리쇠 '철컥'), 매 발 피치 0.95~1.05·볼륨 0.90~1.00. 새 소리 `shell`, `hitKill`.
  - `MonsterRenderer`: 피격 번쩍을 진짜 흰색으로(`whiteFlash` — 셰이더 끝에서 흰색과 섞음, 검은 잉크 그림도 하얗게), 0.06초.
- **검증**: `npm test` 23 통과(새 `tests/gunfeel.test.mjs`: 킥백 복귀·누적 제한, 반동 누적·복귀, FOV 0.1초, 블룸 +5/45/복귀/달리기). smoke `errors: []`·`monsters: 1`. 헤드리스: 연사 시 크로스헤어 벌어짐·탄피 생성(6발→6개, 바닥 y 0.02)·히트마커 CSS 애니메이션(hitmark 0.12s, 처치 빨강)·`--gap` 30px → 선 -37px 확인. 실제 손맛(속도감)은 헤드리스가 느려 사용자 확인 필요.

### 2026-11-27 · 버그: 사이트가 계속 새로고침됨 (무한 새로고침)
- **원인**: 새 배포 감지(`UpdateWatcher`)가 "지금 화면의 배포 시각(document.lastModified) < index.html HEAD 의 Last-Modified" 이면 새로고침. 그런데 GitHub Pages CDN 서버마다 **같은 배포**인데 Last-Modified 가 1초 달랐다 (05:04:13 / 05:04:14). 화면은 :13 서버, HEAD 는 :14 서버에서 받으면 → 새로고침 → 또 :13 → 끝없이 반복 (헤드리스로 25초에 46번 재현).
- **고침**: `src/client/UpdateWatcher.js` — 60초(`SAME_DEPLOY_MS`) 넘게 새로울 때만 새 배포로 봄. `reload()`: 주소에 `?fresh=<배포시각>` 을 붙여 CDN 옛 사본을 건너뛰고, 같은 버전 때문에 2분 안에 또 새로고침하지 않음(sessionStorage, `RELOAD_GUARD_MS`). `App.reloadForUpdate()` 가 이걸 쓰고, 거절되면 그냥 지금 화면으로 계속. `index.html` 로더가 `?fresh=` 를 주소창에서 지움.
- **검증**: `tests/update.test.mjs`(1초 차이 무시 · 5분 뒤 배포는 감지 · 같은 버전 연속 새로고침 안 함), `npm test` 통과. 배포 후 실제 사이트에서 25초 동안 새로고침 1번(처음 열 때)만 — 고치기 전 46번.

### 2026-11-27 · 대마왕 궁전 맵 (원통형·천장 2배) + 게임 오브젝트 GLB 17종 + 소품 충돌
- **무엇을** (사용자 요청·답변): 지금 맵을 궁전으로 교체, **큰 원통형** 맵, 천장 **2배(7→14m)**, 오브젝트·표시 높이는 최대치(`VIEW_H` 7.5m), 보스 의자(왕좌) + 앞 발판 + 잉크병들, 탈출 자물쇠를 문에 붙여 **문 열릴 때 자물쇠도 열림**, 오브젝트 **통과 안 되게**, 던전 소품·탈출문·보급/회복 상자·던지는 것 GLB 교체.
- **맵** `src/shared/map/maps.js buildPalace()` (map id `palace`, 이름 `map.palace` ko/en): 39×39 칸, 반지름 34m 원. 가운데 왕좌의 방(ㄱ자 벽 4개, 동서남북 10m 입구) + 바깥 둘레, 기둥 12개(둘레 8 + 방 안 4), 탈출문 북·서·동. 스폰은 홀 가운데. `Lobby.js` 기본 mapId `palace`. 예전 `dungeon` 빌더는 남겨 둠.
  - 소품은 **맵 데이터**(`map.props`: kind·x·z·ry·solid{r | hx,hz}·tall) → 방장·클라이언트가 같은 데이터로 충돌. 왕좌(상자, tall=총알·시야도 막음)·발판·잉크병 6+3·통·상자·카펫·샹들리에 5·스테인드글라스 창 9.
- **충돌** `GameMap`: `bounds`(둥근 벽, 문 입구 `inMouth` 만 예외), `collideCircle` 이 소품(원·돌린 상자)·둥근 벽에서 밀어냄, `raycast` 는 둥근 벽·키 큰 소품에서 멈춤, `isFloor` 는 원 밖·소품 위 false(소환·보급 자리), 몬스터 길찾기 `FlowField` 는 `map.blocked`(벽 + 소품 칸). `WALL_H` 14, `VIEW_H` 7.5 (몬스터 그림 `MonsterRenderer CEIL`, 보급 빛기둥, 창·샹들리에 위끝).
- **화면** `render/PalaceBuilder.js`(둥근 벽 = 안쪽을 보는 원통 조각, 문 자리 비움 / 원형 바닥·천장 / 벽 윗테 / 소품 배치·카펫·샹들리에 사슬·빛), `render/MapModels.js placeModel()`(GLB 를 lazy 로 받고 그동안 간단 도형, 도착하면 교체, `fit` 으로 축별 크기). `SceneBuilder`: 둥근 맵이면 PalaceBuilder, 테마가 주면 GLB 기둥(천장까지 늘림)·GLB 횃불(`buildTorch(..., model)`)·GLB 탈출문, 낙서·크레용 원은 테마가 켤 때만. 테마 `config/themes.js palace`(텍스처 `assets/tex/palace_{floor,wall,carpet}.webp`, `tile` 실제 크기, 밝은 조명, `models`, `lobby.window`). 로비 방(`CharacterStage.buildThemeRoom`)도 궁전 텍스처·GLB 기둥·횃불·가운데 창.
- **탈출문** `EscapeGate`: models 를 주면 `door_frame`(문 구멍 반폭=높이×0.235 로 크기 맞춤, 약 13m 아치)·`door_leaf` 두 짝(왼짝 거울=오른짝, 탈출구 쪽으로 열림)·`door_lock`(모델을 아래 70% 몸통 / 위 걸쇠로 **잘라** 열릴 때 걸쇠가 튀어 오르고 몸통이 떨어짐). 못 받으면 예전 석재 아치·철창·코드 자물쇠.
- **보급·회복 상자** `SupplyCrates`: `crate_supply`/`crate_heal` GLB, 회복 상자는 초록 빛기둥. 서버 `SupplySystem`: `balance.supply.healDrops: [1]`(두 번째 보급)이 회복 상자 → 줍는 사람 HP `healHp: 35` 회복(최대 넘지 않음) + 카드는 똑같이. 이벤트 `SUPPLY.kind`, `SUPPLY_TAKE.heal`.
- **던지는 것**: 지우개 수류탄 `Effects.grenade` → `grenade_eraser` 3D(빙글빙글). 보스·거인 원거리 탄 → `EV.PROJ.boss` 일 때 번갈아 `boss_pencil`(날아가는 쪽을 봄)·`boss_inkbomb`(회전). 일반 몬스터 탄은 그대로 그림.
- **에셋**: `assets/models/{prop_barrel,prop_crate,prop_pad,prop_inkbottle,prop_chandelier,prop_torch,palace_throne,palace_window,palace_pillar,door_frame,door_leaf,door_lock,crate_supply,crate_heal,grenade_eraser,boss_inkbomb,boss_pencil}.glb` — 받은 zip 의 파일명 "마왕의자"↔"마왕창문"은 서로 바뀌어 있어 렌더로 확인해 바로잡음. 텍스처를 `tools/glb_shrink.py`(새 도구: 최대 1024/512, JPEG)로 줄여 합계 9.9MB(궁전 3개는 각 8~9MB → 1MB). `config/models.js` 에 `prop()` 한 줄씩, 모두 `lazy`(경기 화면 만들 때 받음). 총(`총.glb`)은 이미 같은 파일이라 그대로.
- **검증**: `npm test` 18 통과(새 `tests/map.test.mjs` 둥근 벽·소품 충돌·문 입구·키 큰 소품 시야, `tests/supply.test.mjs` 회복 상자). smoke `errors: []`·`monsters: 1`(한 번은 헤드리스가 느려 0 → 다시 돌려 2번 연속 통과). 헤드리스 화면 확인: 로비(궁전 방), 1인칭 홀·카펫·왕좌·기둥·창·샹들리에·횃불, 탈출문 닫힘→자물쇠 번쩍·낙하→문짝 열림→탈출구 빛(애니메이션 시간을 직접 넘겨 확인), 술래 3D 탑뷰·따라가기·작은 지도(원형), 보급/회복 빛기둥·3D 수류탄·보스 탄.
- **알려진 점**: 소품 모델이 개당 약 1만 삼각형이라 화면 전체 50만 정도 — 느리면 같은 소품을 InstancedMesh 로 묶거나 `glb_shrink` 처럼 메시 줄이기. 보급 상자(떨어지는 것)는 부딪힘 없음(가서 닿으면 줍는 물건). 문틀이 13m 로 큼(문 칸 너비 6m 에 문 구멍을 맞춘 결과).

### 2026-11-27 · 총: 궤적 선 없앰 + 총구 번쩍임 절반
- **무엇을**: 사용자 지시 "총 쏠 때 레이저 같은 긴 선 안 나오게, 총구 번쩍임 크기 반으로". 내 총(1인칭)·다른 플레이어 총 모두 궤적 선(`effects.tracer`)을 부르지 않는다. 1인칭 번쩍임·빛무리는 `FLASH_SCALE = 0.5`, 월드 번쩍임 스프라이트 0.75→0.375(내 것)·0.5→0.25(남의 것). 총알 자국(5초)은 그대로.
- **어디**: `Weapon.js`(`FLASH_SCALE`, `update`), `PlayerView.onShot`, `WorldRenderer` EV.SHOT. `Effects.tracer` 함수는 남겨 둠(다시 쓸 수 있게).
- **검증**: smoke `errors: []`, `monsters: 1`.

### 2026-11-27 · 로비 대기 동작: 찌그러짐 없이 천천히 좌우로만
- **무엇을**: 사용자 지적 "대기 때 몸이 길어지거나 갑자기 움직이고 너무 찌그러짐" → 대기실 캐릭터는 정면을 본 채 천천히 좌우로 도는 것만(약 ±18°, `IDLE_SWAY`). 숨쉬기 크기 변화·위아래 들썩임·기지개(늘어남)·깡총 찌그러짐 제거, 플레이어 딴짓(인사·두리번·기지개·깡총·한 바퀴·갸우뚱) 끔. 술래의 연필 바닥 낙서는 유지(몸 모양은 안 바뀜). 결과 화면 축하 동작(깡총·한 바퀴·인사)은 유지하되 찌그러짐은 뺌.
- **어디**: `src/client/ui/CharacterStage.js` — `update()` (scale 항상 1), `IDLE_SWAY`, `PLAYER_ACTS = []`, `pickAct` 빈 목록이면 null, `actPose('hop')`.
- **검증**: 헤드리스로 1.5초 간격 6번 재서 회전 0.15 → -0.22 로 천천히 변하고 scale 1·높이 0 유지. smoke `errors: []`, `monsters: 1`.

### 2026-11-27 · Tripo GLB 6종(시바·곰·토끼·삼색고양이·술래·총) 교체 + 달리기 애니메이션 + "총 들고 달리기"
- **무엇을**: 사용자가 Tripo AI 로 뽑아 메일(`제목 "트리포"`, 스레드 `1a21ade1c090be1b`, 메시지 `1a21ae100a9fff4d`)로 보낸 `.glb` 6개를 캐릭터 5종 + 총에 적용. 새 캐릭터 4종에는 **mixamo 뼈대(65개) + 달리기/걷기 클립**이 들어 있어, 그냥 달리는 대신 **총을 든 채로 달리는** 모습이 되도록 리그·IK·총 장착을 붙였다.
- **파일 매핑**(메일 첨부 `tripo_convert_<uuid>.glb` → 이름은 4방향 렌더로 직접 눈으로 판별):
  | 첨부 uuid | 정체 | 클립 | 비고 |
  | --- | --- | --- | --- |
  | `79f4196d-3be7-4e55-98f5-d67747be2374` | `cat.glb` (삼색고양이, 보라 베레모·목도리·가죽 가방) | walk.001 2.375s / **run.001 1.292s** | SkinnedMesh 65본 |
  | `4be743bf-8015-4901-82ec-8e10c48a114a` | `rabbit.glb` (흰 토끼, 겨자색 모자·목도리) | 위와 같음 | |
  | `d0e2685f-0d0c-4873-b6e2-1fc233dbe7f0` | `shiba.glb` (시바, 주황 목도리·가죽 벨트) | 위와 같음 | |
  | `2cb8c045-abfc-4b01-ac04-5639f71a39fc` | `bear.glb` (군용 곰, 헬멧·고글·탄약 조끼) | 위와 같음 | |
  | `d8e4670b-6dcb-4009-82fc-928050a3951f` | `devil.glb` (술래 악마, 박쥐날개·화살꼬리·연필) | **없음**(정적) | 단상 숨쉬기 연출 유지 |
  | `da71c9fe-2349-4b74-859f-e3ceb6c8bd16` | `gun.glb` (보라 탄창 소총) | 없음 | 총구 = **-X** |
- **왜**: 사용자 지적 — "달리는 게 총 들고 달려야 되는데 그냥 달리긴 해".
- **어디**
  - `assets/models/{shiba,bear,rabbit,cat,devil,gun}.glb` — 6개 전부 Tripo 판으로 교체(각 1.2~3.9MB, 총 18MB).
  - `vendor/addons/utils/SkeletonUtils.js` — three r160 예제 그대로 추가(MIT). 세 곳에서만 쓰는 clipAction 대상.
  - `src/config/models.js`: 캐릭터 `rotateY: Math.PI` (Tripo 원본이 **+Z 를 봄** → 반 바퀴), `gun` 은 `rotateY: -Math.PI/2` (원본 총구 **-X**).
  - `src/client/render/ModelLibrary.js`
    - **리깅 복제**: `get()` 이 `hasSkin()` 이면 `SkeletonUtils.clone(m)` — `clone(true)` 는 스킨·본 연결이 끊긴다. 애니메이션 클립은 `outer.userData.animations` 에 담아 복제본마다 넘긴다.
    - **SkinnedMesh 크기 측정**: `visibleBox()` 가 스킨드 메시는 `applyBoneTransform` 으로 실제 뼈 변형 정점을 재서 상자를 만든다. (Tripo 모델은 geometry 바인드 상자가 실제 몸의 1/2 도 안 돼서, 예전 방식이면 캐릭터가 2배로 커졌다.)
    - **뿌리 이동 제거** `stripRootMotion()`: run/walk 의 Hips 위치 트랙에서 첫 프레임 x·z 를 빼서, 달릴 때 모델이 앞으로 흘러가 충돌 위치와 어긋나지 않게(위아래 통통은 유지).
    - **`userData.grip` / `userData.sight`**: 총 모델에서 손잡이(아래쪽 25% 중 가장 뒤쪽 뭉치)와 가늠쇠 꼭대기를 자동으로 찾는다 → 총 모델이 바뀌어도 1인칭 손·빨간 점이 따라온다.
  - `src/client/render/CharacterRig.js` (신규) — 캐릭터 하나의 애니메이션·자세.
    - `AnimationMixer` + `run`(속도 5.2m/s 초과)/`walk` 클립, 속도에 맞춘 `timeScale`, 정지 시 무게 페이드로 바인드(대기) 자세.
    - **총 든 자세**: 매 프레임 오른팔 2뼈 IK 로 오른손을 어깨 앞(`forward 0.20 / right 0.02 / down 0.05`, 닿는 거리로 자름)에 두고, 상체(Spine2)를 살짝 앞으로 — 달리기 클립 위에 블렌딩(`blendSec 0.18`)한다.
    - **총**: 손뼈 위치를 매 프레임 읽어 `gun.position` 만 옮긴다(뼈에 붙이지 않아 어떤 동작에서도 찌그러지지 않고, 방향은 캐릭터 앞 -Z 고정).
  - `src/client/render/AnimalModels.js`: `createAnimalModel()` 이 GLB + 총 + `createCharacterRig()` 를 묶어 `holder.userData.rig` 로 넘긴다(뼈대 없는 임시 모델이면 예전 자리 `(0.34,0.62,-0.66)`). 1인칭은 `createViewModel()` 이 총의 grip 을 오른발 손목에 맞춰 놓고, 덧대던 사이트 상자는 숨기고 빨간 점만 모델 가늠쇠 위에 놓는다(총 스케일 0.78).
  - `src/client/player/RemotePlayers.js`: `rig.update(dt, 실제 이동속도)` 로 달리기/대기 전환. (예전엔 몸 전체를 흔들어 "그냥 달리는" 느낌이었다.)
- **검증**: 로컬 http.server + Playwright(스위프트셰이더).
  - 로비 5종 단상 스크린샷 `downloads/ink_escape_tripo/lobby_5.png` — 방향·크기·발 위치 정상, 총 없음.
  - 인게임(술래 화면의 3D 무대, 추적 카메라) `downloads/ink_escape_tripo/ingame_run_side.png` / `ingame_run_back.png` — 시바가 총을 오른손에 들고 달리는 모습, 찌그러짐·뒤집힘 없음.
  - 1인칭 `downloads/ink_escape_tripo/first_person.png` — 총 손잡이를 앞발이 쥐고, 빨간 점이 모델 가늠쇠 위.
  - 4종 × 대기/달리기 비교 시트 `downloads/ink_escape_tripo/kinds_sheet.png`.
  - `pageerror 0`, 4xx/404 0. **이 환경에 node 가 없어 `npm test`·`tools/smoke.cjs` 는 여전히 못 돌렸다 — 다음 AI 가 먼저 돌릴 것.**
- **남은 것**: 정지 자세가 바인드(A포즈)라 로비·대기 시 팔이 살짝 벌어져 있다. 대기 클립(idle)이 없어서이며, Tripo 에서 idle 을 뽑아 오면 `CharacterRig` 의 `pickClip(clips,'idle')` 한 줄로 붙일 수 있다. 왼팔은 달리기 클립 그대로 흔들린다(총은 오른손만).

### 2026-11-27 · 1인칭 동물 앞발 GLB 4종 (그림 → 3D 메시) · 손목 90도 꺾임 제거
- **무엇을**: 1인칭 손이 코드 도형(공 조합)이라 손목이 90도로 꺾여 보이던 것을, 동물 4종(시바·곰·토끼·삼색고양이)의 **새 앞발 그림에서 만든 GLB 4종**으로 교체.
  - 원래 계획은 Stable Fast 3D(허깅페이스) 이미지→GLB 변환이었으나, `deok` 계정의 **ZeroGPU 무료 한도가 하루치 소진**(`You have exceeded your free ZeroGPU quota (60s requested vs. 0s left)`)되어 쓸 수 없었다. CPU 로 도는 TripoSR 복제 스페이스들은 모두 generate 단계에서 깨져 있었고, 이 작업 환경은 CPU 2코어라 로컬 추론도 불가 → 사용자가 **"그림 그대로 로컬에서 3D로 만들어 오늘 배포"** 를 선택(2026-11-27 10:0x).
  - **`tools/paw_mesh.py`**: 앞발 그림 1장 → 닫힌 메시 + 그림 텍스처 GLB 생성기. HSV 로 실루엣 마스크(배경 회색은 채도 0 → 색거리 방식은 배경 그라데이션까지 잡아 회색 테두리가 남았다) → 거리변환으로 부피 → 앞/뒤 두 면. 텍스처는 가장자리 색을 배경 쪽으로 28px 번지게 하고, 재질은 `alphaTest 0.5` 로 배경 텍셀을 버린다. 그림 자체에 명암·굵은 잉크 외곽선이 있어 조명 없는 Basic 재질로 그대로 쓴다.
  - **SF3D 가 다시 되면**: 같은 파일 이름(`assets/models/paw_<동물>.glb`)만 덮어쓰면 코드 수정 없이 교체된다.
- **왜**: 사용자 지적 — "손 퀄리티가 너무 구린데 꺾여잇음 심지어".
- **어디**
  - `assets/models/paw_{shiba,bear,rabbit,cat}.glb` (새 파일, 각 3.1~3.3MB)
  - `src/config/models.js`: `paw_*` 4줄 (`size: 0.19`, `anchor: 'center'`, **`lazy: true`**).
  - `src/client/render/ModelLibrary.js`: `lazy` 모델은 `loadAll()` 에서 건너뛰고 필요할 때 `load(name)`; 같은 모델 중복 요청은 `pending` 약속으로 하나만 받는다.
  - `src/client/render/AnimalModels.js`: `createViewModel()` 이 손마다 홀더(Group)를 만들고 `putPaw()` 가 그 안에 GLB 를 넣는다. GLB 가 없거나 실패하면 예전 코드 팔+앞발로 폴백(팔뚝을 대각선으로 바꿔 폴백도 꺾여 보이지 않게). `buildGlbPaw()` 가 쥔 부분을 홀더 원점에 맞추고 왼손은 `scale.x = -1` 미러. `toViewModelMaterial` 이 손대지 않도록 `userData.vm = true`.
  - `tools/paw_mesh.py`(생성기), `art/models/paw/source/`(원본 그림 4장), `art/models/paw/README.md`(다시 만드는 법).
- **자세(튜닝값)**: 오른손(방아쇠) 홀더 `(-0.05,-0.105,-0.005)`, 왼손(총열 받침) `(-0.06,-0.015,-0.17)`·`scale 0.85`, 회전 `rotZ -0.55 / +0.50`, `rotX -0.12`, 쥔 지점 `(-0.16, 0.08)`.
- **검증**: 로컬 http.server + Playwright(스위프트셰이더)로 4종 각각 혼자 테스트 → 1인칭 스크린샷 4장 확인(`downloads/ink_escape_paws/final_{shiba,bear,rabbit,cat}.png`), `pageerror 0`, 4xx/404 0. 4종 색·발바닥 확인, 손목 꺾임 없음(메시가 팔뚝까지 이어진다). **이 환경에 node 가 없어 `npm test`·`tools/smoke.cjs` 는 못 돌렸다 — 다음 AI 가 먼저 돌릴 것.**
- **남은 것**: 앞발이 총 손잡이를 감싸 쥐는 느낌은 아직 약하다(그림이 2D라 손가락이 붙어 보임). 진짜 재구성 모델(SF3D)이 되면 같은 파일명 덮어쓰기로 교체.

### 2026-11-27 · ponytail 스킬 설치
- **무엇을**: 사용자 요청으로 https://github.com/DietrichGebert/ponytail (v5.3.3, 커밋 ebd8654, MIT) 의 스킬 6개를 `.claude/skills/` 에 설치 — `ponytail`(가장 작은 완전한 변경 + 답 끝에 안 한 것·위험), `ponytail-review`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`.
- **왜 저장소에**: 클라우드 세션은 매번 새 컴퓨터 → 저장소에 둬야 다음 세션도 쓴다. 플러그인 훅(자동 켜기·작업 기록 CSV/웹훅·상태 표시줄)은 설치하지 않음 — 자세히는 `.claude/skills/ponytail/INSTALLED_FROM.md`.
- **규칙 충돌**: CLAUDE.md "## 스킬" 에 "이 파일의 규칙(SOLID·balance.js·번역·폰트·HANDOFF)이 우선" 명시.
- **검증**: 6개 SKILL.md 의 이름·설명 머리말 확인, 외부 접속·스크립트 실행 없음(글로 된 지침뿐).

### 2026-11-26 · 시바 3D 코드 모델 시험 제작 (img2threejs) + 게임 연결
- **무엇을**: 사용자 요청 "원본 2D 로 캐릭터 하나만 만들어봐" → `assets/source/shiba.png` 를 기준으로 img2threejs 스킬 파이프라인을 돌려 **코드로 만든 시바**(파일 없이 Three.js 도형 ~45개 + 뼈대)를 만들고 게임에 연결. **기본은 기존 GLB 그대로**, 주소에 `?models=code` 를 붙이면 코드 시바로 바뀐다(비교용).
- **결과/한계**: 패스 blockout → structural → proportion-lock → feature-placement → material 까지 리뷰 기록. 실루엣 일치(Tier 1 IoU) 0.87, 360° 구멍 검사 통과. 사용자에게 보여줄 비교: `art/models/shiba/compare-ingame.jpg`(원본 · 현재 GLB · 코드 모델, 로비 화면). 단점(정직하게): 털 질감·그라데이션 없음(단색 도형), 입이 U 미소가 아닌 타원, 반다나가 털색과 비슷해 로비 조명에서 묻힘, 등·꼬리·두께는 정면 한 장에서 추측. GLB(사진 기반)가 더 원본에 가깝고, 코드 모델은 가볍고(텍스처 0) 부위별로 움직일 수 있다는 장점.
- **어디**:
  - 모델 코드 `src/client/render/models/shiba.js` (`createShibaModel`, 순수 JS, `three` 만 import, 160KB) — 스킬이 낸 TypeScript 를 `art/models/shiba/export_game.sh` 가 esbuild 로 묶어 만든다. 손으로 고치지 말고 스펙 → 재생성.
  - 목록 `src/client/render/models/index.js` (`PROCEDURAL_MODELS`, 이름 → 필요할 때만 import).
  - `src/config/models.js`: `procedural` 항목 설명, `MODEL_VARIANTS.code.shiba`, `modelDefsFor(variant)`. `src/main.js` 가 `?models=` 로 고른다. 코드 시바를 기본으로 하려면 그 줄을 `MODEL_DEFS.shiba` 로 옮기면 끝.
  - `ModelLibrary`: `def.procedural` 지원(복제 대신 매번 새로 만듦 — 뼈대 있는 SkinnedMesh 는 clone 하면 깨짐), 완전히 투명한 부품(스킬의 root 상자)은 재질을 꺼서 그리지도 그림자 내지도 않게(`hideClearParts`), 크기 맞춤은 보이는 메시만(`visibleBox` — 처음엔 투명 root 상자가 포함돼 시바가 작고 떠 있었음), 재질 보정은 `def.material` 있을 때만.
  - 작업 파일 `art/models/shiba/`: `reference.png`, `rebuild.sh`/`gates.sh`/`review.sh`/`export_game.sh`, `work/build_spec.py`(스펙 생성기 — 모양 숫자는 여기서 고친다), `work/object-sculpt-spec.json`, `work/.img2threejs/state.json`, `work/renders/`(최종 material-pass 시트 + 단계별 점수 JSON). 중간 그림은 `.gitignore`.
  - 주의: 생성기는 `transform.rotation` 을 라디안으로 읽는다(build_spec.py 에서 변환), 끝점 부품(원기둥·캡슐 등)은 회전 0, 토러스는 반지름 0.45 기준 scale. 미리보기 빌드는 three 0.160 + esbuild 가 필요(스크립트 안 경로 참고).
- **검증**: `npm test` 16 통과. smoke 기본/`?models=code` 둘 다 `errors: []`, `monsters: 1`. 헤드리스로 로비(발이 받침 위, GLB 와 같은 키)·인게임 술래 3D 화면(총 든 몸) 확인, 콘솔 경고 0.

### 2026-11-26 · img2threejs 스킬 설치
- **무엇을**: 사용자 요청으로 https://github.com/img2threejs/img2threejs (v2.0.1, 커밋 0c0c49b, Apache-2.0) 를 프로젝트 스킬로 설치 → `.claude/skills/img2threejs/`. 참고 이미지를 보고 Three.js 코드로 모델을 다시 만드는 단계형 파이프라인(intake → spec → build → review, 스크린샷 비교 반복).
- **왜 저장소에**: 클라우드 세션은 매번 새 컴퓨터라 `~/.claude/skills` 설치가 사라짐. 저장소에 두면 이 프로젝트의 모든 Claude Code 세션이 자동으로 불러옴. (`npx --yes img2threejs@latest install --host claude` 도 이 세션에 실행함.)
- **검토**: 핵심 스크립트는 파이썬 표준 라이브러리만, 외부 통신 없음, 외부 명령은 macOS `sips` 뿐. `integrations/vision` 은 선택 기능(Google 얼굴·자세 모델 다운로드).
- **검증**: 스킬 자체 테스트 `python3 -m unittest discover -s forge/tests` → 1416개 통과(64개 건너뜀), 이 세션 스킬 목록에 img2threejs 표시됨.


### 2026-11-26 · 보급·증강 (플레이어 = 상자 줍기, 술래 = 자동 카드) + 술래 지도 닉네임
- **규칙**: 3·6·9분(`balance.supply.times`)에 맵에 보급 상자가 떨어지고(플레이어에게서 12m 이상, 문에서 8m 이상), 플레이어가 닿으면 그 사람에게 카드 3장(사람마다 1번). 술래는 같은 때 카드 3장이 바로. 10초 안에 고르기(플레이어 1·2·3 키/클릭, 술래 클릭), 안 고르면 방장이 무작위. 수치형 최대 2번, 효과형 1번. 새 보급이 오면 이전 상자는 사라짐.
- **데이터**: 수치 `balance.supply`·`balance.aug`(20개), 목록·아이콘·설명값 `src/config/augments.js`, 문구 `aug.<key>.name/desc`·`supply.*` (ko·en), 실제 수치 계산 `src/shared/augmentMath.js`(서버·화면 공용).
- **서버**: `systems/SupplySystem.js`(상자·줍기·카드·무작위·즉시 적용: 통통한 배·구조대 횟수·새 연필·연필깎이·두꺼운 종이). 나머지 효과는 각 자리: Match(두 번째 심장·간식 탄·재활용·끈적 잉크·투사체 공격력), commands(응원단 피해·지우개 탄 폭발·지우개 장인 최대치), SpawnSystem(그림자 소환 거리·대기, 큰 붓 대기·크기, 쌍둥이 붓, 두꺼운 종이 HP, 소환 잉크 기억), MonsterSystem(바람 물감·뾰족한 심, 지우개 충전, 구조대 부활), StatusSystem(웅덩이 느려짐), 명중 신고 허용량(빠른 앞발·관통). 메시지 `MSG.OFFER`·`MSG.AUG_PICK`, 이벤트 `SUPPLY`·`SUPPLY_TAKE`·`SUPPLY_GONE`·`AUG`·`SPLASH`·`PUDDLE`·`HEART`.
- **화면**: `ui/AugmentPicker.js`(카드 창·가진 증강 아이콘 `augChips`·아이콘 `augIcon` — `aug.<key>` 그림을 assets 에 등록하면 이모지 대신 그림), `render/SupplyCrates.js`(나무 상자+빨간 ! 표시, 떨어지며 쿵, 빛기둥·바닥 고리, 내가 연 상자는 빛 끔, 천장 위 큰 상자 표시 → 술래 3D 탑뷰에서만 보임 `crateIcon`), 술래 2D 지도·미니맵 상자 그림 + "연 사람/전체", 웅덩이. 플레이어 HUD: HP 위 증강 줄, 위쪽 가운데 상자 방향·거리 안내. 술래: 플레이어 카드에 증강 아이콘, 잉크 카드에 내 증강. 1인칭 효과(연사·재장전·이동속도·2단 점프·관통)는 `Weapon`/`FpsController`/`PlayerView.raycast`. 소리 `pickup`·`crate`.
- **술래 지도 닉네임**: `TopDownMap` 얼굴 아래 이름.
- **병합**: 다른 세션이 술래 화면을 DIRECTOR 구성(3D 탑뷰·`TaggerCam`·미니맵)으로 바꾼 것과 병합 — `CornerCam` 삭제, 증강 반영은 `TaggerCam` 소환 금지 고리·`spawnSpot.validSpawnSpot`·새 플레이어 카드·잉크 카드로 옮김.
- **알려진 점**: 혼자 테스트에서는 술래 카드 창이 플레이어 화면에도 뜬다(두 역할을 같이 하므로). 그림(카드 틀·아이콘 20·이펙트)은 아직 이모지·코드 그림.
- **검증**: `npm test` 16/16 (보급 흐름·두 번째 심장·그림자 소환 추가), smoke 통과, 헤드리스 스크린샷(3D 상자·방향 안내·술래 카드 창·플레이어 카드 창·HUD 증강 줄·술래 3D 탑뷰 상자 표시·미니맵), pageerror 0.


### 2026-11-26 · 술래 DIRECTOR 화면(3D 탑뷰·미니맵) + 1인칭 동물 앞발·레드도트·머즐 플래시 (IMG_1239·IMG_1240)
- **무엇을** (사용자 참고 이미지 `IMG_1239`=술래 2분할, `IMG_1240`=1인칭 손·총 분위기)
  - **왼쪽: 실시간 3D 탑뷰** — `TaggerCam`(새 파일)이 `WorldRenderer`(던전·몬스터·동물·문)를 원근 카메라(fov 38, 지평선 43°)로 비스듬히 내려다본다. 맵 네 귀가 화면에 들어오는 거리를 이분 탐색으로 찾고(`resize`), **마우스 휠로 0.42~1.0 배 확대/축소**(기본 0.82). 천장은 레이어 1 이라 안 보이고, 탑뷰에서는 안개를 끄고 위에서 비추는 방향광+보조광+약한 앰비언트를 켠다(`applyMode`). 벽 밑 접지 그림자(그라데이션 판 인스턴스 388장, `buildContactShadows`)로 벽이 솟은 것으로 보이게 함.
  - **왼쪽 위 플레이어 카드**: 동물 얼굴 + 이름 + HP 바 + HP 숫자, 지금 보는 카드에 노란 테두리, 죽으면 회색. 누르면 그 플레이어 머리 위 따라가기 카메라(기존 구석 카메라 기능 이전).
  - **왼쪽 아래 미니맵**: 기존 `TopDownMap` 을 `mini: true` 로 재사용(던전 그림·횃불·문 상태·플레이어 색 점·몬스터 빨간 점). 14fps 로만 그림. 클릭은 받지 않는다.
  - **오른쪽 아래 화면 전환**: `◀ 3D 탑뷰 ▶` / `🎥 이름`. ←→ 키도 그대로.
  - **소환 흐름 유지**: 그림 → SPAWN → 3D 화면 **클릭 또는 드래그**(pointerdown→move→up) → 그 자리 소환. 자리 검사는 `spawnSpot.js`(새 파일) 한 곳으로 모아 3D·2D 가 같은 규칙을 쓴다. Esc·우클릭 취소, 잘못된 자리면 토스트.
  - **오른쪽 DIRECTOR**: `DIRECTOR` 배지 + 상단 컴팩트 `보스 2배`·`올인` 토글, `PENCIL INK` 종이 카드(연필 아이콘·노란 게이지·% / 문 열리면 ∞), **공책 도화지**(왼쪽 스프링 링 + 종이 그림자) + **세로 색 팔레트**(5색 큰 사각형 + 🎨직접 고르기 팝오버(기존 ColorPicker) + ⌫지우개 + 🗑전체 지우기), 그 아래 속성 6칸(C안)·굵기 3단/되돌리기/색 코드·판정 미리보기·재소환 3칸, 맨 아래 큰 빨간 `SPAWN`(기존 art-spawn 버튼 이미지 그대로).
  - **1인칭 동물 앞발**(`AnimalModels.createViewModel`, 새 `buildPawView`/`buildArm`): 동물마다 털색·무늬(삼색고양이 얼룩, 시바 크림 양말, 곰 진한 발끝)·발바닥 젤리·발톱·소매 색 단·손목 털. **굵은 잉크 외곽선**은 각 메시의 BackSide 확대 복제(1.12배)로. 총 손잡이를 쥔 오른발과 총열을 받치는 왼발 두 개. 뷰모델 전용 조명(앰비언트+키+림)을 켜고 재질을 Lambert 로 바꿔 총이 어둠에 잠기지 않게 함(색 ×1.5).
  - **레드도트 사이트**: 총 위에 검은 몸통+붉은 렌즈, 렌즈 앞에 가산 합성 빨간 점 스프라이트(숨쉬듯 밝기 변화). 사격하면 총이 반동한다.
  - **머즐 플래시·궤적 보강**: 총구에 별 모양 불꽃 + 노란 빛무리 두 겹(55ms 동안 부풀었다 사라짐, 매 발사 회전각 랜덤). 전장 궤적은 얇은 Line 에서 **가산 합성 빛줄기(굵은 심+밝은 심지)**로 바꾸고, 총구·명중 지점에 불꽃 스프라이트를 띄운다(`Effects.tracer`/`muzzle`, 다른 플레이어 사격에도 적용).
  - `dom.el` 의 `style` 객체가 `--c` 같은 CSS 변수를 실제로 넣도록 고침(Object.assign → setProperty). 속성 칩·색 팔레트 색이 이제 제대로 나온다(예전엔 빈 칩).
- **왜**: 사용자 요청 — 술래 화면을 IMG_1239 의 DIRECTOR 레이아웃으로, 1인칭 손을 동물 앞발로, 총구 연출을 IMG_1240 처럼.
- **어디**
  - 새 파일: `src/client/tagger/TaggerCam.js`(3D 탑뷰·따라가기·소환 마커·접지 그림자·휠 줌) · `src/client/tagger/spawnSpot.js`(소환 자리 규칙)
  - 삭제: `src/client/tagger/CornerCam.js` (TaggerCam 으로 통합 — 참조 없음)
  - `TaggerView.js`(레이아웃 전면 재작성, 동작·키는 유지) · `TopDownMap.js`(`mini` 모드) · `AnimalModels.js`(뷰모델·앞발·레드도트) · `Weapon.js`(불꽃 두 겹·레드도트 글로우·뷰모델 조명·플래시 시간) · `Effects.js`(빛줄기·총구 불꽃) · `PlayerView.js`/`WorldRenderer.js`(사격 연출 호출) · `App.js`(Tab 안내를 플레이어 화면에만) · `ui/dom.js`(CSS 변수) · `i18n/strings.js`(`tagger.director·inkTitle·minimap·topView·customColor`, hint·camView 문구) · `style.css`(술래 화면 블록 전면 교체)
- **주의**
  - 3D 탑뷰의 소환 클릭은 **pointerup** 에서 확정된다(드래그 지원). 좌표는 `TaggerCam.pickFloor` 가 활성 카메라로 바닥 평면과 교차해 구한다 — 줌·따라가기 어느 쪽이든 같은 함수.
  - 탑뷰 3D 는 40fps 로만 그린다(`RENDER_FPS`). 미니맵은 14fps. 플레이어 화면과 동시에 돌 때 부담을 줄이기 위함.
  - 천장(레이어 1)은 플레이어 카메라만 보므로 탑뷰에서 던전이 다 보인다. 탑뷰에서는 `scene.fog` 를 끈다(카메라가 멀어 안개에 다 잠김).
  - 뷰모델은 이제 조명을 받는다(`Weapon.vmScene` 에 앰비언트·키·림). 새 손·총 메시를 추가하면 `userData.vm` 을 세워 `toViewModelMaterial` 이 건드리지 않게 할 것.
  - `TopDownMap` 의 `this.mini` 는 **불리언**(미니맵 모드)이다. 몬스터 미니 그림 함수는 `monsterMini(id)` 로 이름을 바꿨다(예전 `mini(id)`).
- **main 최신과 통합** (2026-11-26): 그 사이 다른 세션이 올린 보급·증강·UI 키트·그래픽 품질·총 조준/탄흔/빛줄기 커밋을 병합했다.
  - `Effects`: 그쪽 `tracer`(원기둥 두 겹, 내 총은 총구를 따라감)·`bulletHole` 을 그대로 쓰고, 내 `muzzle()`(총구 불꽃 두 겹)만 더했다.
  - `Weapon`: 그쪽 `aimGun`(총신을 조준점으로)·`VIEW_POS`·`muzzleWorld` 위에 내 뷰모델 조명·불꽃 두 겹·레드도트를 얹었다. **레드도트 사이트와 빨간 점은 `aimGun` 의 회전 대상에 포함**(`userData.paws` 는 배열, `userData.sightObj`)시켜야 총과 같이 움직인다.
  - `CornerCam` 은 `TaggerCam` 으로 합치면서 그쪽의 `gfx`(안티앨리어스·픽셀 비율)와 `WorldRenderer` 의 `balance` 인자를 옮겼다. `CornerCam.js` 는 삭제.
  - `style.css`: UI 키트 블록은 그대로 두고 술래 화면 블록만 내 것으로 교체. `.toggle` 은 내 블록에서 정의(키트에 없음).
- **검증** (헤드리스 크로미엄 + swiftshader, 1600×900)
  - **로컬 확인은 서비스 워커를 끄고 해야 한다**(`sw.js` 가 `v/<배포시각>/` 주소로 옛 코드를 계속 준다 — Playwright 는 `new_context(service_workers='block')`). 끄지 않으면 코드를 고쳐도 화면이 그대로여서 "수정이 안 먹는다"고 착각하게 된다.
  - 시바·곰·토끼·삼색고양이 1인칭: 손+총 정지/사격(불꽃·궤적) 스크린샷을 직접 눈으로 확인. 동물별 털색·무늬·소매·발바닥 확인.
  - 술래: 3D 탑뷰(DIRECTOR 전체·왼쪽·오른쪽·미니맵) / 플레이어 카드 → 따라가기 / 그림 → SPAWN → 화면 클릭 소환(잉크 99%, 재소환 칸 생성, 빈 자리 토스트) / 한국어 화면.
  - `pageerror 0`, 4xx·404 0 (모든 실행 — 병합 뒤 다시 촬영).
  - 배포 사이트 `https://dhshlove01-lang.github.io/Ink-Escape/` 에서도 같은 화면 확인(pageerror 0, 4xx 0). Pages 빌드 `built`(커밋 3f2dc83, 66초).
  - 스크린샷: `downloads/ink_escape_ui_hands/` (`live_tagger.png`·`live_player.png` = 실제 배포 사이트) (`player_{동물}_{hands,hands_zoom,fire}.png`, `tagger_director/left_topview/right_director/minimap/follow/placing/spawned/ko.png`).
  - **이 작업 환경에는 node 가 없어 `npm test`·`tools/smoke.cjs` 를 못 돌렸다 — 다음 AI 는 먼저 돌릴 것.** (모듈 로드는 브라우저에서 전부 성공, pageerror 0 이라 문법 오류는 없다.)
- **알려진 다듬을 점**
  - 3D 탑뷰는 맵 전체가 들어오게 맞추면 카메라가 멀어 평면 지도처럼 보인다. 기본 0.82배(휠로 더 당길 수 있음)로 두었고, 그 상태에서도 벽 옆면은 얕게 보인다. 더 입체적으로 보이려면 기본 배율을 0.6 근처로 낮추거나 탑뷰 전용 벽 높이/그림자를 키우면 된다.
  - 앞발은 코드 모델(공·원기둥)이다. 손가락이 총을 감싸 쥐는 모양은 단순화되어 있어, 진짜 GLB 앞발로 바꾸면 더 좋다(다음 할 일 8번).
  - 미니맵은 `TopDownMap` 배경을 그대로 줄여 써서 작은 글씨·디테일은 뭉개진다.
### 2026-11-26 · 밸런스 1차 (사용자 결정 반영)
- **분석**(명중률 60% 가정): 4인 팀 DPS 180, 일반 몬스터(잉크 20, HP 600) 3.3초, 보스 20초, 술래 한 판 총 잉크 1140 = 몬스터 HP 34,200 → 팀이 약 3.2분이면 다 지움. 달리기 무제한(6.5m/s) > 몬스터(4.5m/s), 지우개 즉사(1인 판당 ~7개) → 플레이어 크게 유리로 판단.
- **바꾼 것**: 달리기 기력 `balance.player.stamina`(4초 달리면 바닥, 0.8초 쉬고 5초에 가득, 30% 차야 다시 달림) — `FpsController.updateStamina`, HUD HP 막대 아래 기력 막대(바닥나면 빨강). 지우개 수류탄 일반 몬스터 `grenade.normalPct` 0.6 (`MonsterSystem`). 안 쓰는 `judge.dualRatio`(옛 혼합 속성) 삭제.
- **아직 안 바꾼 것**: 잉크 양·회복, 몬스터 HP/잉크. 기력·지우개 변경만으로 술래 쪽이 꽤 세지므로 실제로 해 보고 조정 (명중률 45% 기준이면 4인 팀 DPS 135, 일반 몬스터 4.4초).
- **검증**: `npm test` 14/14 (지우개 60%·기력 테스트 추가 — `tests/stamina.test.mjs`), smoke 통과, HUD 스크린샷.


### 2026-11-26 · 그래픽카드 팬 소리 줄이기 (그래픽 품질 설정)
- **원인(측정)**: 그리기 호출은 프레임당 ~16번으로 적음. 부담은 픽셀 수 — 1920×1080 을 4배 안티에일리어싱 + 조명 9개를 모든 픽셀에서 계산 + 큰 빛무리 스프라이트 겹침. 게다가 창이 뒤에 있어도 60번, 로비도 60번, "고성능 GPU 우선".
- **해결**: `src/config/graphics.js` (낮음/보통/높음: 그리는 최대 가로 px 1100/1600/전체, fps 45/60/60, 실제 빛 주는 횃불 2/3/4, 안티에일리어싱 끔/켬/켬), `src/client/render/GraphicsSettings.js` (`gfx` — 저장·변경 알림·`pixelRatio(w)`·`frameInterval(cap)`). 기본 보통. 창이 포커스를 잃으면 초당 15번, 로비·결과 3D 무대는 초당 30번(`MENU_FPS`). `powerPreference: high-performance` 제거. 시작 화면·로비 위 "그래픽 낮음|보통|높음" (`gfxPicker`). 해상도는 바로, 안티에일리어싱·횃불 빛 수는 다음 판부터.
- **어디**: PlayerView·CornerCam·CharacterStage(resize 에서 setPixelRatio, 렌더러 옵션), App.loop·CharacterStage tick(빈도), SceneBuilder(TORCH_LIGHTS).
- **검증**: 1920×1080 에서 플레이어 캔버스 낮음 1100×618 / 보통 1600×900 / 높음 1920×1080, 로비 무대 정상, pageerror 0, `npm test` 12/12, smoke 통과.


### 2026-11-26 · 로비 개선 · UI 키트 14종 적용 · 총 궤적/총알 자국 · 탈출문 다듬기
- **UI 키트** (`inkescape9ui14.zip` → 원본 `assets/source/ui14/`): `tools/process_ui_kit.py` 로 #00FF00 배경 제거(가장자리에서 이어진 초록만 지움 → 12번 초록 체크는 남음), 상태 스트립은 README 좌표로 잘라 `assets/ui/kit/*.webp`. `config/assets.js` 의 `kit.*` 가 모두 불러와지면 `main.js` 가 `--kit-*` 변수 + body `art-kit` → `style.css` 맨 끝 블록이 9-slice(border-image)로 버튼(빨강/검정/누름·올림)·비활성·나가기(X)·역할/시간 칩(고른 것 노랑)·큰 판(시작/로비)·캐릭터 카드·입력칸(공책)·팝업(빨간 띠)·경고 알림에 씌움. 방장 왕관·READY 체크도 키트 그림(`icon()`), 없으면 이모지. 토글·슬라이더·탭바·리본은 만들어 두기만 함(아직 쓰는 곳 없음).
- **로비 배치**: 참가자 한 줄(얼굴·이름·왕관·역할 칩·READY·핑), 역할 3개·시간 3개 한 줄, 노란 테두리 outline→border(잘림 해결), 오른쪽 스크롤 없음(5명도 1366×768 에 들어감). 혼자 테스트는 역할 칩이 "술래 + 플레이어".
- **로비 배경 = 맵 테마**: `src/config/themes.js` (THEMES·MAP_THEME·themeFor). 전장(`SceneBuilder`)과 로비(`CharacterStage.setTheme` → `buildThemeRoom`: 칸 크기 돌벽·기둥·게임과 같은 벽 횃불·천·크레용 원·낙서)가 같은 테마. 서버 `Lobby.settings.mapId`('dungeon') → 로비가 받아 배경, 경기도 이 맵. 맵 고르기를 만들면 mapId 만 바꾸면 됨.
- **로비 딴짓**: `CharacterStage` — 몇 초마다 인사(꾸벅)·두리번·기지개·깡총·한 바퀴·갸우뚱 (`pickAct`·`actPose`). 술래(역할 술래 또는 악마)는 숙여서 연필로 단상 위에 빨간 크레용 낙서(별·하트·나선·스마일·지그재그, `makeDoodlePlane`), 끝나면 서서히 지워짐. 악마 모델은 원래 연필을 들고 있어 따로 안 붙임.
- **술래 악마 얼굴**: 2D 초상화가 뿔 색으로 머리를 칠하고 눈이 배와 같은 색이라 얼굴이 안 보였음 → `drawDevilFace`(까만 머리·빨간 뿔/귀·흰 눈+빨간 눈동자·송곳니 웃음).
- **총**: 궤적이 70ms 동안 전장에 고정돼 화면을 돌리면 총구에서 밀려 보였음 → 내 총알 궤적은 사라질 때까지 매 프레임 지금 총구에서 시작(`Effects.tracer(follow)`, `Weapon.muzzleWorld`). GLB 총이 22° 비스듬해 총신과 총알 선이 어긋남 → `Weapon.aimGun`(꼭짓점 주성분 축이 화면 가운데 15m 점을 향하게, 손도 같이). 반동은 위로 덜·뒤로 더. 궤적은 원기둥 두 겹(심+빛)으로 굵게, 내 총알은 화면에서 일정한 굵기. **벽·기둥·바닥·천장 총알 자국** 5초(`balance.gun.holeSec`·`holeMax`, `Effects.bulletHole`, 면 판단 `player/surface.js`, 남의 총알도). 문에는 안 남김.
- **탈출문**: 열쇠구멍이 자물쇠 앞면과 같은 면이라 깜빡여 깨져 보였음 → 튀어나온 쇠판 + 한 덩어리 열쇠구멍 모양. 문 옆 배너가 문틀 기둥에 가려짐 → 바깥(hw+2.05)으로. 문 근처 4칸엔 횃불을 안 달고(`maps.js nearDoor`), 랜덤 배너는 뒤가 진짜 벽·문 8m 밖·횃불/다른 배너와 안 겹칠 때만(`DungeonKit.bannerFits`).
- **검증**: 헤드리스 크로뮴 스크린샷 — 총(궤적 정렬·화면 돌린 뒤·벽 자국 가까이), 로비 1명/5명(1366·1475, 스크롤 0), 딴짓 자세·낙서, 악마 얼굴, 문 3곳(자물쇠·배너), 시작 화면·코드 팝업·조작법 팝업·술래 화면(키트). pageerror 0, `npm test` 12/12, smoke 통과.


### 2026-11-26 · 옛 화면 절대 안 뜨게 (자동 새로고침)
- **문제**: GitHub Pages 는 파일을 10분 캐시(`max-age=600`) → 배포 직후 옛 화면. 게다가 크롬은 한 번 받은 CSS·JS 를 메모리 캐시에 두고 F5 에도 재사용(서비스 워커보다 앞단)해서 서비스 워커만으로는 부족했음.
- **해결**:
  1. `sw.js` (서비스 워커): 이 사이트 파일은 매번 서버에 확인(`cache: 'no-cache'`, 안 바뀌면 304). `v/<배포시각>/…` 주소를 진짜 파일로 연결(응답을 `new Response` 로 감싸 모듈 기준 주소가 v/… 로 남음 → 안쪽 import 도 전부 v/…).
  2. `index.html` 로더: 배포 시각 = `document.lastModified`(GitHub Pages 는 배포마다 모든 파일 Last-Modified 를 배포 시각으로). `style.css`·`src/main.js` 를 `v/<시각>/` 로 불러 배포마다 주소가 새로움. 서비스 워커를 못 쓰면 `?v=<시각>`. `window.BUILD_STAMP`.
  3. `src/client/UpdateWatcher.js`: 1분마다·창으로 돌아올 때 `index.html` HEAD 의 Last-Modified 가 BUILD_STAMP 보다 새로우면 'update'.
  4. `App.onUpdate`: 시작 화면이면 즉시 새로고침, 방·경기 중이면 알림(`common.updateReady`) 후 시작 화면으로 돌아갈 때 새로고침. `ensureLatest()`: 방 만들기·참가·혼자 테스트 직전에 한 번 더 확인 → 새 버전이면 들어가지 않고 새로고침.
- **주의**: `index.html` 에 `<script type="module" src="src/main.js">`·`style.css` 링크를 다시 넣지 말 것(로더가 넣음). `sw.js` 는 되도록 고치지 않음. 그림·모델(assets/)은 주소가 안 바뀌니 바꿀 땐 새 파일 이름 권장.
- **검증**: GitHub Pages 처럼 `max-age=600` 주는 로컬 서버로 — 배포 흉내(css·js·index.html 변경) 후 시작 화면 자동 새로고침 → 새 CSS·새 문구 적용, F5 도 새 파일, 로비에선 알림만·나가면 새로고침, 혼자 테스트 누를 때 새 버전이면 새로고침. 첫 방문 0.4~0.5초. `npm test` 12/12, smoke 통과, pageerror 0.

### 2026-11-26 · 맵 비주얼 업그레이드 + 탈출문(아치·철창·X사슬·자물쇠) 연출
- **무엇을** (사용자가 보낸 참고 이미지 `IMG_1240`(1인칭)·`IMG_1239`(탑뷰) 분위기에 맞춤)
  - **던전 비주얼**: 벽·바닥·기둥에 노멀맵(텍스처 밝기로 소벨 생성)을 입혀 횃불 빛에 돌 요철이 살아나게 함. 벽 윗면 캡(어두운 무늬돌)·걸레받이·굵은 검은 잉크 외곽선(BackSide 확대 인스턴스) 추가. 기둥에 머리·받침. 천장은 기존 레이어 1 방식 유지. 안개 `Fog(0x0a0712, 11, 64)` + 헤미스피어 1.05 + 차가운 림 디렉션이 + 따뜻한 보조광.
  - **횃불**: 쇠 받침(판·비스듬한 손잡이·잔) + 불꽃 스프라이트 + 큰 빛무리 스프라이트(가산). 빛은 기존처럼 카메라에서 가까운 4개만(`TORCH_LIGHTS`), 세기 46.
  - **소품**: 나무통(라테)·쇠테·나무상자·잔돌·보라 배너(분필 왕관)·벽 사슬을 고정 시드로 배치, 인스턴스 메시로 그림. 중앙 홀 바닥에 큰 빨간 크레용 원.
  - **탈출문**(`src/client/render/EscapeGate.js` 새 파일): 석재 아치(쐐기돌 9개·문틀·기둥·받침·띠) + 철창 양문(문틀 경첩, **안쪽으로** 열림) + **X자 사슬 4가닥**(링크 인스턴스, 늘어짐 계산) + **중앙 자물쇠**(어두운 쇠 몸통·붉은 네온 테두리 라인·열쇠구멍·리벳·걸쇠 반원·크레용 광채 스프라이트) + 문 너머 탈출구 빛(문 모양 그라데이션 스프라이트·바닥 빛) + 통로 끝 벽.
  - **열림 연출**(총 2.9초): ① 자물쇠가 확 번쩍이며 문이 덜컹 ② 걸쇠가 튀어나가고 자물쇠가 회전하며 낙하·페이드 ③ 사슬이 팽팽→늘어짐→낙하·페이드 ④ 철창 두 짝이 easeInOut 으로 안쪽으로 열리며 ⑤ 탈출구 빛이 차오름. 이미 열린 뒤 화면이 만들어지면(늦은 접속·화면 전환) `open(i, true)` 로 연출 없이 열린 상태.
  - **술래 탑뷰**(`TopDownMap`): 배경을 다시 그림 — 2×2 석판 바닥·벽 돌블록(윗면 하이라이트+홈)·벽 밑 그늘·네모 기둥머리·문 입구 통로/문틀. 매 프레임 횃불 빛무리(따뜻한 주황, 플리커)·소품 실루엣(`planProps` 공유)·문 3곳(철창 → 공개 시 붉은 광채+X사슬+자물쇠 → 열림 시 밝은 탈출구 빛)·가장자리 비네트.
- **왜**: 사용자 요청 — 참고 이미지 수준으로 맵과 탈출문/자물쇠/열림 연출 업그레이드.
- **어디**: `src/client/render/DungeonKit.js`(새로: 텍스처·노멀맵·재질·소품 배치·횃불·문양) · `src/client/render/EscapeGate.js`(새로) · `src/client/player/SceneBuilder.js`(재작성 — 기존 천장 레이어·조명 4개 풀·낙서 배치 로직 유지) · `src/client/render/WorldRenderer.js`(`openDoor(i, true)` 인자) · `src/client/tagger/TopDownMap.js`(배경·문·횃불·소품).
- **주의**
  - 서버 판정은 그대로다: `ClockSystem` 이 `EV.DOOR_OPEN` 을 쏘고 `GameSession.setDoorOpen` → `WorldRenderer` → `buildScene.openDoor`. **문이 서버에서 열리는 시점과 화면 연출(2.9초)은 별개** → 연출 중에도 플레이어는 통과할 수 있다. 판이 끝나는 순간이라 실제로는 거의 문제되지 않지만, 필요하면 `SWING_START/SWING_TIME` 을 줄이면 된다.
  - 조명 개수 고정 원칙 유지: 문 쪽 빛은 `doorLight`(자물쇠·붉은 광채)와 `exitLight`(탈출구) **두 개만** 만들어 예고/열린 문으로 옮겨 단다. `EscapeGate` 는 빛을 직접 만들지 않고 `lockLevel`·`exitLevel`·`lockPos()`·`exitPos()` 만 제공한다.
  - 천장(레이어 1) 때문에 **빛기둥은 문 안쪽(높이 14m)에만** 두어 문 너머로 보이게 했다.
  - 술래 탑뷰는 2D 캔버스라 소품 위치를 `DungeonKit.planProps()` 로 3D 와 공유한다. 소품을 늘리려면 이 함수만 고치면 양쪽이 맞는다.
- **검증** (헤드리스 크로미엄 + swiftshader, 1280×780)
  - 1인칭 닫힌 문(10m/5.5m/비스듬) · 중앙 홀 전경 · 술래 탑뷰(닫힘/공개) · 열림 연출 0.3s/1.0s/1.9s/2.8s/3.9s · 술래 탑뷰(열림)까지 스크린샷 촬영 후 직접 눈으로 확인. `pageerror 0`, 4xx 0.
  - 스크린샷: `downloads/ink_escape_map_gate/final_*.png`.
  - **이 작업 환경에는 node 가 없어 `npm test`·`tools/smoke.cjs` 를 못 돌렸다 — 다음 AI 는 먼저 돌릴 것.** (모듈 로드는 브라우저에서 전부 성공했고 pageerror 0 이라 문법 오류는 없다.)
- **알려진 다듬을 점**: 자물쇠가 가까이서 보면 붉은 판처럼 보인다(원거리 실루엣 위주). 천장이 매우 어두워 올려다보면 거의 검정.

### 2026-11-26 · 시작 화면 소개 문구 5개 무작위
- **무엇을**: 로고 아래 소개 문구를 유저 친화 문구 5개(`title.sub1`~`sub5`, ko·en) 중 하나로, 시작 화면에 들어올 때마다 무작위. 언어를 바꿔도 같은 번호 유지.
- **어디**: `screens.js` (`SUB_COUNT`, `TitleView.subNo`), `strings.js` (옛 `title.sub` 삭제).
- **검증**: 브라우저 12번 열어 ko/en 5개 모두 나옴, pageerror 0, `npm test` 12/12.


### 2026-11-26 · 시작 화면 정리 (팝업 2개)
- **무엇을**: 위쪽 동물 얼굴 줄·"닉네임" 흰 글씨 제거 → 전체 배치를 위로. 닉네임 칸은 방 만들기와 같은 주아 글씨·가운데 정렬. 방 코드 칸+참가 버튼 → 빨간 긴 **참가하기** 버튼 하나, 누르면 가운데 팝업(방 코드 칸: 큰 글씨·가운데, 취소/참가). 아래로 펴지던 조작법 → 잘 보이는 **🎮 조작법** 버튼 + 가운데 팝업(플레이어/술래/혼자 테스트 칸, 문장을 ' · ' 로 나눠 줄 목록).
- **왜**: 사용자 요청 (닉네임 두 번 표시, 조작법이 잘 안 보임).
- **어디**: `src/client/ui/screens.js` (`modalBox` 공용 팝업 — 배경 클릭·Esc 로 닫힘, `TitleView.build`), `style.css` (`.title-input`·`.code-input`·`.modal-*`·`.howto-btn`·`.howto-sec`, 빈 `.title-status` 는 숨김), `strings.js` (`title.joinRoom`·`title.joinTitle`·`common.cancel`·`common.ok`, ko·en).
- **검증**: 헤드리스 크로뮴 ko/en 스크린샷(시작 화면·조작법 팝업·코드 팝업), pageerror 0, `npm test` 12/12, smoke 통과.


### 2026-11-26 · 속성을 색과 분리(C안) · 플레이어 따라가기 카메라 · 천장 뚫림 방지
- **C안**: 속성은 술래가 고름 — 술래 화면에 `속성: — 기본 · 🛡 방어 · 🔥 화염 · ❄ 빙결 · ⚡ 번개 · ☠ 독` (숫자키 0~5). 색(컬러 피커)은 꾸미기만. `StatCalculator.attributesFrom(opt.attr)`, 소환 메시지에 `attr`, 방장 `SpawnSystem` 이 검사. 기본(속성 없음)은 효과 없음·종이색 오라. (획의 `c` 는 이제 칠한 칸 표시용일 뿐)
- **따라가기 카메라**: 술래 화면 아래 플레이어 카드가 버튼 → 누르면 그 플레이어 머리 위(벽 위 6m)·뒤 5m 에서 따라가며 내려다봄, 보는 카드는 노란 테두리. (`CornerCam.followSpot`, `TaggerView.setView`)
- **천장 뚫림 방지**: `balance.monster.maxHeight` 5.4m(꼭대기 한계), 큰 비행 몬스터는 `flyY` 를 낮춰(최저 0.6m) 꼭대기가 한계 아래로. 화면에서도 흔들림·등장 연출 중 그림 꼭대기·아이콘·HP 막대를 천장 아래로 잡음 (`MonsterRenderer` CEIL).
- **검증**: `npm test` 12/12 (속성 선택·키 한계 테스트 추가), 스크린샷(속성 버튼·빙결 보스·따라가기 카메라·천장 아래 보스), smoke 통과.

### 2026-11-26 · 1인칭 손·총 위로 낙서가 덮이던 버그, 총구 불꽃 위치, 낙서 위치, 천장
- **손·총**: 깊이 검사 없이 그리면 깊이도 안 써서 나중의 반투명 낙서가 덮었다 → 손·총을 별도 장면(`Weapon.vmScene`/`vmCam`, 카메라 기준 좌표)으로 빼서 전장 다음에 깊이만 지우고 그린다(`PlayerView.update`).
- **총구**: `ModelLibrary` 가 `tip: '-z'` 인 모델에서 가장 앞쪽 점들의 평균을 `userData.tip` 으로 저장 → `Weapon.placeFlash` 가 매 프레임 그 자리에 불꽃, 총알 궤적도 거기서 시작(카메라 행렬로 전장 좌표 변환).
- **벽 낙서**: 가운데만 검사하던 것을 낙서 폭 전체 + 여유 30cm 뒤가 진짜 벽(`TILE.WALL`)일 때만 → 모서리 밖·통로·탈출 문(닫힌 문은 solid 라 걸렸음)에 안 붙음. 바닥 낙서도 네 귀퉁이가 바닥일 때만.
- **천장**: 벽 높이(7m)에 천장, 레이어 1 → 플레이어 카메라만 봄(술래 구석 카메라는 벽 위에서 보므로 안 보임). 몬스터 키 상한 `balance.monster.maxHeight` 6.4m(비행이면 3m 빼고) — 보스·초대형이 천장을 뚫지 않게.
- **검증**: 스크린샷(바닥 내려다보며 사격, 천장, 탈출 문 앞, 술래 카메라), `npm test` 12/12, smoke 통과.

### 2026-11-26 · 소환 순서 변경 + 컬러 피커 + HP·보스 바 틀 맞춤
- **소환 순서**: 그림 → SPAWN(Enter) → "지도 클릭!" 상태(지도 빨간 테두리·안내) → 탑뷰/3D 구석 카메라 클릭 = 그 자리 소환. 재소환 칸도 같은 방식. Esc·우클릭 취소, 잘못된 자리면 안내 후 계속 대기. (`TaggerView.beginPlace / onPick / cancelPlace`)
- **컬러 피커**: 5색 버튼 → 채도·밝기 네모 + 색상 막대(`src/client/tagger/ColorPicker.js`), 옆에 "속성 → 아이콘 이름". 1~5 키는 기본 색. 획에 실제 색 `rgb` 저장(`DrawingPad`), 그림에도 그 색 그대로(`PaperCutout`).
- **속성 판정**: `attributes.nearestPaletteIndex` — 채도 22% 미만 또는 밝기 25% 미만은 검정(방어), 나머지는 색상(무지개 위치)이 가장 가까운 기본 색. 처음엔 Lab 거리로 했으나 진한 파랑이 보라로 나와서 색상 기준으로 바꿈. 방장은 `sanitizeStrokes` 에서 rgb 로 속성을 다시 계산(조작 방지, 테스트 있음).
- **HP·보스 바**: 채움이 틀 밖으로 나오던 문제 → 틀 안쪽 빈칸을 픽셀로 재서 border-image 로 양 끝 장식은 그대로, 가운데만 늘임 (`style.css` art 블록).
- **레이아웃**: 피커 때문에 오른쪽이 화면 밖으로 넘치던 것 → 도화지가 남는 공간에 맞춰 정사각형으로 줄어듦(container query).
- **검증**: `npm test` 12/12, 헤드리스로 피커 클릭 → 마우스로 그리기 → SPAWN → 지도 클릭 → 파랑 몬스터 소환, HUD 바 스크린샷, pageerror 0.

### 2026-11-26 · 성능(팬·프레임 드랍) + 횃불 벽에 붙이기
- **원인**: 실시간 조명 13개(횃불 9·문 3·소환 원마다 추가) → 모든 픽셀이 매번 13개 계산. 소환 때 조명 수가 바뀌어 셰이더 재컴파일(순간 끊김). 프레임 제한 없음(144Hz 모니터면 초당 144번). 해상도 배율 1.5.
- **고침**: 조명 6개 고정(반구광 1 + 횃불 빛 4개를 카메라에서 가까운 횃불로 매 프레임 옮김 + 문 빛 1개), 소환 원 조명 삭제(빨간 바닥이 대신), 60fps 제한(App 루프·로비 3D), 해상도 배율 1.
- **횃불**: 방 위·아래 벽 가운데가 통로 구멍이면 옆 실제 벽 칸으로 옮겨 18개, 받침판+비스듬한 손잡이+불꽃으로 벽에 붙임.
- **어디**: `SceneBuilder`(torch pool·doorLight), `WorldRenderer.update`(카메라 위치 전달), `MonsterRenderer`(조명 삭제), `maps.js` 횃불 위치, `App.loop`, `CharacterStage` tick, 각 렌더러 `setPixelRatio(1)`.
- **검증**: 조명 6개 확인, 횃불 스크린샷, `npm test` 11/11, smoke 통과. (스모크는 브라우저 언어가 영어라 버튼을 글씨 대신 클래스로 찾도록 수정)

### 2026-11-26 · 한국어/영어 언어 선택
- **무엇을**: 번역 사전 `src/shared/i18n/strings.js`(ko·en, 약 260 키) + `src/client/i18n.js`(t·tr·setLang·onLangChange, 이 브라우저에 기억, 첫 실행은 브라우저 언어). 시작 화면·로비 오른쪽 위에 `한국어 | English` 버튼. 언어를 바꾸면 시작 화면·로비가 그 자리에서 다시 그려짐(입력한 이름·코드 유지). 경기 화면은 시작할 때의 언어.
- **방장 서버 문장 → 키**: 로비 오류, 소환 실패 사유(StatCalculator·SpawnSystem), 경기 결과 사유(Match·core·GameServer), 결과 정산·뱃지(results.js)가 `{ key, params }` 를 보낸다 → 참가자마다 자기 언어로 보임. 맵·문 이름, 속성·색·특성·캐릭터 이름도 키로.
- **주의(겪은 버그)**: 받은 메시지 변수 이름이 `msg` 인 파일(SpawnSystem·GameServer)에선 번역 함수를 `say` 로 바꿔 씀. 화면에서도 지역 변수 `t` 가 번역 함수를 가려서 이름을 바꿈.
- **검증**: `npm test` 11/11, 헤드리스로 영어 시작·로비(3D 이름표 포함)·술래 화면, 한국어로 다시 전환, pageerror 0.

### 2026-11-26 · 상업용 폰트 저장·적용
- **무엇을**: 주아·Luckiest Guy·Pretendard·개구 woff2 를 `assets/fonts/` 에 넣고(라이선스 포함, 5.5MB 이지만 글자 범위별 조각이라 필요한 것만 내려받음) 구글 폰트 서버 링크 제거. CSS 토큰 `--font-display/num/body/hand`, 버튼·토글은 주아, 타이머·HP·탄약·SPAWN·READY·점수는 Luckiest Guy, 캔버스 이름표도 주아. 시작 전에 `document.fonts.load` 로 준비.
- **왜**: 사용자 요청 — 상업용 가능한 폰트, Steam(오프라인) 대비.
- **어디**: `assets/fonts/`(fonts.css, README.md), `index.html`, `style.css` 토큰, `main.js`, `CharacterStage.js`·`RemotePlayers.js` 캔버스 글씨, `CLAUDE.md` 규칙.
- **검증**: 헤드리스 스크린샷(시작·HUD) 폰트 적용 확인, pageerror·404 0.

### 2026-11-26 · 폴가이즈 스타일 3D 대기실 · 결과 화면 + 캐릭터 5종 GLB
- **무엇을**
  - **3D 로비 대기실**: 던전 무대(돌바닥·벽 낙서·횃불 2개)에 캐릭터마다 단상 하나. 캐릭터가 숨쉬고(스쿼시·스트레치) 좌우로 흔들리고 가끔 깡총 뛴다. 머리 위 이름표(캔버스→스프라이트)에 이름·역할·READY, 내 캐릭터는 노란 링+이름표 테두리. 카메라는 인원수에 맞춰 자동 프레이밍(1~5명), 아주 느린 흔들림.
  - **캐릭터 선택 5종**: `ANIMALS` 에 `devil`(술래 악마) 추가 → 시바·곰·토끼·삼색고양이·술래 악마. 임시(코드) 모델에도 악마(검은 털·빨간 뿔·날개·꼬리·빨간 눈)를 그린다. `drawAnimalFace` 도 뿔/빨간 눈 처리.
  - **READY**: 로비에서 `READY` 버튼 → 서버 `Lobby.setReady` → 로비 상태(`ready`) → 3D 이름표에 `READY` 배지 + 참가자 카드 초록 표시 + 방장 화면에 `n/m READY`(전원이면 시작 버튼에 초록 글로우). **표시만** 하고 방장 시작을 막지는 않는다(기존 동작 유지).
  - **결과 화면**: 화면 전체가 3D 무대 — 가운데 단상에 내 캐릭터가 서서 천천히 돌고 깡총 뛴다(스포트라이트·금색 링). 왼쪽 = 실제 판 기록 기반 뱃지(최다 처치·보스 막타·탈출 성공·팀원 부활·지우개 명중·끝까지 생존), 오른쪽 = 내 점수 정산(생존 시간·몬스터 처치·보스 처치·부활·기여·탈출 보너스·총점) + 전체 점수 순위, 아래 = `로비로 돌아가기`(끊겼으면 `시작 화면으로`).
  - **캐릭터 5종 GLB 적용**: `assets/models/{shiba,bear,rabbit,cat,devil}.glb` — 3D 대기실·결과 화면·인게임 다른 플레이어 몸에 모두 적용(몸에는 총도 함께 든다). GLB 가 없거나 늦게 오면 임시 모델로 그리고 도착하면 그 자리에서 바꿔 끼운다.
- **왜**: 사용자 요청 — 폴가이즈 스타일 대기실/결과 화면, 캐릭터 5종 GLB 적용.
- **어디**
  - `src/client/ui/CharacterStage.js`(새로): 무대(바닥·벽·낙서·횃불·단상·스포트라이트) + 캐릭터 배치/애니메이션 + 이름표 스프라이트. `setCharacters(list, { me, ownerId, solo })`.
  - `src/client/ui/screens.js`: `LobbyView` 를 "DOM 한 번 만들고 값만 갱신"으로 재작성(3D 화면이 매 렌더마다 새로 만들어지지 않게), `ResultView` 재작성. `pause/resume/destroy` 로 경기 중에는 3D 를 멈춘다.
  - `src/client/App.js`: `showTitle` 에서 `lobby.destroy()`, 결과→로비 복귀 시 `lobby.resume()`.
  - `src/shared/protocol.js`: `MSG.READY`, `ANIMALS`+`devil`, `ANIMAL_NAMES.devil`.
  - `src/server/Lobby.js`(`setReady`·`allReady`·`taggerAnimal`), `GameServer.js`(READY 처리), `entities.js`(통계 필드·술래 animal), `Match.js`(`finish` 에 생존 시간·부활·지우개 처치·보스 막타·점수·뱃지 넣기, `damageMonster` 가 보스 막타/지우개 처치 기록), `systems/MonsterSystem.js`·`systems/core.js`(생존 시간·부활 횟수·탈출 시각·지우개 표시).
  - `src/shared/results.js`(새로): 뱃지·점수 정산 — **서버가 한 번 계산**해서 모든 참가자가 같은 숫자를 본다. 가중치는 `src/config/balance.js` 의 `score`.
  - `src/config/models.js`(캐릭터 5줄, `rotateY:0` — 원본이 이미 -Z 를 봄, `anchor:'bottom'`), `ModelLibrary.js`(`anchor:'bottom'` 지원), `AnimalModels.js`(`devil` 외형·`createCharacterModel`·인게임 몸에 GLB+총, `rifleMesh`).
  - `style.css`: 로비 그리드(`.lobby-main`/`.lobby-stage`/`.stage-hint`/READY), 결과 오버레이(`.result-stage`/`.result-panel`/`.badges`/`.score-card`/`.rank-list`).
- **주의**: 3D 캐릭터는 원본이 -Z 를 보므로 무대(카메라 +Z)에서는 `bodyHolder.rotation.y = Math.PI` 로 돌려 세운다. 모델 교체 시 `rotateY` 를 먼저 확인할 것(프로브: `.work/probe/glb.html` 방식 — 카메라를 +Z/−Z 에 두고 앞뒤 확인).
- **검증**: 헤드리스 크로미엄으로 타이틀 → 로비(가짜 5인 상태로 5종 캐릭터·READY·이름표) → 혼자 테스트 경기(1인칭·술래 탑뷰·구석 카메라) → 결과(승리·내 점수·뱃지·순위) → 로비 복귀까지 확인. `pageerror 0`, 404 0. 스크린샷: `.work/probe/ink_shots/`. **이 작업 환경에는 node 가 없어 `npm test`·`tools/smoke.cjs` 는 못 돌렸다 — 다음 AI 는 반드시 먼저 돌릴 것.**
- **남은 것**: 인게임 몸의 총이 살짝 파묻힘(원거리 무해), PeerJS 실서버 2~5인 로비는 사용자 PC 에서 확인 필요, 1인칭 앞발은 아직 임시.
- **푸시 상태**: (해결됨) 처음엔 Pickle 쪽 GitHub 연결이 읽기 전용이라 막혔으나, 사용자가 권한을 열어 `9636181`·`41f6810` 이 main 에 푸시됨. 다른 세션(Claude)이 pull 해서 `npm test` 11/11·`tools/smoke.cjs` 통과·3D 로비와 게임 속 캐릭터 GLB 를 스크린샷으로 확인 (2026-11-26).
- **참고**: 방을 나가는 중(`App.quitting`)에 늦게 도착한 `GAME_OVER` 는 버렸다(종료 직후 결과 화면이 떴다가 사라지는 문제).

### 2026-11-26 · 맵·이펙트·UI 이미지 29장 적용
- **무엇을**: 사용자가 이미지 AI 로 뽑은 키트(원본 `assets/source/kit/`)를 게임에 적용.
  - 맵: 벽·바닥·기둥 텍스처, 방마다 벽(통로 구멍 제외)·바닥에 분필/빨간 낙서 데칼 (고정 시드라 모두 같은 자리).
  - 이펙트: 명중 불꽃·지우개 수류탄(날아가는 그림)·지우개 폭발·총구 불꽃·소환 원(일반=투명, 보스=검은 배경 가산 합성)+반투명 빨간 바닥·속성별 원거리 탄 스프라이트.
  - UI: 로고·던전 시작 배경, 동물 얼굴(로비·HUD·술래 패널·탑뷰), 속성·특성 아이콘(미리보기 칩·보스 바·몬스터 머리 위), SPAWN 버튼, HP·보스 바 틀, 연필 잉크(심 쪽부터 줄어듦), 조준점, 공책 종이 도화지.
- **어디**: `tools/process_assets.py`(초록 배경 크로마키·번짐 제거·시트 자르기, 검은 배경은 그대로), `src/config/assets.js`(이미지 목록), `src/client/render/Images.js`(불러오기 창구: img/url/texture), `main.js`(시작 전 최대 4초 대기, CSS 는 `--img-*` 변수 + `art-*` 클래스), `SceneBuilder.addDecals`, `Effects.vfxSprite`, `MonsterRenderer`(소환 원·탄·아이콘), `Weapon`(총구), `AnimalModels.drawAnimalFace`, `ui/dom.icon()`, `DrawingPad.render`, `style.css` 맨 아래 art 블록.
- **원칙**: 이미지를 못 불러오면 전부 예전 코드 그리기로 대체된다.
- **주의**: CSS 토큰 `--pencil`(연필 노란색)과 이름이 겹치지 않게 이미지 변수는 `--img-` 접두어.
- **제외**: 탈출문·횃불·술통 상자 이미지(회색 배경 사물) — 3D 로 만들어 쓸 예정.
- **검증**: `npm test` 11/11, `tools/smoke.cjs` 통과, 헤드리스 스크린샷(시작·로비·술래·플레이어·보스·소환 원) pageerror 0.

### 2026-11-26 · 총 3D 모델(GLB) 적용
- **무엇을**: 사용자가 Stable Fast 3D(Hugging Face, 설정 Triangle·정점 5000·텍스처 2048)로 뽑은 총을 1인칭 총과 다른 플레이어 손의 총에 적용.
- **어디**: `assets/models/gun.glb`, `vendor/addons/`(three 0.160.0 GLTFLoader), `src/config/models.js`(모델별 회전·크기·재질 보정 표), `src/client/render/ModelLibrary.js`(불러오기·정규화·복제·늦게 오면 바꿔 끼우기), `AnimalModels.createGunMesh(decorate)`·`setModelLibrary`, `main.js`(시작 시 불러오기).
- **보정**: SF3D 텍스처가 밝은 회색으로 구워져 나와서, 불러올 때 무채색 픽셀만 0.3배로 어둡게(보라·노랑·빨강 유지), 금속성 0. 원본 총구가 +X 라 Y 축 90° 회전.
- **검증**: `npm test` 11/11, `tools/smoke.cjs` 통과, 헤드리스 스크린샷으로 1인칭 총·동물 손의 총 확인.
- **참고**: 2D 배경 지우기(누끼)는 사용자가 결과가 나쁘다고 해서 중단·삭제함. 원본 컨셉 이미지는 `assets/source/` 에 있음.

### 2026-11-26 · 술래 화면 3D 구석 카메라
- **무엇을**: 술래 왼쪽 화면 양쪽 ◀ ▶ 화살표(또는 ← → 키)로 `탑뷰 지도 → 플레이어1 구석 카메라 → 플레이어2 …` 를 넘긴다. 구석 카메라는 그 플레이어가 있는 방의 가장 먼 구석 위(벽 위 18m)에서 실제 3D 전장을 내려다보고, 플레이어가 움직이면 부드럽게 따라간다. 따라가는 플레이어 머리 위에 노란 화살표. 3D 화면에서도 바닥을 클릭하면 소환 위치가 골라지고(초록/빨강 원), 플레이어 주변 8m 금지 원이 보인다. 오른쪽 도화지는 그대로라 그리던 그림을 계속 그릴 수 있다.
- **왜**: 사용자 요청 — 탑뷰 말고 실제 플레이 화면도 보며 그리기.
- **어디**: `src/client/render/WorldRenderer.js`(새로: 맵·몬스터·플레이어·연출 묶음, PlayerView 에서 분리 → 1인칭과 술래 카메라가 같이 씀), `src/client/tagger/CornerCam.js`(새로), `TaggerView.setView / update`, `GameMap.rooms / roomAt()`, `RemotePlayers({ skipId })`, `style.css`(.view-arrow, .view-label, .cornercam).
- **검증**: `npm test` 11/11, `tools/smoke.cjs` 통과, 헤드리스 스크린샷으로 구석 카메라·3D 클릭 소환·화면 전환·플레이어 화면(리팩터 후) pageerror 0 확인.
- **참고**: 3D 구석 카메라는 처음 켤 때 만든다(탑뷰만 쓰면 3D 를 안 그림). 술래 카메라는 소리를 내지 않는다(혼자 테스트에서 소리 겹침 방지).
- **저장소 이름 변경**: 사용자가 `asymmetric-drawing-fps` → `Ink-Escape` 로 바꿈 (공개 전환됨, Pages 는 아직 꺼짐).

### 2026-11-26 · v0.1 첫 프로토타입
- **무엇을**: 기획안 v1.1 기준 브라우저 멀티플레이 프로토타입 전체.
  - 판정(`src/shared/judge/`): 자체 래스터라이저(PC마다 같은 결과) → 칠한 면적 색 집계(검정 0.6배, 2위가 55% 이상이면 반반) + 반경 그래프 기반 형태 감지(날개·가시·촉수).
  - 방장 서버(`src/server/`): 로비(먼저 누른 사람 우선), 경기 시스템 10개, 명령 처리기 표.
  - 클라이언트(`src/client/`): 플레이어 3D(three.js, 종이 인형 빌보드, 동물 모델은 공 조합 임시), 술래 2분할, 시작/로비/결과.
  - 통신(`src/net/`): `Link` 인터페이스, MemoryLink(방장 본인·혼자 테스트), PeerJS(WebRTC).
- **왜**: 사용자 요청 — 웹 링크로 PC끼리 플레이 가능, SOLID 구조, GitHub Pages 배포.
- **검증**: `npm test` 11/11 통과. 헤드리스 크로뮴 혼자 테스트(소환·사격·pageerror 0). 로컬 PeerJS 서버로 브라우저 3개(술래 1 + 플레이어 2) 접속 → 역할 배정, 몬스터 동기화, 네트워크 명중으로 처치, 술래 이탈 시 "플레이어 승리" 확인.
- **조정한 수치**: 최소 면적 5% → 3% (큰 외곽선 그림이 거절되던 문제), 반반 기준 60% → 55%.
