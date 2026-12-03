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
7. **늘 이 파일에 쓰고, 다른 기기·다른 계정에서 바로 이어서 할 수 있게 (사용자 지시 2026-12-02)**: 작업할 때마다(작은 수정 하나라도) "지금 진행 중"·"작업 기록"에 적고 커밋·푸시. 대화가 끊기거나 토큰이 끝나도 다음 AI 가 이 파일만 읽고 바로 이어 하게 — 하다 만 것·남은 것·사용자에게 받은 파일 위치(저장소 안 `art/…`)·사용자 답을 꼭 적는다. 토큰이 얼마 안 남은 것 같으면 다른 일보다 이 파일 정리를 먼저.
8. **필요 없어진 건 AI 가 알아서 정리 (사용자 지시 2026-12-02)**: 끝난 체크 목록·지난 질문·더 안 쓰는 코드·문구·CSS·파일은 물어보지 않고 치운다(이 파일의 "지금 진행 중"은 진행 중인 것만, 끝난 건 "작업 기록"으로). 단 사용자 원본 그림·모델·결정 기록은 지우지 않는다.
9. **물어볼 게 있으면 꼭 물어본다 (사용자 지시 2026-12-02)**: 정해지지 않은 것(위치·크기·방식·여러 안 중 하나)은 추측해서 진행하지 말고 먼저 묻는다. 묻고 기다리는 질문은 이 파일 "사용자와 의논 중"에 적는다.
10. **위 7~9 규칙은 지우거나 약하게 바꾸지 않는다** (사용자 지시 2026-12-02 — "이 조건은 없어지지 않게"). CLAUDE.md 에도 같은 줄이 있다.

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

- **AI 는 사용자에게 항상 한국어로 대답한다** (사용자 지시 2026-12-02).
- **재접속은 만들지 않는다** — 판 도중 나가면 나간 것 (사용자 2026-12-02).

2026-11-30 주제별로 다시 묶음 (나중 결정으로 바뀐 줄은 지금 상태로 고쳐 씀). 결정이 바뀐 내력은 `docs/HANDOFF_log.md` 작업 기록.

**작업 방식**
- **SOLID**: 새 기능은 감지기·시스템·명령 처리기·표에 "추가"하는 방식으로.
- **새 작업은 시작 전에 사용자에게 먼저 물어보고 정한다** (11-30).
- HANDOFF 는 다른 기기에서 그대로 이어받을 수 있게 쓴다 (위 "이 파일 쓰는 규칙" 5번).
- 저장소는 **지금은 공개** (11-30). 비밀번호·키는 절대 커밋하지 않는다. Steam 출시 준비 때 비공개·다른 배포로 옮길지 다시 정한다.

**플랫폼·기술**
- PC 전용(모바일 안 함), GitHub Pages 배포, Steam 으로 옮길 수 있게 (아래 체크리스트).
- 실시간 동기화에 Firebase 안 씀. Firebase 는 저장(그림 좋아요)에만, **무료 요금제(Spark) 안에서** (11-30).
- 언어 한국어·영어(고를 수 있게, 버튼은 동그란 국기 — 영어 = 미국 국기). 폰트 4개: 주아(한글 제목·버튼) · Luckiest Guy(영문·숫자) · Pretendard(본문) · 개구(낙서 포인트), 모두 상업용 무료, `assets/fonts/`.

**소리** (11-30)
- 효과음은 묵직하고 진지한 톤 — 귀엽거나 만화·장난감 같은 소리 금지("어린 게임 같음"). 총은 진짜 소총처럼, 재장전은 쇠가 "철컥". 전체 크기는 작게(사용자 "너무 시끄러"), 설정 창에서 각자 조절.

**아트·맵**
- 캐릭터는 동글동글 귀여운 3D 동물, 전장은 어두운 낙서 던전 (대비가 컨셉). **플레이어는 모두 토끼, 모자·목도리 색만 1P 빨강·2P 노랑·3P 초록·4P 파랑 — 고르지 않고 로비에 들어올 때 빈 번호 무작위, 방에서 유지 (12-01)**. 술래 화면 카드 배경·발밑 고리도 그 색. **술래 = 악마 전용** (11-30): 술래는 악마만, 플레이어는 악마를 못 고름. 악마는 로비 단상·결과 화면에만 나온다.
- 맵 3개, **로비에서 방장이 고른다** (11-29): 대마왕의 궁전 · 어둠의 미로 성채 · 햇살 미술실.
  - **미로** (11-29, IMG_1324): 가운데 교차 홀 + 방 8~10개 + 좁은 복도·우회로 + 막다른 방 1~2개, 탈출문 3곳(북·서·동). **복도는 보스(최대 지름 3.2m)가 안 끼이게** 3칸(6m) 이상, 주회랑 4칸(8m). 윗부분은 안개 낀 듯 살짝 뿌옇고 어둡게 (11-30).
  - **미술실** (11-30): 낮 햇살, 귀엽고 밝게 (해피한 느낌은 미술실만, 다른 두 맵은 그대로). **거대 나라**: 소품 3배, 탁자·책상 밑으로 지나감, 방 크기 그대로·소품 수 줄임, 케이크는 둘레 계단(한 칸 ~1m)으로 꼭대기까지, 계단이 딸기와 겹치지 않게.
- **맵끼리 물건을 같이 쓰지 않는다** (11-29): 궁전 전용 = 고딕 기둥·금장 벽 패널·궁전 천장 무늬·왕좌·창 (천장 서까래 아치는 11-30 뺌). 미로는 돌기둥·돌 천장. 탈출문은 게임 표시라 같은 모양, 대기실 단상은 모든 맵 공통.
- 천장은 막힌 면: 몬스터·아이콘이 뚫지 않는다. 천장은 플레이어 화면에만.
- **벽 횃불 없음** (11-29): 밝기는 반구광·키 빛·샹들리에. 샹들리에 빛은 노랑 섞인 은은한 온기.
- **불빛은 "불꽃 하나하나 작게"** (11-30): 불 붙은 물체는 초·심지마다 작은 불꽃 + 아주 작은 빛무리, 살랑거림. 진짜 조명은 늘리지 않는다 (`render/FlameSprites.js` + `config/flames.js`).
- **창문 빛** (11-29·11-30): 창 전체에서 비스듬히 들어오고 바닥에 창 모양 빛이 은은하게, 바닥으로 갈수록 넓고 옅게 (모든 창 공통, `render/WindowLight.js`). 미술실 창 뒤엔 하늘·들판, 빛 색은 맵에 어울리게.

**3D 에셋 만들기**
- Tripo 토큰 소진 → 11-30 부터 **Gemini 로 2D → ComfyUI TRELLIS.2 로 3D** (`tools/comfy_trellis.mjs`).
- **ComfyUI 결과는 깨지면 안 된다, 일부러 부서진 모양만 예외** (11-30): ① 그림 프롬프트에 "두툼하고 이어진 통짜" 끝말(`docs/ASSET_LISTS.md`) ② 뽑을 때마다 `tools/glb_check.mjs` 로 재고, 깨지면 면을 늘려 자동 재시도, 그래도 깨지면 설치 안 함 ③ 통과해도 `tools/glb_view.html` 로 여러 각도·가까이 눈으로 확인. 부서진 소품은 `--broken-ok`. 한 덩어리 모델의 일부만 깎거나 줄이는 것도 이음새가 찢어져 하지 않는다 (케이크 딸기 사례).
- **ComfyUI 는 절대 내장 그래픽으로 돌리지 않는다** (12-02 사용자): 집 PC 는 9070 XT 만. 시험 스크립트도 `HIP_VISIBLE_DEVICES=1` 로 내장 그래픽(gfx1036)을 숨기고 돌린다.
- **3D 변환은 빠른 설정이 기본** (11-30, 모든 기기): 면 6000·텍스처 1024 등 `tools/comfy_trellis.mjs` 기본값. 크게 보이는 랜드마크만 `FACES=10000~15000`, 꼭 필요할 때만 `QUALITY=high`.

**1인칭 화면**
- **총 구도** (11-29): 총은 가까이 크게, **화면 오른쪽에 붙어 정면**을 본다(대각선 아님). 개머리판·손잡이·뒷손은 화면 밖, **앞손만** 총 아래에서 받친다. 예전 구도(손잡이 쥔 손)로 되돌리지 말 것.
- **앞손** (11-29): 사용자 Tripo 주먹+팔뚝 4종. 엄지가 총 **왼쪽 면**을 감싸고, 손이 총을 뚫지 않고, 잘린 팔 끝은 안 보인다.
- 11-30 사용자 낙서 소총으로 바꿔 봤다가 **예전 총·손으로 되돌림**. 새 총 파일(`assets/models/gun_scribble.glb`)은 남겨 둠. 다시 바꿀 때 요구: 크게, 엄지가 총을 뚫지 않게, 잘린 팔 끝이 안 보이게, 총이 주먹 위에 얹힌 모양이 아니게.

**대기실·결과 화면**
- 대기실은 **폴가이즈 스타일 3D 무대**(단상 위 캐릭터·READY 이름표). 단상 = 궁전 왕좌 앞 발판 모델(`prop_pad`) + 노랑·초록 빛 테두리 (11-29).
- 대기실 캐릭터는 빛 반사 없이 색만 또렷하게, 악마도 낙서하지 않고 가만히 (11-29).
- 결과 화면: 가운데 3D 캐릭터 + 왼쪽 뱃지 + 오른쪽 점수 정산 + 로비로 돌아가기 (11-26).

**게임 규칙**
- 총 1종: 30발, 예비 탄약 무한, 재장전 1초. 지우개 수류탄으로 뭉친 몬스터 제거 (일반 몬스터 최대 HP 60%, 즉사 아님).
- 몬스터·보스에 **이름 없음**. **속성은 색과 분리(C안, 11-26)**: 색은 꾸미기만, 속성은 소환 전에 아이콘으로 고른다 (반반 속성 규칙 폐기).
- 몬스터는 가장 가까운 플레이어를 쫓는다. 동시 수 제한 없음(잉크가 제한), 처치해야만 사라짐, 술래가 지휘하지 않는다. 통로보다 큰 몬스터는 못 지나가고, 원거리 스킬이 있으면 쏘고 없으면 그 플레이어를 무시.
- 소환: 그림 → SPAWN → 지도 클릭(탑뷰·3D 둘 다). 3초 전 짧은 공지 + 바닥 빨간 장판, 보스 재사용 60초, 플레이어 8m 안 소환 금지. 마우스로 그리고 색은 컬러 피커로 자유롭게, 최근 3개 재소환 슬롯. 술래는 3D 전장에 보이지 않는다.
- 부활: 죽으면 바로 시체(기절 없음), 60초 뒤부터 팀원이 2초 누르면 그 자리에서 HP 50%. 한 사람이 살릴 수 있는 횟수 = 플레이어 4명 3회 / 3명 2회 / 2명 1회. 부활 대기도 "죽은 것", 죽은 사람은 관전. 2인전(플레이어 1명)은 목숨 2개.
- 승리: 살아 있는 플레이어 **1명이라도 탈출**하면 플레이어 승리, 전멸하면 술래 승리. 술래가 나가면 플레이어 승리, 플레이어가 모두 나가면 술래 승리.
- 인원수 보정: 보스 HP 조금 상향 + 술래 잉크 넉넉히. 문이 열린 뒤 **최후 발악 = 잉크 무제한**.
- 역할 선택: 랜덤 / 술래 / 플레이어, 먼저 누른 사람 우선. 술래 자리가 비면 AI 술래, 빈 플레이어 자리는 봇(방장이 0~3명, 실력은 AI 난이도 하나로).
- 방장(계산 PC) = **핑이 가장 좋은 사람** (경기 시작 때 자동 선택 구현, 사람 판 확인 남음 · 판 도중 이전은 Steam 때).
- **증강** (11-30 바뀜): 플레이어는 **몬스터 경험치 레벨업**(최대 HP 10% 이상 넣은 사람끼리 나눠 받음, 레벨업마다 카드 3장 중 1장, 그 판 동안 영구, **같은 증강은 한 번만 — 중첩 없음** (12-01)). 보급 상자는 없애고 **구급 상자만 가끔, 팀 공유(한 명이 먹으면 끝)**, 방향은 화면 가장자리 8방향 화살표. 술래 증강은 시간마다 자동 카드. **증강 20종(플레이어 10·술래 10)은 지금 것 그대로 유지** (12-01 사용자: "이대로 유지해도 좋을 것 같아, 재밌어" — 예전 "싹 바꿀 예정"은 취소).
- **잉크병 + 술래 준비 시간** (11-30): 병 개수만큼 술래 잉크 회복이 빨라지고(0개여도 기본 회복), 플레이어는 E 길게 눌러 지운다(2초, 자라는 중 1초, 맞으면 끊김, 같이 지우기·경험치 없음). 술래는 잉크로 병을 다시 그린다(20~30초 자람). 맵마다 최대 4~6개, 시작 때 절반은 준비 시간에 술래가 배치(안 놓으면 자동). 준비 시간 30·60·90초: 술래는 그림·병 배치, 플레이어는 돌아다니고 총 쏘기만(술래 일은 안 보임), 끝나면 가운데 모여 시작. 병 표시는 가까이서만 작은 빨간 오로라, 화면엔 남은 개수만. 세부는 `docs/HANDOFF_reference.md`.
- 그림 속 무기는 생긴 대로(칼은 휘두르고 총은 쏜다): 아직 안 함, 맨 마지막 (기획안 7-5). 잘 그린 그림 좋아요는 구현됨(Firebase).

**술래 화면** (11-26 IMG_1239 재확정)
- 왼쪽: **실시간 3D 탑뷰**(비스듬한 원근, 휠 확대·축소) + 왼쪽 위 플레이어 카드(얼굴·이름·HP) + 왼쪽 아래 2D 미니맵 + 오른쪽 아래 화면 전환(3D 탑뷰 / 카드를 누르면 그 플레이어 **어깨 너머 관전**: 배그 관전처럼 오른쪽 버튼 끌기로 돌림·돌린 방향 유지, 휠로 거리, 11-29). 그림은 계속 그릴 수 있고 소환 자리는 탑뷰·관전 화면을 클릭/드래그해 고른다.
- 오른쪽(DIRECTOR): 위 `보스 2배`·`올인` 토글, `PENCIL INK` 게이지, 가운데 공책 도화지 + 오른쪽 세로 팔레트(검정·빨강·파랑·노랑·보라 + 직접 고르기·지우개·휴지통), 그 아래 속성·굵기/되돌리기·판정 미리보기·재소환 3칸, 맨 아래 큰 빨간 `SPAWN`.

**밸런스 목표** (11-26, 11-30 수정)
- 술래:플레이어 승률 **1~4인 모두 50:50**, 플레이어 **명중률 75%** 기준, 모의전 술래는 **AI '보통' = 평범한 사람 술래** (`tools/sim.mjs`). 달리기는 기력(4초) 제한. 12-01 관리자 옵션에서 사용자가 정한 값을 기본값으로 넣음 → 모의전으로 다시 잴지는 사용자에게 물어봄.

## Steam 이전 체크리스트 (2026-11-30 사용자: "스팀으로 옮길 때 이상 없게 미리 잘 써 놔")

게임 로직(`src/server`, `src/shared`)은 그대로 쓰고, 아래만 **인터페이스 단위로** 바꾼다. 원칙: 새 외부 서비스는 항상 인터페이스 뒤에 (화면·게임 로직이 Firebase·PeerJS 를 직접 부르지 않게). `npm test`·`tools/sim.mjs` 는 Steam 판에서도 그대로.

| # | 무엇 | 지금 | Steam 판 | 바꿀 곳 |
| --- | --- | --- | --- | --- |
| 1 | 실행 껍데기 | 브라우저 탭 | Electron(또는 NW.js) + steamworks.js 같은 연결 라이브러리 | 새 폴더(예: `desktop/`), 게임 파일은 그대로 |
| 2 | 통신 | PeerJS(WebRTC) + 방 코드 | Steam Networking(P2P + 중계 SDR) + Steam 로비(친구 초대) | `src/net/Link.js` 새 구현 + `main.js` `network`(randomRoomCode·hostRoom·joinRoom·measure) |
| 3 | 방장 고르기·이전 | 경기 시작 때 핑 좋은 사람으로 자동 이전 (`shared/hostElection.js`·`server/HostMigration.js`) | Steam 핑 API + **판 도중 이전** | 선출·상태 넘기기는 통신과 무관 → 재사용 |
| 4 | 그림 좋아요 | Firebase(Firestore REST + 익명 로그인) | Steam Workshop(그림 = UGC, 좋아요 = 투표) 또는 자체 서버, 로그인 = Steam ID | `src/net/gallery/` 새 구현(available·counts·like·likedHere) + `index.js` 한 줄 + `config/gallery.js` |
| 5 | Firebase 데이터 | `drawings/{id}` { s: 획 JSON, likes } | **좋아요 수만** 옮김 (익명 uid 는 Steam 계정과 연결 안 됨) | 그림 id = 획 SHA-256 앞 32자리(`shared/drawingId.js`), 어디서나 같은 값 |
| 6 | 자동 업데이트 | `sw.js` + `index.html` `v/<배포시각>/` 로더 + `UpdateWatcher` | Steam 이 하므로 **끈다** (그냥 `src/main.js` 를 부름) | `index.html` 로더, `main.js` |
| 7 | 이 PC 저장 | localStorage: 그림 `ink.drawings.v1`, 옵션 `ink.rules.v1`, 좋아요·토큰 `ink.gallery.*`, 그래픽·소리 설정 | Steam Cloud (그림·옵션·설정만) | `DrawingStore`·`balanceStore`·`GraphicsSettings`·`AudioSettings` |
| 8 | 오프라인 | three·peerjs·폰트·소리는 로컬, 갤러리 실패는 조용히 넘어감(`NullGallery`) | 인터넷 없이도 혼자·AI 판 | 확인만 |
| 9 | AI 생성 콘텐츠 공개 | 3D: Tripo, ComfyUI TRELLIS.2(MIT) · 3D 참고 그림: Google Gemini(✦ 워터마크 잘라 냄) · 효과음·음악: AI 생성(사용자가 만들어 줌, 도구·라이선스 기록할 것) · 2D: 사용자 | Steam 출시 설문 "AI 생성 콘텐츠" 항목에 적기. 출시 전 Gemini 약관의 상업 이용 재확인. **Hunyuan3D 는 한국 제외 라이선스라 안 씀** | 새 에셋마다 도구·라이선스를 작업 기록에 |
| 10 | 사용자 그림 관리 | 없음 | 신고·숨기기·스트리머 모드 (Workshop 운영) | 다음 할 일 "신고·숨기기" |
| 11 | 저장소·개인정보 | 공개 저장소 · 익명 uid 만 | 비공개 전환 검토 · Steam ID 쓰면 개인정보 처리방침 | 갤러리 구현 |
| 12 | 조작 | 키보드·마우스 | Steam Deck·패드 지원 여부 결정 | 입력 처리 |
| 13 | 번역 | 한국어·영어 + 중국어(간체)·일본어·스페인어 (12-03 **AI 번역**) | 출시 전 **원어민 검수** (상점 페이지 언어 표시 전에), 상점 소개문도 5개 언어 | `src/shared/i18n/strings.{zh,ja,es}.js` |

이 파일은 "지금 상태"만 둔다: 예전 작업 기록 → `docs/HANDOFF_log.md`, 예전 질문·답·설계 메모 → `docs/HANDOFF_reference.md`, 만들 에셋 목록·ComfyUI 설치 기록 → `docs/ASSET_LISTS.md`. 작업 기록이 길어지면 오래된 것부터 HANDOFF_log 로 옮긴다.

## 지금 진행 중

- [x] **(12-03) 언어 추가: 중국어(간체)·일본어·스페인어** — 작업 기록 '언어 3개 추가'. 원어민 검수는 Steam 체크리스트 13.
- [x] **(12-03) 닉네임 글꼴 · 임시 효과음 11개** — 작업 기록 '닉네임 글꼴'·'임시 효과음'. 진짜 소리를 받으면 같은 이름으로 덮어쓰기만.

> **2026-12-02 마지막 묶음 (클라우드 세션, 토큰 끝나기 직전 정리)** — 아래 [ ] 가 남은 것. 코드는 모두 커밋·푸시됨(이 줄 아래 커밋 포함).

- [x] 횃불이 벽에 사선으로 붙고 불이 끝에 안 붙음(모든 횃불) → `DungeonKit.buildTorch`: 기울기(-0.35) 없애고 뒤판을 벽에 딱(모델 -z 끝 0.2m), 불꽃·빛무리는 모델에서 잰 끝(`TORCH_TIP`)에. 화면 확인 끝(`art/reference/torch_flush.jpg` — 곧게 서서 벽에 딱, 불꽃이 끝에).
- [x] 구급상자 빛기둥: 하늘 끝까지(60m) + 뿌옇게 → `SupplyCrates`: 원기둥 대신 카메라를 보는 세로 판 2겹(가운데 줄기 1.1m + 번짐 3.6m), 가로 가우스·세로 바닥이 밝은 그림. 화면 확인 끝(`art/reference/crate_beam_soft.jpg` — 1인칭은 천장까지, 탑뷰는 하늘로).
- [x] 1인칭 시간 숫자를 다시 가운데, 그 아래에 타이머 바(`.hud-timerow` 세로). 술래 화면 머리줄은 옆에 그대로.
- [x] 술래 SPAWN 누르면 화면 움찔 → 원인: 버튼 글씨가 '지도 클릭!'으로 바뀌며 3분의 1 폭에서 두 줄이 되어 줄 높이가 바뀜 → `.tg-spawnrow` 높이 62px 고정·한 줄·placing 글씨 20px. **사람 확인 필요**.
- [x] 프리셋 칸 그림 가운데 정렬 · 닫기 버튼 4분의 1 폭(`.preset-card .modal-actions` 1fr 25%).
- [x] **(12-02 사용자 답) 궁전 잉크병 B안** — 낮은 소품(상자·통·왕좌 발판·촛대 등)도 "보이는 곳" 검사에서 가림. `GameMap.sightLine(..., lowH)` + `inkwell.wellInSight`(눈 `eyeH` 1.6 → 병 `wellH` 0.5, 높이 없는 낮은 소품은 `lowPropH` 0.8 — 셋 다 balance·옵션 창). 플레이어 화면 빨간 오로라(`InkWells`)도 같은 선으로 가림. 테스트 `inkwell.test.mjs` '상자 바로 뒤'. 놓을 수 있는 바닥(4명 흩어짐 6번 평균): 궁전 0.452→0.459 · 미로 0.613→0.620 · 미술실 0.562→0.576 — 넓이는 조금, 대신 상자·통 바로 뒤가 숨는 자리가 됨.
- [x] **(12-02 사용자 "좀만 밝게") 궁전·미로 나무 상자** — `models.js prop_crate material.brighten 2.0`(새 재질 보정 — `ModelLibrary` 색 곱). 1.4 는 차이가 거의 안 보여 2.0. 비교 `art/reference/crate_brighten.jpg`(왼쪽 전·오른쪽 후).
- [x] **(12-02 사용자 "약한 증강도 필요해 운적인 요소가 있어야 증강이니까") 약한 증강 올리기** — heart·eraserPro·swift·cheer / pencil·bigBrush·shadow. 넣은 값(`balance.js aug` 4차 주석): heart 무적 2→3초(HP 는 `keepHp` 새 값·옵션 '버틸 때 HP' — 30·15·10 은 −0.19·−0.17·−0.21 로 너무 세서 1) · cheer 7m·15% · eraserPro 충전 ×0.45 + 늘어난 칸 바로 채움(`SupplySystem.applyNow`) · swift 0.32 · pencil 300 · bigBrush 쿨 20·크기 +30% · shadow 2m·0.5초. 잰 값(`art/balance/aug4_1202.json`, 기준 0.546, 목표 ±0.1): heart −0.08 · cheer −0.11 · eraserPro −0.07 · swift −0.07 · bigBrush +0.11 · pencil −0.01 · shadow −0.04 → **pencil·shadow 는 AI 술래가 못 살려서 모의전엔 0, 사람 판에서 확인**. 증강을 바꿨으니 인원별 확인 → `art/balance/final3_1203.json`(인원당 120판): 2·3·4·5인 **0.60 · 0.65 · 0.57 · 0.56** (궁전 0.63·0.45·0.73·0.50 / 미로 0.63·0.75·0.48·0.55 / 미술실 0.55·0.75·0.5·0.63) — 모두 0.6 ±0.05(판 수 흔들림 안), 값 그대로 둠.
- [x] **(12-03 사용자 답) 효과음·궁전 A·B** — ① 안 쓰던 효과음 연결: `empty`(재장전 중 방아쇠, `Weapon.update`) · `tick`(새 `render/CountdownTick.js` — 준비 마지막 5초·판 마지막 10초, `config/sfx.js TICK_LAST_SEC`, `App.startMatch`). 나머지 '안 쓰는 줄 안' 7개는 이미 쓰고 있었음. `death`·`shell` 은 사용자 지시로 안 씀. ② 아직 없는 13개 소리 → 한 번에 붙이는 프롬프트 `docs/ASSET_LISTS.md` (받으면 `assets/sfx/<키>.wav`). ③ 마카롱 3D 는 사무실 PC 세션에 전달됨(사용자). ④ **궁전 A(창밖 원경)+B(벽 형태)** — 새 `render/PalaceRing.js` (`SceneBuilder` 가 `map.bounds` 있으면 부름, 설정 `themes.js palace.ring`): B 벽 기둥 = `maps.js buildPalace` 가 스테인드글라스 9개 양옆에 `pilaster` 소품(부딪힘 r 0.6, tall) → 모델은 `palace_pilaster` 있으면 그것, 없으면 `arch_pillar_ornate` · 코니스 = 벽 맨 위 회전체 돌 띠 + 금 띠 · A 하늘 창 12개(문·통로 5m 안은 건너뜀, 3.2×4.9m 뾰족 아치, y 8.4~13.3) = 굴절 매핑 파노라마(보는 방향마다 다른 하늘) — 그림 `tex.palace_sky` 없으면 코드 그림(붉은 하늘·첨탑, 지평선 `horizon` 0.31). 그림 프롬프트 2개 `docs/ASSET_LISTS.md` '궁전 아트 A·B'. 확인 `art/reference/palace_ring_ab.png`, npm test 75/75, smoke errors []. **기둥이 벽가에 작은 엄폐물을 더함 → 밸런스 약간 바뀔 수 있음(사람 판·다음 모의전 때).**
- [x] **(12-03 사용자 답 "보내준 대로") 미로 레버 문 2개** — 화면: 새 `render/LeverGates.js`(SceneBuilder 가 부름 — 문 위 벽(벽 재질 world UV) · 문판 닫힘 0.45초 쿵/열림 1.6초, 열리면 위 벽 속에 숨고 0.6m 만 보임 · 레버 받침+손잡이(열림 위·닫힘 아래), 모델 `maze_gate`·`maze_lever_base`·`maze_lever_handle` 이 오면 자동으로 그것, 겉모습 수치 `themes.js maze.leverGate`) · `PlayerView.updateLever`(살리기·잉크병 다음 순서, E 누르는 순간 한 번, 대기 중엔 'n초' 안내) · 새 `render/GateSounds.js`(gt 바뀌면 문 자리 소리 — 지금 door·click, 전용 소리 오면 `config/sfx.js GATE_SFX`) · `TopDownMap.drawLeverGates`(닫힘 굵은 녹슨 막대·열림 점선·레버 빨간 점). 확인 `art/reference/maze_gate_open.png`·`_closed.png`·`_lever.png`. 술래 3D 탑뷰에선 문 위 벽 때문에 열림/닫힘 구분이 어려움 → 2D 지도로 봄. 서버·판정: `maps.js gateRow`(북쪽 팔 y20 · 서쪽 팔 x19, 레버 = 양쪽 2칸 앞 옆벽) · `GameMap.gates/closedGates/setGate` — 문 칸은 FLOOR, 닫히면 `solid()` 가 벽 → 이동·몬스터 길찾기·총알·시야 다 막힘, `isFloor` 는 문 칸 제외(병·상자 안 놓임) · `collideCircle` 중심이 벽 안이면 "너머도 벽인 면"은 빼고 밀어냄(닫힌 문 안 → 앞뒤로) · 새 `systems/GateSystem.js`(`MSG.LEVER {i}`, 거리 reach+0.5, 대기시간) · 스냅샷 `gt:[[닫힘, 대기초]]` → `GameSession` 이 내 맵에도 적용 · `balance.gate`(reopenLockSec 15 · recloseLockSec 45 · reach 2.4, 옵션 창 '레버 문' 탭) · `shared/gates.js`(gateWait·nearestLever) · 테스트 `tests/gates.test.mjs`. 주의: 두 문을 다 닫으면 북·서 구역(A·B·D·E, 북·서 탈출문)이 홀과 끊김 — 레버가 양쪽이라 안에서 열 수 있음. — 확정: 플레이어만 당김(E 길게) · 레버는 문 양쪽에 하나씩 · 닫힌 뒤 15초 지나야 다시 열 수 있음, 연 뒤 45초 지나야 다시 닫을 수 있음(balance·옵션) · 보스도 못 부숨(돌아감) · 위치 = 중앙 홀 북쪽 팔·서쪽 팔. 닫힌 문 = 이동·몬스터 길찾기·총알·잉크병 시야·술래 지도에서 벽.
- [x] **(12-03) 궁전 창밖 하늘 그림 넣음** — 사용자 그림(창틀 안 풍경 16:9, 원본 `art/reference/palace_sky/ref_gemini.webp`) → 창틀·워터마크 잘라 2:1·노을 줄을 위 30% 로·좌우 이음(가운데를 반 바퀴 돌린 것과 섞음) → `assets/tex/palace_sky.webp` + `assets.js tex.palace_sky`. 창 안은 굴절 매핑 대신 새 셰이더(`PalaceRing.skyMaterial`): 보는 방향의 방위각×5(창 12개와 서로소 → **창마다 다른 부분**, 사용자 "모든 창에 같은 그림이면 이상"), 올려다본 각 28° = 그림 0.37, 위 끝은 어두운 하늘로 녹임 (`themes.js palace.ring.sky.view`). 확인 `art/reference/palace_sky_windows.png`·`_2.png`.
- [x] **(12-03) 3D 7개 게임에 넣음** — 석상·머리 배치, 하늘 창 틀 연결, 문판·레버·벽 기둥 확인 (작업 기록 2026-12-03 "석상·창틀 연결").
- [x] **(12-03) 공지 그림 넣음** — 사용자가 한 장(띠 4 + 아이콘 4×4, Gemini, `art/ui/announce/ref_sheet.webp`) → 새 도구 `tools/process_announce_art.py`(흰 배경 빼기는 process_augment_art 함수 재사용, 오른쪽 아래 경고 아이콘 위 ✦ 는 이 장이 작아 되돌리기 계산이 안 맞아 주황·검정 두 색으로 다시 칠함) → `assets/ui/announce/band_{info,warn,good,boss}.webp`·아이콘 16개. `assets.js 'ann.*'`, `main.js` 띠가 있으면 `art-ann-band-*`(style.css border-image, 양 끝 지그재그만 안 늘림), `dom.js Banner.show(text, { icon })` — 그림 키를 글 앞에, warn 토스트엔 경고 아이콘. PlayerView·TaggerView 공지 전부 아이콘 연결(누가 고른 증강 = 그 증강 아이콘, 두 번째 심장 = aug.heart, 잉크병 놓음·준비 = ui.inkwell). 글의 이모지(🧪➕🃏⚠⬆💗)는 그림이 대신해 ko/en 에서 뺌. 확인 `art/reference/announce_banners.png`, npm test 75/75, smoke errors []. 공지 글 수정은 12-03 사용자 답으로 넣음(작업 기록 '석상 탑뷰·공지 글').
- [x] **밸런스 시뮬레이션 (사용자 12-02, 12-03 끝 — 마지막 final3_1203 0.60·0.65·0.57·0.56; 남은 건 사람 판에서 pencil·shadow·swift 세기)**: 2·3·4·5인 각각 술래 6 : 플레이어 4 승률이 되게 맞추기(`tools/sim.mjs`) + 증강마다 너무 셈/약함 재서 고칠 수치 제안.
  - 기준값(12-02, `node tools/sim.mjs --runs 40`, 술래 AI 보통·명중 75%): 술래 승률 1인 0.12 · 2인 0.23 · 3인 0.33 · 4인 0.50 (맵별 1인 궁전 0·미로 0.08·미술실 0.28 / 4인 0.28·0.53·0.70) → 모두 목표 0.6 보다 낮음, 궁전이 가장 플레이어 쪽.
  - 손잡이: `ink.byPlayers.{1..4}.monDmg·monHp·regen·max` (인원별) + `ink.byMap.{palace,maze,artroom}.monDmg·monHp` (맵별). sim 에 `--grant '{"player":["키"]}'`(증강 시작부터 주기) 추가 — 증강 세기 = 기준 대비 술래 승률 차이로 잴 계획.
  - 다음: ① monDmg 배율 k(1·1.4·1.8·2.4)를 모든 칸(인원×맵)에 걸어 돌림(결과 `art/balance/sweep_k*.json`) → 칸마다 0.6 되는 k 를 보간 → 인원 값 × 맵 값으로 나눠 balance.js ② 확인 돌리기 ③ 증강 20개 --grant → 수치 제안.
  - [x] 훑기 끝(옛 궁전 `sweep_k*.json`, 새 궁전 `sweep2_palace_k*.json`). 0.6 되는 monDmg(실제 곱): 궁전 1.74·1.52·1.40·1.80 / 미로 1.86·1.41·1.51·1.89 / 미술실 1.23·0.96·1.05·~1.2 (1·2·3·4인).
  - [x] 넣은 값: `byPlayers monDmg` 0.75·0.8·1.0·1.5 → **1.55·1.25·1.3·1.6**, `byMap monDmg` 궁전 1.0→**1.12** · 미로 1.15 그대로 · 미술실 **0.8**(새, 0.6 엔 0.77 필요 → ±20% 한도). 새 궁전은 양옆 방이 생겨 옛 궁전보다 술래 쪽으로 감(같은 값에서 3인 0.13→0.6).
  - [x] 확인 돌리기 `art/balance/confirm_1202.json`(인원당 90판): 술래 승률 1인 0.59 · 2인 0.60 · 3인 0.57 · 4인 0.49 (맵별 1인 궁전 0.6·미로 0.67·미술실 0.5 / 2인 0.53·0.57·0.7 / 3인 0.6·0.53·0.57 / 4인 0.63·0.33·0.5 — 맵 칸은 30판이라 ±0.09 흔들림).
  - [x] 3·4인 다시(`confirm2_1202.json`, 120판): 1.35 → 0.63 · 1.75 → 0.69 → 사이값 **3인 1.32 · 4인 1.68** (0.6 근처, 판 수 흔들림 ±0.05). 최종 monDmg **1.55 · 1.25 · 1.32 · 1.68**.
  - [x] **봇 버그 고침(12-02)**: `BotPlayers.fight` 가 총 기본 연사·재장전만 써서 연사(paws)·관통(pierce) 증강이 봇에게 효과 0 이었음(모의전·실제 봇 판 모두) → `augmentMath.fireRate/reloadSec/pierces` 사용, 관통은 같은 줄 뒤 몬스터 하나 더 맞힘. 봇이 게임 중 고른 증강도 이제 효과가 있어 **기준 승률이 내려감(3·5인 0.59·0.56 → 0.49·0.51)** → 인원별 monDmg 다시 맞춤 + 증강 20개 다시 잼.
  - [x] 다시 맞춤(`art/balance/botfix_re_k1·k115·k13.json`, 인원당 90판): 지금 값에서 0.54·0.48·0.43·0.51 → ×1.15 에서 0.70·0.61·0.63·0.59 → 사이값 monDmg **1.63 · 1.42 · 1.49 · 1.95** (2·3·4·5인).
  - [x] 고친 봇으로 증강 20개 (`art/balance/aug_1202.json`, 증강마다 150판·같은 씨앗, 모든 플레이어/술래가 시작부터 가짐, d = 술래 승률 변화, ±0.05 는 흔들림). 기준 0.63.
    - 플레이어(음수일수록 셈): snack −0.46 · eraserShot −0.42 · tummy −0.23 · paws −0.23 | rescue −0.11 · cheer −0.09 · heart −0.07 · eraserPro −0.06 | pierce −0.02 · swift 0.00
    - 술래(양수일수록 셈): twin +0.23 · thick +0.20 | sharp +0.13 · sharpener +0.13 · recycle +0.12 · wind +0.07 | pencil −0.01 · bigBrush −0.02 · sticky −0.01 · shadow −0.01
    - **사용자 답(12-02): "센 것·약한 것 다 바꿈" → 넣음** (`balance.js aug` 맨 위 주석). 관통은 숫자가 없어 `pierce.targets`(맞히는 몬스터 수, 2→3) 새로 — `augmentMath.pierceTargets`, PlayerView·BotPlayers·hitsPerSec, 설명·옵션 글씨 ko/en. 제안 내용: 목표 한 개 ±0.10 쯤. 내리기 snack healOnKill 8→3 · eraserShot dmg 30→12 · tummy maxHp 40→20 · paws fireRate 0.25→0.12 · twin chance 0.25→0.12 · thick hp 0.2→0.1 / 올리기 pierce·swift(0.12→0.25)·pencil(100→200)·sticky(slow 0.4→0.6, sec 4→6)·shadow(minPlayerDist 5→3)·bigBrush(쿨 40→25). 모의 봇이 못 쓰는 것(swift 도망, shadow 기습)은 사람 판에서 더 셀 수 있음.
  - [x] 확인: 증강을 바꾸니(플레이어 증강을 많이 내림) 술래 승률이 2·3·4·5인 0.70·0.77·0.90·0.88 로 올라감 → 증강 다시 재기는 멈추고 monDmg 다시 맞춤.
  - [x] monDmg ×0.85·×0.7·×0.55 (`art/balance/augfix_re_k*.json`) → 사이값 **1.48 · 1.19 · 1.09 · 1.35** (2·3·4·5인).
  - [x] 증강 20개 다시 (`art/balance/aug2_1202.json`, 기준 0.57): 플레이어 eraserShot −0.29 · snack −0.27 · paws −0.16 · rescue −0.11 · tummy −0.10 · pierce −0.10 | cheer −0.05 · heart −0.03 · swift −0.02 · eraserPro +0.01 / 술래 wind +0.23 · twin +0.20 · thick +0.18 · sharp +0.16 · sticky +0.16 · sharpener +0.15 · recycle +0.13 | shadow +0.03 · pencil +0.03 · bigBrush +0.01.
  - [x] **2차 조정 사용자 답(12-02): "센 것만 내림" → 넣음** (약한 것 올리기는 사람 판 뒤). 아직 셈 → eraserShot every 5→10 · snack 3→1.5 · paws reloadSec 0.7→0.85 · wind 0.15→0.08 · twin 0.12→0.07 · thick 0.1→0.06 · sharp 0.2→0.12 · sharpener 0.35→0.2 · recycle 0.3→0.2 · sticky slow 0.6→0.45 / 아직 약함(봇이 못 쓰는 것이 많음) → heart 2→3초 · eraserPro recharge 0.65→0.5 · pencil 200→300 · bigBrush bossSize 0.15→0.3 · shadow·swift 는 사람 판에서 보고.
  - [x] 인원별 monDmg 다시 (`art/balance/aug2fix_re_k*.json`, 그 전 값에서 0.62·0.70·0.68·0.64) → **1.45 · 1.04 · 1.01 · 1.31** (2·3·4·5인).
  - [x] 내린 10개 다시 재기 (`art/balance/aug3_1202.json`, 기준 0.53): eraserShot −0.19 · snack −0.15 · paws −0.15 · twin +0.19 · wind +0.14 · thick +0.10 · recycle +0.09 · sharp +0.08 · sticky +0.01 · sharpener −0.01. twin 은 확률 0 → 효과 0, 3% → +0.09 (공짜 몬스터라 아주 셈, 코드 버그 아님).
  - [x] 3차: snack 1.5→1 · eraserShot dmg 12→8 · paws 재장전 0.85→1 · twin 0.07→0.04 · wind 0.08→0.05 / 너무 내린 것 중간값 sharpener 0.2→0.28 · sticky 0.45→0.52.
  - [x] 확인(`art/balance/aug3fix_re_k*.json`, 인원당 120판): 0.54·0.51·0.59·0.61 → **monDmg 1.47 · 1.09 · 1.01 · 1.31** (2·3·4·5인), 궁전만 낮아(평균 0.46) **byMap 궁전 1.12→1.2**(±20% 한도).
  - [x] 확인(`art/balance/final_1202.json`): 0.69·0.62·0.69·0.70 (궁전 0.73·0.45·0.85·0.83 — 1.2 가 너무 높음) → **monDmg 1.43 · 1.09 · 0.98 · 1.27, 궁전 1.12 로 되돌림**. 
  - [x] 다시 확인(`art/balance/final2_1202.json`): **0.61 · 0.59 · 0.55 · 0.49** (궁전 0.57·0.38·0.53·0.63 / 미로 0.65·0.65·0.57·0.38 / 미술실 0.6·0.75·0.55·0.48). 2·3인 목표 도달. 4·5인은 3% 내린 게 지나쳐 **1.01 · 1.31 로 되돌림**(궁전 1.12 에서 0.59·0.61 나왔던 값) → 지금 값 monDmg **1.43 · 1.09 · 1.01 · 1.31**, 궁전 1.12. 판 수 120 에서도 ±0.05~0.1 흔들림(씨앗 고정이라도 숫자를 조금만 바꿔도 판 흐름이 달라짐) — 더 좁히려면 인원당 300판 이상. 3인 궁전(0.38~0.45)이 계속 낮음 = 맵 배치 문제.
  - 남은 것: 약한 증강(heart·eraserPro·pencil·bigBrush·shadow·swift)은 사람 판 뒤 (사용자 "센 것만 내림"). 맵 차이(궁전이 플레이어 쪽)는 배치로 — 궁전은 넓고 기둥·석상·갑옷·양옆 방 통로가 엄폐가 됨.
  - **사용자 답(12-02)**: "인원별 + 맵은 작은 보정만" — 인원별 수치로 60% 맞추고, 맵 숫자 보정은 ±20% 안. 남는 맵 차이는 원인·고칠 곳(엄폐물·배치)을 보고.
- [ ] 사람 판에서만 볼 수 있는 것: 맞을 때 효과 손맛 · 방향 소리 · 뽀잉 · 실제 인터넷(다른 집) 접속.

## 사용자와 의논 중 · 기다리는 것 (2026-11-30 정리 — 새 작업은 시작 전에 사용자에게 먼저 물어보고 정한다)

- ~~그림 모양 → 몬스터 능력 규칙~~ — **12-03 부위 판정으로 넣음** (작업 기록 '부위 판정'). 사람 그림에서 틀린 판정이 나오면 그 그림을 받아 시험 묶음에 넣고 수치 조정.
- **사용자 사람 판 결과 (12-03)**: 2~4인으로 해 봄 — "겁나 재밌음", 친구 그림 보고 웃고, 앞뒤에서 그림 몬스터가 나와 긴장, 문이 갑자기 열려 쫄림, 한 번 하면 5판쯤. 2인도 괜찮다고 봄.


**사용자가 만들어 주기로 한 것 (오면 넣기)**
- 효과음 — 사용자가 "필요한 소리 목록" 달라고 하면 `docs/ASSET_LISTS.md` 효과음 목록을 정리해 준다.
- ~~미술실 ☆ 소품 7개~~ — **2026-12-03 3D 로 넣음** (작업 기록 "미술실 ☆ 소품 7개 3D"). (**미술실 2D — 벽 포스터·물감 자국 데칼·창밖 풍경 — 는 일단 뺌, 2026-12-01 사용자**)
- ~~상태 이상 아이콘 4개~~ — **2026-12-01 넣음** (작업 기록 '상태 이상 아이콘').

**궁전 잉크병 숨기기 — 12-02 사용자 B안 → 넣음 (작업 기록 12-02 '잉크병 낮은 소품 뒤')**. 예전 안 내용: 재 보니 4명이 흩어져 있어도 궁전 바닥의 39% 는 놓을 수 있음(미로 67%·미술실 61%) → 문제는 "놓기"보다 탁 트인 원형 홀이라 **놓자마자 멀리서 보여 금방 지워지는 것**. 안: (A) 궁전 가장자리에 가리개 소품(커튼·책장·병풍)으로 구석 자리 몇 곳 — 술래 탑뷰 그대로, 밸런스 모의전 다시 (B) 낮은 소품(상자·통·왕좌 발판)도 "보이는 곳" 검사에서 가림으로 쳐서 그 뒤에 놓게 (C) 다 자라기 전(자라는 15초)엔 플레이어 화면에 안 보이게 (D) 숨기기는 그대로 두고 궁전만 병 효과를 올려 보상(`inkwell.perWellByMap.palace`, 지금 0.067 로 셋 중 가장 낮음 — 옵션 창에서 바로).

**사용자가 확인할 것**
- (12-02) 사람 판에서: 다른 플레이어 총·수류탄·몬스터 소리가 헤드셋으로 방향이 느껴지는지 · 2단 점프 '뽀잉' 느낌 · 결과 화면에서 친구 좋아요가 4초 안에 보이는지 · 쓰러진 카드가 고리 가운데인지 · 대기방 친구 이름(두 줄) · 미로 횃불 수·밝기 · 미로 벽 덩어리 채움(탑뷰).
- 술래가 색을 많이 써서 크게 그려도 안 튕기는지 (12-01 큰 메시지 나눠 보내기).
- 방장(계산 PC) 자동 선택 — 사람 3명 이상 판에서 ("지금 진행 중").
- 좋아요 투표 — 사람 판에서 실제로 눌러 보기 (Firebase 준비·규칙·서버 시험은 끝, 시험 데이터 남음 → `docs/HANDOFF_reference.md` "Firebase").
- 미술실 거대 나라: 직접 걸어 보고 크기·배치, 케이크 마카롱 계단 점프로 오르기, 탁자·책상 밑 숨기.

**보류 (사용자가 하자고 할 때까지 손대지 않음)**
- 캐릭터 동작(대기·피격·사망·재장전·부활) — "일단 모션은 대기"(11-30). 방법 후보: 코드 동작(추천) / Mixamo.
- 무기 레이어(그림 속 칼·총 동작) — 맨 마지막.
- 렌더링 정리(캔버스+후처리 MSAA 이중) — 아직 안 함(총 색·밝기가 바뀜, 방법은 `docs/HANDOFF_reference.md`).

예전 질문·답(1~5차)·제안 기록은 `docs/HANDOFF_reference.md` 로 옮김 (2026-11-30).

## 다음 할 일 (우선순위 — 2026-11-30 AI 점검 반영)

1. **확인 안 된 것 먼저**: 방장 자동 선택(사람 3명 판), 케이크 오르기 실제 점프. (총·손은 11-30 예전 것으로 되돌림 — 새 총은 사용자가 다시 하자고 할 때)
2. ~~높은 곳 악용 막기~~ → 12-01 날개·원거리가 닿게 함(작업 기록). 남은 것: 실제 판에서 확인, AI 술래가 높은 곳 플레이어에게 날개 그림을 고르게 할지.
3. **TURN 중계 서버**: 지금 PeerJS 공용 서버 + STUN 뿐 → 회사망·일부 공유기에선 접속 실패. 사람을 모아 시험하기 전에 필요(무료 TURN 은 한도가 작음 — 사용자와 의논). Steam 판에선 SDR 이 대신.
4. ~~재접속~~ — 만들지 않음(사용자 12-02: 나가면 나간 것). 방장이 나가면 판 끝(판 도중 방장 이전은 Steam 때).
5. **소리**: 효과음·타이틀 곡·맵 곡 3개 넣음 (11-30), 발소리·재장전·총소리 2종·탄피·결과 승리 곡 (12-01). 남은 것: 사용자가 들어 보고 크기·느낌 확인, (탄피·패배 곡·'펑' 소리 모두 12-01 넣음 — 소리 쪽 남은 것은 사용자가 들어 보고 크기 확인뿐)
6. **미술실 보완**: ~~☆ 소품·천장 조명·모빌~~ 12-03 넣음(2D 는 일단 뺌 — 12-01 사용자), 술래 미니맵 소품 모양, 성능(프레임·삼각형) 재기, 밸런스(`ink.byMap.artroom` — 증강 뒤).
7. **신고·다른 사람 그림 숨기기·스트리머 모드** (Steam·공개 갤러리 전에 필수).
8. 아트 방향 4단계(궁전 형태·밀도 3D 에셋) — `docs/art_direction_dark_palace.md`.
9. 캐릭터 대기(idle)·피격·사망 클립 (보류 중) — 클립을 GLB 에 넣으면 `CharacterRig` 가 이름으로 찾는다.
10. Steam 이전 (위 체크리스트).

## 알려진 문제

- 방장 탭이 뒤로 가면 브라우저가 타이머를 늦춰 다른 사람 화면이 끊긴다.
- PeerJS 공개 중개 서버(0.peerjs.com)는 AI 작업 환경에서 접속이 막혀 있어 실서버 접속은 사용자 PC 에서만 확인 가능.
- 인게임 다른 플레이어 몸(진짜 GLB)에 든 총이 몸에 조금 파묻혀 있다(원거리에서는 티가 안 남). 몸에 맞춰 총 위치만 더 다듬으면 된다 — `AnimalModels.rifleMesh()`.
- 효과음은 아직 임시.
- PeerJS 공용 서버 + STUN 만 — TURN 중계가 없어 일부 네트워크에선 접속 실패 (다음 할 일 3).
- 걷는 몬스터는 소품 위로 못 올라온다 → 높은 곳은 날개·원거리 몬스터만 닿는다 (12-01 규칙).
- 이 PC(사무실)의 헤드리스 브라우저끼리는 WebRTC 연결이 안 붙어(net.timeout) 멀티 시험을 자동으로 못 한다 — 사람이 브라우저 여러 개로.

## 작업 기록 (최근 것만 — 끝난 지 오래된 것은 참고 문서로 옮긴다)

### 2026-12-03 · 로비 READY·버튼 배치 · 궁전 양옆 방 · 대기실 총 손잡이 · 토끼 4색 · 결과 화면 기울어짐
- **모두 READY 여야 시작**: `GameServer` MSG.START 에서 방장 확인 다음 `lobby.allReady()` 아니면 `err.notAllReady`(5개 언어). 방장 시작 버튼 `disabled: !allReady`(`screens.js`). 테스트: `server.test.mjs setup()` 이 방장 말고 모두 READY 를 보냄 + 새 테스트 '시작: 방장 말고 모두 READY 여야 시작', `options`·`hostMigration` 테스트도 READY 후 시작.
- **시작·READY 버튼이 스크롤 없이 보이게** (사용자 답 '오른쪽 아래 고정'): `LobbyView` 오른쪽 칸 = `.lobby-side-scroll`(설정 판만 스크롤) + `.lobby-foot`(READY 수 — 머리줄에서 옮김 · 버튼 · 안내). `art/reference/lobby_foot_pinned_1203.png`.
- **궁전 소품 겹침 / 양옆 방**: 양옆 방 촛대·깃발이 탈출문 문틀 GLB(바깥벽에서 1.73m, ±6m) 안에 파묻혀 있었음 → 깃발 u 2.3 v ±4.6, 촛대 u 2.5 v ±5.9, 동쪽 보물·상자·통도 비킴. 창 2개·동쪽 방 악마 석상 뺌(`maps.js` 양옆 방 반복문). `art/reference/palace_annex_door_1203.png`.
- **대기실 총 잡는 손**: 손이 총 가운데를 잡고 있었다 → `CharacterRig.placeGun` 에 `gun.userData.gripToHand`(있으면 모델 손잡이 `userData.grip` 을 손뼈에). 대기실(`CharacterStage` `LOW_READY.hand`)만 쓰고 경기 화면 총은 그대로. `art/reference/lobby_gun_grip_1203.png`.
- **토끼가 노랑·초록·파랑 없이 다 빨강** (사용자 사진): `ModelLibrary.tintModel` 이 `map.clone()` 뒤 `map.image = …` 로 바꿨는데 three r160 의 `Texture.clone()` 은 그림(`source`)을 같이 쓴다 → 처음 칠한 빨강이 **원본 토끼 그림**에 덮였고, 다음 색들은 빨강 모자(색상 0°)에서 칠하려니 모자 색 범위(15~60°)를 벗어나 그대로 빨강. 고침: `c.map.source = new THREE.Source(tintedHatImage(...))`. 검증: 4색을 한꺼번에 받은 뒤 모자 색상 — 고치기 전 모두 0°, 고친 뒤 빨 0 · 노 40 · 초 140 · 파 220 · 원본 40. `art/reference/lobby_colors_1203.jpg`.
- **결과 화면 캐릭터가 자꾸 앞으로 기울어짐**: 결과 화면 딴짓 '꾸벅 인사(bow)' 가 몸 전체를 발끝 기준 0.45rad(≈26°) 앞으로 돌려 쓰러지는 것처럼 보였다 → `CharacterStage.RESULT_ACTS` 에서 bow 뺌(깡총·한 바퀴만). 아무 목록에도 없던 `look`·`stretch`·`tilt` 자세 코드도 같이 정리.
- 검증: `npm test` 89/89, smoke `{"monsters":1,"errors":[]}`, 헤드리스 대기실 4색·결과 화면 스크린샷.

### 2026-12-03 · 미로 손보기 (사용자 사진 3장): 레버 손잡이 · 석상 머리 · 발밑 원 · 문 위 벽 줄무늬 · 중앙 홀 비우기
- **레버 손잡이가 받침에서 떨어짐**: 손잡이 모델을 바닥 가운데를 축으로 돌려서 닫히면 경첩이 벽에서 0.6m 쯤 휙 나갔다 → `LeverGates`: 손잡이 모델 아래 30% 꼭짓점 상자 가운데(경첩 블록, 새 `lowBox`)를 회전축으로 옮기고, 그 축을 받침 모델 앞면에(`modelOr` 새 `afterFit`). 수치 `themes.js maze.leverGate.lever.hubLow 0.3 · hubOut 0.02`.
- **석상 머리 어색하게 정면**: `PalaceBuilder` 소품에 새 `p.tilt {x, z, h}`(바닥 위 h 를 축으로 기울임, 넘어진 소품용). 후보 4장(`art/reference/maze_head_poses.png`) 중 **사용자 A안 — 옆으로 누워 볼이 바닥에**: `maps.js statuehead` `y −0.35 · ry 0.9 · tilt {x 0, z 1.25, h 1.3}` (부딪힘 r 1.35 그대로).
- **석상·머리 밑 노란·검정 원 지움**: `PalaceBuilder.plaza()`·`themes maze.plaza` 삭제(12-03 "탑뷰에서 잘 보이게"로 넣었던 것 — 2D 지도 석상 표시는 그대로).
- **문 위 벽 줄무늬**: `render/worldUv.js` 가 면 방향을 물체 좌표 법선으로 봐서, 90° 돌려 놓은 서쪽 레버 문 위 벽의 앞면이 (x, 높이)로 칠해짐 → x 가 일정해 가로 줄. 법선을 월드로 바꾸고(인스턴스·모델 행렬), 가로 면(밑면)은 (x, z). 보통 벽은 그대로.
- **중앙 홀은 석상·머리만**: `buildMaze` 끝에서 홀(칸 23~33) 안 소품을 거름(모서리 돌무더기·관·해골·묘비 + 표지판). 놓는 줄은 난수 순서를 지키려고 남김(다른 방 소품 자리 그대로). 홀 벽 횃불은 사용자 답으로 남김.
- **검증**: npm test 88/88 · smoke `{"monsters":1,"errors":[]}` · 비교 `art/reference/maze_fix_1203.jpg`(왼쪽 전·오른쪽 후: 닫힌 레버 · 서쪽 문 위 벽 · 홀/머리). 홀 소품이 빠져 엄폐물이 줄었음 → 다음 모의전 때 미로 승률 확인.

### 2026-12-03 · 부위 판정 (그림 → 몸통·머리·팔·다리·날개·가시·귀) + 술래 미리보기 작은 부위 그림
- **왜**: 사용자 사람 판에서 "날개라고 그렸는데 돌진으로 나오고, 생각도 안 했는데 날고". 예전 판정은 그림 테두리 모양만 봐서 든 팔·큰 귀 = 날개(비행), 깃털 끝 = 가시(돌진), 다리 = 촉수(원거리)로 잡힘. 사용자 결정: "기능 이것저것 넣으면 오바 — 기준을 빡빡하게 잘 잡아서" + 미리보기는 "1번(옆 작은 그림)". 부위 바꾸기·새 능력·도화지 위 색은 **안 함**.
- **판정** (`shared/judge/detectors/parts.js` 새 `PartDetector`, 수치 전부 `balance.judge.parts`): 실루엣 거리 변환(정확한 EDT) → 가장 두꺼운 덩어리를 그 두께의 원으로 채운 곳 = 몸통(R = 가장 두꺼운 곳 반폭) → 나머지 가지마다 뿌리·끝·길이·두께·처짐·몸통 아래로 내려간 정도·몸에 닿은 길이를 재서: 아주 짧거나 몸에 길게 붙은 얇은 조각 = 몸통 / 몸 위쪽 둥근 덩어리 = 머리 / **몸통 아랫끝보다 아래로 내려감 = 다리** / 짧고 뾰족 = 가시 / **넓적·길쭉하고 덩어리가 처지지 않음 = 날개**(끝이 처져도 됨) / 짧고 뭉툭 = 몸통 / 몸 가운데 위로 곧게 = 귀·뿔 / 나머지 = 팔. 고치기: 가시가 3개 이상 나 있으면 아래 가시도 가시 · 날개에 닿은 작은 조각은 날개. 붙여 그린 다리는 끝 갈래로 셈(무릎 빼고). 팔 길이는 가지를 따라 잼(구불구불한 촉수).
- **능력** (`detectors/index.js`, 능력 종류는 그대로): 날개 1개 이상 → 비행(`minWings`, 옆모습 용) · 가시 5개 이상 → 돌진 · 팔·촉수 길이 ≥ R×2.2 → 원거리(8~15m, `armRanged`·`armRangedSpan`). **바뀐 규칙: 몸 아래로 내려간 긴 촉수는 다리(원거리 아님)** — 원거리는 옆·위로 뻗은 긴 팔.
- **정리**: 예전 반경 그래프 판정(`radialProfile`·`radialPeaks`, `wing*`·`peakProminence`·`limbRatio` 수치) 지움. AI 술래 그림(`ai/presetDrawings.js`): 문어 촉수를 옆으로 펼침(원거리 유지), 거미·용 주석 고침.
- **미리보기** (새 `tagger/PartThumb.js`, `TaggerView.refreshPreview`): 미리보기 칸 왼쪽에 84px 부위 그림 + "날개 2 · 머리 · 다리 2" 한 줄(글자색 = 부위 색, 범례 겸), 그림에 마우스를 올리면 규칙 설명. 번역 `part.*` 5개 언어. CSS `style.css` 맨 끝.
- **시험**: 새 `tests/fixtures/drawings.mjs`(박쥐·새·만세 괴물·큰 귀·팔 긴 거인·거미·가시 공·옆모습 용) + `tests/judge_parts.test.mjs`(부위 개수·능력·속도 25ms 미만, 실제 5ms 안팎) · AI 그림 10장 시험 · `judge.test` 촉수 시험을 새 규칙으로. npm test 88/88 · smoke errors [] · 확인 그림 `art/reference/tagger_view_parts.png`(술래 화면 전체) · `blob_tagger_preview.png`(몸통만 그림 미리보기) · `blob_attack_player.png`(몸통만 몬스터가 들이받는 1인칭). 12-03 사용자 "미리보기에 비는 부분이 많다" → 부위 그림 84px + 오른쪽 HP·키·속도·잉크 네 칸(`pv.*` 번역, 옛 `tagger.stats` 지움). 같은 날 "몸통만 글자와 네 칸 사이도 빔" → 가운데 글 칸을 글 길이만큼(`fit-content(52%)`)으로, 네 칸은 남은 너비에 한 줄(이름 위·숫자 아래). 이어서 사용자 "네 칸 크기 고정, 글에 밀리거나 겹치면 안 됨" → 네 칸 68×46 고정·늘 오른쪽 끝(`--pv-stat-w`), 미리보기 칸 높이 100px 고정, 가운데 글은 남은 너비에서 줄바꿈하고 넘치면 잘림(`.pv-text max-height`). 수치가 아직 없으면 네 칸 모두 `–` 로 자리 유지. 짧은 글·긴 글·스페인어에서 네 칸 좌표 같음 확인. 시범 코드 `art/prototypes/part_detect/`(파이썬, 참고용).
- **남은 것**: 사람 그림은 시험 그림보다 지저분함(겹친 획, 몸 앞을 지나는 팔) → 틀린 판정을 받으면 `tests/fixtures/drawings.mjs` 에 넣고 `balance.judge.parts` 조정. 판정이 바뀌어 AI 술래 몬스터 구성(원거리·돌진 비율)이 조금 바뀜 → 다음 모의전 때 확인.

### 2026-12-03 · 임시 효과음 11개 (있는 소리 편집) + 이벤트 연결
- **왜**: 사용자 "효과음 한 번에 못 뽑아주더라" → 답 "있는 소리 편집해서 임시로". 진짜 소리를 받으면 `assets/sfx/<키>.wav` 를 같은 이름으로 덮어쓰면 끝(코드·표 그대로).
- **만든 것**: 새 `tools/sfx_mix.py`(numpy, 다시 돌리면 같은 결과) — 46개 묶음과 발소리·재장전 파일을 자르고·높낮이·저역/고역·겹쳐 `jump · land · well_place · well_grown · well_erase(1초 이음매 없는 반복) · well_gone · levelup · heal · gren_ready · boss_ready · allin` (모노 44.1k, 최대 -1dB, 합 668KB). 재료는 스크립트 주석에. `boing` 은 지금 합성음 그대로, `banner`(선택)는 공지마다 소리가 나면 시끄러워 뺌.
- **연결**: `config/sfx.js SFX_DEFS` 11줄 + `LAND_MIN_VY 3`(이보다 느리게 떨어지면 착지 소리 없음 — 작은 턱·계단) · `FpsController` 새 `onJump`(땅 점프)·`onLand(낙하 속도)` · `PlayerView`: 점프·착지, WELL_GONE → well_gone, 내가 구급 상자로 회복 → heal, LEVEL → levelup(전엔 revive), 잉크병 지우는 동안 well_erase 반복(`updateErase`, dispose 때 멈춤), 지우개 수가 늘면 gren_ready · `TaggerView`: 잉크병 놓음 → well_place, 지워짐 → well_gone(혼자 시험이면 플레이어 화면만), 새 `snapSounds` — 보스 대기 끝 → boss_ready, 병이 다 자라면 병마다 한 번 well_grown, 올인 소환 성공 → allin.
- **출처**: `assets/sfx/CREDITS.md` 한 줄(재료 파일의 라이선스를 따름). `docs/ASSET_LISTS.md` 표에 '임시 있음' 표시.
- **검증**: npm test 79/79 · smoke `{"monsters":1,"errors":[]}` · 11개 파일 200. 소리 느낌은 사람이 들어 봐야 함.

### 2026-12-03 · 닉네임 글꼴 (캔버스도 화면 언어 글꼴)
- **왜**: 사용자 "닉네임 글꼴도 수정해줘" — 로비 이름표·술래 지도·머리 위 이름이 캔버스라 '주아' 고정 → 한자·가나 닉네임이 시스템 글꼴로 나옴.
- **어디**: 새 `src/client/ui/canvasFont.js`(`nameFont(px)` = CSS `--font-display` + 주아·M PLUS Rounded Heavy·ZCOOL KuaiLe 대체, `loadNameFonts`/`onFontReady` — 글꼴 조각은 이름마다 따로 불러야 받아짐, 받으면 다시 그림) · `CharacterStage`(이름표·뱃지) · `TopDownMap` 2곳 · `RemotePlayers.nameSprite` · `style.css` 기본 토큰 뒤에 두 글꼴(한국어 화면에서 일본어·중국어 닉네임도 둥글게).
- **검증**: 한국어 화면에서 닉네임 '小明ちゃん' 이 로비 이름표·HUD 모두 둥근 글꼴. npm test·smoke 통과.

### 2026-12-03 · 언어 3개 추가 (중국어 간체·일본어·스페인어)
- **사용자 결정**: 간체만(번체는 나중에 같은 방법으로 쉽게) · AI 번역 후 Steam 출시 전 원어민 검수(Steam 체크리스트 13) · 중·일은 둥근 무료 글꼴.
- **번역**: `src/shared/i18n/strings.{zh,ja,es}.js` 언어마다 파일 하나(601키, en 과 같은 순서). `strings.js` 가 import 해 `STRINGS` 에 넣고 `LANGS` 에 이름. 용어: 술래 = zh 画师 · ja 鬼 · es Cazador / 잉크병 = 墨水瓶 · インク瓶 · frasco de tinta / 증강 = 强化 · 強化 · mejora. 글이 넘치던 곳은 줄임(ja 'ボス (×2)'·'全力→巨大', es 속성 'Tipo/Base/Escudo', 'Todo → Gigante', 'Laberinto Oscuro', 'Admin').
- **새 언어 넣는 법**: `strings.<코드>.js` + `strings.js` import·`LANGS`·`STRINGS` 한 줄씩 + `ui/flags.js` 국기 한 줄 (+ 한자·가나처럼 글꼴에 없는 글자면 `style.css :root:lang(..)` 토큰 값). 새 시험 `tests/i18n.test.mjs` 가 빠진 키·남는 키·{값} 차이를 잡고, `options.test.mjs` 도 모든 언어 확인.
- **언어 고르기**: 첫 실행은 브라우저 언어 앞 두 글자가 있는 언어면 그것(zh-TW 도 zh), 아니면 en (`client/i18n.js`). 번역이 없으면 en → ko 순으로. 설정 창 언어 줄은 5개라 낱개 알약으로 줄 바꿈(`.set-choice-wrap`). 국기 SVG 중·일·스 (`flags.js`). 숫자 표시는 언어 코드 그대로 `toLocaleString`.
- **글꼴**: ZCOOL KuaiLe 400 (중국어 제목·손글씨, 1.9MB) · M PLUS Rounded 1c 500(일본어 본문)·800(제목 — 'M PLUS Rounded 1c Heavy' 라는 이름으로 400 에 등록해 font-weight 400 제목도 두껍게, 5.7MB). fontsource 조각(unicode-range)이라 그 글자가 나올 때만 받음 → 한국어·영어 사용자는 안 받음. 토큰 이름은 그대로, `style.css :root:lang(zh|ja)` 가 값만 바꿈. 중국어 본문은 기기 글꼴(微软雅黑·苹方). 스페인어는 기존 글꼴(Latin-1). 로비 이름표 캔버스도 `--font-display` 를 읽음(`CharacterStage.displayFamily`). 표·라이선스 `assets/fonts/README.md`.
- 확인: `art/reference/lang_zh_lobby.png`·`lang_ja_tagger.png`·`lang_es_title.png`·`lang_settings.png` — 세 언어 모두 시작·로비·플레이어·술래 화면 pageerror·404 0. npm test 79/79, smoke `{"monsters":1,"errors":[]}`.
- 남은 것: 원어민 검수 · 이미지 속 글자(SPAWN 버튼 그림 등 영어)는 그대로 · 캔버스로 그리는 플레이어 닉네임(탑뷰·머리 위)은 주아 그대로(닉네임은 아무 언어나 옴).

### 2026-12-03 · 석상 탑뷰에서 잘 보이게 · 공지 글 4개
- **석상 (사용자 "탑뷰에서도 잘 보이게")**: 회색 돌이 회색 바닥에 묻혀 안 띄었음 → ① `models.js maze_statue·maze_statue_head material.brighten 1.5` ② 발밑 둥근 바닥(어두운 갈색 원판 + 금테) — `themes.js maze.plaza {bigstatue r 4.8, statuehead r 2}`, `PalaceBuilder.plaza()` (테마에 plaza 가 있는 소품 종류면 자동) ③ 2D 지도 `TopDownMap.drawStatue` — 금테 원 + 밝은 돌 받침 + 칼 모양, 머리는 투구 원. 확인 `art/reference/maze_statue_topview.png`(왼쪽 3D 탑뷰·오른쪽 미니맵).
- **공지 글 (사용자 답, 12-02 목록 번호)**: 7 `player.respawn` '남은 목숨 {n}'(실제 남은 목숨 — `PlayerView` PRESPAWN 에서 `myPlayer().lives`, 사용자가 '@'로 적은 자리) · 10 `supply.drop` '구급 상자가 떨어졌어요!' · 15 `tagger.prepBanner` '몬스터를 그리고, 잉크병을 배치하세요!' · 16 `tagger.prepEnd` '이제 몬스터를 소환할 수 있어요!'. en 도 같이.
- npm test 78/78.

### 2026-12-03 · 석상·창틀 연결 (3D 7개를 게임에 넣음)
- **미로 랜드마크 석상**: `maps.js buildMaze` — 중앙 홀 가운데 `bigstatue`(57, 55.5, 받침 부딪힘 5.6×4.8, 10m) + 머리 `statuehead`(60.3, 49.6, r 1.35, 3m). `PalaceBuilder MODEL_OF`·`FALLBACK`(돌 상자·공) 한 줄씩. 시작 자리(spawn)는 석상 남쪽 z 63.5 로.
  - 머리는 처음 서쪽 팔 입구(50.8, 56.6)였는데 "큰 몸 길" 시험(초대형이 모든 방·탈출문에 감)이 막혀서 북동쪽으로 옮김. 위치 바꿀 때 이 시험(`tests/monster_nav.test.mjs`)을 꼭 돌릴 것.
- **하늘 창 틀 GLB**: `PalaceRing.fitWindowModel` — `placeModel('palace_sky_window')`(못 받으면 원래 코드 창틀). 열린 곳 높이가 하늘 창 높이(y1−y0)가 되게 키우고, 등을 벽에 붙이고, 정면 광선이 처음 닿는 판 바로 앞에 하늘(같은 skyMaterial)을 깐다. 열린 곳 비율 `themes.js palace.ring.sky.model.open {w 0.46, h 0.75, y 0.13}`.
- **레버 문**: `LeverGates.modelOr` 가 `placeModel` 을 쓰게(늦게 받은 모델도 바뀌어 들어감). 모델 손잡이는 `rotY π/2` + 각도 `[0, π−2·modelLean]` (`themes leverGate.lever.modelLean 0.5`).
- 확인: `art/reference/maze_statue_hall.png`·`maze_statue_head.png`·`maze_gate_closed.png`·`maze_gate_lever.png`·`palace_sky_window_glb.png`. npm test 78/78, smoke `{"monsters":1,"errors":[]}`.
- 남은 것: 밸런스 시뮬(궁전 기둥·미로 문·석상) 다시 돌리기.

### 2026-12-03 · 3D 7개 TRELLIS (레버 문·레버 받침·손잡이·궁전 벽 기둥·하늘 창 틀·석상·석상 머리)
- 무엇을: Gemini 그림 `art/models/<이름>/<이름>.png` 7장을 사무실 PC(RTX 4060, cuda:0) TRELLIS.2 로 `assets/models/<이름>.glb` → `config/models.js` 에 prop 한 줄씩(크기·면 수 = `docs/ASSET_LISTS.md` "12-03 3D 돌리기 지시문", anchor bottom, TRELLIS 재질). 배치·하늘 창 연결은 클라우드 세션 몫(지금 진행 중에 적음).
  - **maze_gate** (면 10000, 919KB, glb_check 1차 통과, 비율 1 : 높이 0.86 : 두께 0.26 — 6방향 `art/models/maze_gate/glb_views.jpg`; 그림에 없던 주황 자물쇠 장식·갈고리가 앞면 가운데 생김, 깨짐은 아님 → **사용자 "냅둬"(12-03): 그대로 둠**) · **maze_lever_base** (면 6000, 564KB, 1차 통과, 비율 0.95 : 높이 1 : 0.60, 그림 그대로 — `art/models/maze_lever_base/glb_views.jpg`)
  - **maze_lever_handle** (면 6000, 565KB, 1차 통과, 비율 0.96 : 높이 1 : 0.49) — 기본 씨앗은 **손잡이·막대가 두 개**로 나와 버림. 템플릿 씨앗이 고정이라 `tools/comfy_trellis.mjs` 에 `SEED=<수>` 환경변수 추가(KSampler 씨앗 = SEED + 노드 번호). SEED 1000·2000 둘 다 하나짜리 → 그림에 더 가까운 **SEED=1000** 을 설치. 경첩 블록이 아래, 막대가 −X 쪽으로 기울어진 모양(그림 그대로) — 레버 당김 애니메이션을 만들 때 회전축은 경첩(아래 블록 가운데). `art/models/maze_lever_handle/glb_views.jpg`.
  - **palace_pilaster** (면 10000, 1차 통과, 비율 폭 0.11 : 높이 1 : 깊이 0.08 → 8.6m 면 약 0.95 × 0.69) — **장식 면(아치 머리·기둥)이 GLB −Z 쪽, +Z 는 평평한 뒷면** → `maps.js` 기둥 ry 는 +Z 가 홀 안쪽이라 `models.js` 에 `rotateY: Math.PI` 로 돌려 둠(이 모델은 PalaceRing 이 이름으로 바로 씀) (`art/models/palace_pilaster/glb_views.jpg`: 1번 칸 +Z 평평, 3번 칸 −Z 장식).
  - **palace_sky_window** (면 10000, 1차 통과, 비율 폭 0.54 : 높이 1 : 두께 0.16 → 5.3m 면 2.9 × 0.85) — 그림 그대로(돌 아치·금테·붉은 보석), 앞뒤 둘 다 장식. **가운데는 뚫린 게 아니라 어두운 붉은 판** → 클라우드 세션이 PalaceRing 에 연결할 때 하늘 파노라마를 그 판 바로 앞에(또는 판을 숨기고) 그려야 함. `art/models/palace_sky_window/glb_views.jpg`.
  - **maze_statue** (면 10000, 일부러 부서진 모양인데도 **1차 통과**(`--broken-ok` 필요 없었음), 비율 폭 0.65 : 높이 1 : 깊이 0.54 → 10m 면 6.5 × 5.4) — 그림 그대로(목 부러진 갑옷 기사, 검, 받침대, 덩굴). 어깨에 검은 얼룩 무늬가 조금 진함. 앞(검)이 +Z. 배치는 클라우드 세션. `art/models/maze_statue/glb_views.jpg`.
  - **maze_statue_head** (면 10000·16000·20000 모두 "세 면 이상 겹친 모서리 26~42개"로 BROKEN → 지시대로 `--broken-ok` 로 면 10000 설치, 1MB) — 눈으로 보면 그림 그대로(녹슨 면갑·리벳·이끼·돌 볏·부서진 목 단면), 구멍·찢어짐 안 보임. 비율 폭 0.84 : 높이 1 : 깊이 0.95. 면갑이 +Z. 배치는 클라우드 세션. `art/models/maze_statue_head/glb_views.jpg`.
- 도구: `tools/comfy_trellis.mjs` 에 `SEED=<수>` (템플릿 씨앗 고정이라 같은 그림은 늘 같은 결과 → 다시 뽑을 때).
- 검증: 각 모델 6방향 `art/models/<이름>/glb_views.jpg` 눈 확인 · npm test 78/78 · smoke `{"monsters":1,"errors":[]}`.

### 2026-12-03 · 케이크 계단 마카롱을 GLB 로 (사용자 "GLB 로 바꿔")
- 무엇을: 흰 마카롱 그림(`art/models/art_macaron/art_macaron.png`, 그림 서비스 Gemini)을 사무실 PC TRELLIS.2 로 `assets/models/art_macaron.glb`(`FACES=2000` — 케이크 계단에 60개 넘게 쌓여서, 530KB, glb_check 1차 통과). `?models=macaron` 비교 사진(`art/reference/macaron_cmp_{code,glb}_{far,close}.jpg`)을 보여 주고 사용자 답 "GLB 로 바꿔" → 기본으로.
- 어디: `config/models.js` 기본 `art_macaron` = GLB 줄(TRELLIS 재질), 예전 코드 마카롱은 `MODEL_VARIANTS.code`(`?models=code`)로 옮김, 비교 묶음 `macaron` 지움 · `render/PalaceBuilder.js stack()`: 쌓기·기둥 색은 그대로(흰 GLB 에 기둥 색 85% 곱), 크기는 `fit`(지름 = solid.r×2, 한 칸 = 높이/개수)이라 쌓는 높이·밟는 윗면·충돌은 `maps.js` 데이터 그대로 + **GLB 를 못 받으면 기둥 색 원판**(fallback — 안 보이는 계단 방지). 코드 모델 파일 `render/models/macaron.js` 는 `?models=code` 용으로 남김.
- 눈 확인: 깨짐 없음, 주름·크림 결이 보임. 그림의 베이지 점이 갈색 얼룩처럼 조금 진하고 색이 코드판보다 살짝 탁함(사용자가 비교 보고 고름).
- 검증: npm test 75/75 · smoke `{"monsters":1,"errors":[]}` · 미술실 혼자 모드 헤드리스 화면(기본 주소) 오류 0, 높이·자리 비교 사진과 같음.

### 2026-12-03 · 미술실 ☆ 소품 7개 3D (조명·모빌·건조대·개수대·팔레트·붓 물통·크레파스)
- 무엇을: 사용자 Gemini 그림(`art/models/<이름>/ref_gemini.webp`·`ref_clean.png`, **그림 서비스 = Gemini**) 7장을 사무실 PC(RTX 4060) ComfyUI TRELLIS.2 로 GLB → `assets/models/art_lamp·art_mobile·art_drying_rack·art_sink·art_palette·art_brush_jar·art_crayon_box.glb`(470~780KB). `FACES=10000`(조명·건조대·개수대·모빌)·6000(장식 셋), 빠른 설정. **7개 모두 glb_check 1차 통과**(재시도 없음), 7개 다 6방향·가까이 눈 확인.
  - 눈 확인 메모: 붓 물통은 투명 유리가 **불투명한 우윳빛 파스텔 병**으로 나옴(속 물·유리 별 낙서는 사라짐, 깨짐 없음 — 사용자가 보고 불투명 유리 그림으로 다시 뽑을지 정함) · 개수대 위 붓 컵·수도꼭지·손잡이·비누통 모두 붙어 있음 · 건조대 선반 사이 틈 깨끗 · **팔레트는 세워진 채 나옴** → `ModelLibrary.normalize` 에 `rotateX` 옵션 추가, `models.js art_palette rotateX -π/2` 로 눕힘.
- 어디: `config/models.js`(7줄, 크기 = 목록 × 3: 조명 3.6·모빌 6·건조대 6·개수대 5.4·팔레트 1.5·붓 물통·크레파스 1.05) · `render/PalaceBuilder.js`(임시 도형 `FALLBACK`·`MODEL_OF`·매다는 소품 위끝 `p.top`·1인칭 전용이면 줄도 1인칭에만·줄 색 `theme.hangCord`) · `config/themes.js artroom.hangCord`(나무색 끈) · `shared/map/maps.js buildArtRoom`(`ART.dryrack·sink` 부딪힘, `ART_HANG` 잰 높이, 배치).
- 배치(사용자 답 12-03): 조명 6 = A·B·C·D·F·H 가운데 천장(위끝 9.5m, 모델 높이 3.31) · 모빌 4 = 전시실 네 모서리 천장(위끝 13.5m, 높이 6, 케이크 쪽을 봄) — 둘 다 `upper`(1인칭에만, 술래 탑뷰 안 가림) · 개수대 1 = A 북서쪽 모서리(창 옆, 5.26×4.27, 조리대 3.42) · 건조대 2 = **A·C 남쪽 벽**(A 는 x 25.5, C 는 x 72.5 — 좌우 대칭) — 답은 "A 서쪽·C 동쪽 벽"이었는데 그 벽엔 창·이젤이 있어 6m 건조대가 들어갈 자리가 없어 같은 방 남쪽 벽으로 옮김(사용자에게 알림) · 책상 장식 12 = 책상 3·큰 탁자 2 위(잰 윗면: 책상 앞 작업면 2.23 — 뒤는 선반 3.54, 큰 탁자 3.62), 부딪힘 없음.
- 검증: npm test 75/75 · smoke `{"monsters":1,"errors":[]}` (Python 없는 PC 라 임시 Node 정적 서버) · 미술실 혼자 모드에서 GLB 7개 200·콘솔 오류 없음 · 화면 `art/reference/artroom_props7_roomA.jpg`·`artroom_props7_desk_rack.jpg`·`artroom_props7_hall_mobile.jpg`.

### 2026-12-02 궁전 양옆 네모 방 (사용자 요청)
- 무엇을: 둥근 홀 서·동에 14×14m 네모 방(서 = 무기고, 동 = 보물 창고) + 6m 통로, 서·동 탈출문을 방 바깥벽으로(북문 그대로). 벽지·바닥·천장은 궁전 텍스처, 몰딩 패널·샹들리에·창·깃발·카펫·소품.
- 어디: `maps.js buildPalace`(격자 55×39, `annexes`) · `GameMap`(annexes → 둥근 벽 예외, `isFloor`→`inBounds`) · `PalaceBuilder.buildRoundHall`(방 바닥·천장, 둥근 벽 틈 = 통로 폭) · `buildCutWalls`(술래 화면에선 방 벽 3.5m — 사용자 답 "술래 화면만 벽 낮게", `themes.palace.annexCut`) · `ArchKit`(방 벽 패널, 통로 위 비움) · `TaggerCam`(`roundFitPoints` 로 탑뷰 전체 맞춤, 방 안 고르기는 3.5m 기준) · `buildMapProps upper`(방 창은 1인칭에만).
- 검증: `tests/map.test.mjs` 걷기·문·벽·몬스터 길(보스 반지름 1.6 방까지, 문은 1.4 — 1.6 은 넓히기 전에도 문 칸 앞에서 막힘) · npm test 74/74 · smoke OK · 화면 `art/reference/palace_annex_rooms.jpg`·`palace_annex_top.jpg`·`palace_annex_cutwall_fp.jpg`.
- 참고: 상자(prop_crate) 모델은 텍스처가 아주 어두워 홀·방 모두 검은 상자처럼 보임(전부터).

### 2026-12-02 · 궁전 왕좌 계단 손잡이·왕좌 올라가기
- 사용자: 계단 양옆 손잡이에 안 걸림 · 왕좌에 점프로 못 올라감. 모델을 헤드리스로 재서(`palace_throne` 3.13×3.4×2.2: 등받이 3.4 · 앉는 자리 1.12 · 발받침 0.53 / `palace_throne_stairs` 2.92×2.08×4.2: 손잡이 폭 0.37, 높이 0.85→2.1) `maps.js` 궁전: 왕좌 = 그림만 + 그림 없는 `thronepart` 셋(발받침 h 0.53 · 앉는 자리 h 1.12 tall · 등받이 h 3.4 tall), 계단 걷는 폭 ±1.08 로 줄이고 양옆 `stairrail`(h 없음 = 늘 막는 벽, 몬스터도). 시험 `tests/map.test.mjs`(발받침→자리 점프 가능·등받이 불가·자리 위에 섬·손잡이 통과 못 함).

### 2026-12-02 · 좌상단 동료 목록에 레벨·점수·증강
- 사용자: 같이 하는 플레이어 닉네임·체력·레벨·점수·증강 → 물어봄: **다른 플레이어만**(나는 왼쪽 아래 그대로) · **점수 = 결과 화면 점수를 실시간**. 서버 스냅샷 플레이어에 `sc`(새 `results.playerScore` — 결과 정산과 같은 계산, 생존 초·처치·보스·부활·피해·탈출). `Hud` 동료 줄: 이름 · Lv · n점 / 체력 / 상태 · 증강 아이콘(바뀔 때만 다시 그림). 목록은 위에서 70px 아래로. 캡처 `art/reference/hud_team.png`(봇 3명 방).

### 2026-12-02 · 보스 맞을 때 그림 스티커 펑
- 사용자 그림 `art/ui/vfx/ref_boss_hit.webp`(잉크 폭발·찢어진 종이 별·크레용 충격 별) → 새 `tools/process_vfx_art.py` → `assets/vfx/boss_hit_1~3.webp`(`vfx.boss_hit_*`). `Effects.bossHit(p, width)`: 보스·초대형(`st.kind !== 'normal'`)을 맞히면 맞은 자리(카드 0.3m 앞)에 셋 중 무작위 하나가 0.26초 동안 0.6→1.25배로 커지며 사라짐, 살짝 기울게. 크기 = 몬스터 폭×0.4 (1.4~3.2m). 값 `config/gunfeel.js monsterHit.boss*`. 일반 몬스터는 예전대로 종이·잉크 튐만. 캡처 `art/reference/boss_hit_sticker.png`.

### 2026-12-02 · 문구 정리 · 로비 위 줄 · 방 목록 줄 · 버튼 판 높이 · 재소환 줄 · 시험 방 지움
- **문구 정리(사용자 번호별 답)**: 삭제 — 봇 플레이어 안내·AI 술래 안내·READY 안내(readyHint·allReady·waitHost)·기본 규칙·혼자 테스트 안내 3개(soloRole·soloNote·stageSolo)·술래 화면 위 사용법(tagger.hint)·"Tab: 술래 ↔ 플레이어"(위·아래 둘 다, 1인칭 solo-hint 도)·빈 판정 칸 문구·"빛기둥이 탈출 문"·설정 그래픽 안내 · 줄임 — AI 난이도·역할·"READY 기다리는 중…"·"{n}명 대기 중"·"열린 문으로 탈출!"·프리셋 안내 · 유지 — PENCIL INK·"술래가 준비하는 중". 판정 칸은 안 그렸으면 "그림을 그려 주세요" 한 줄만 가운데(`.tg-preview.empty`). 문구 키·CSS 모두 삭제. **주의**: `replaceChildren(…, null)` 은 "null" 글자를 넣는다 — 빈 것은 `...(조건 ? [el] : [])` 로(이번에 두 번 나옴).
- **로비 위 줄**: 방 이름 칸이 복사~비공개 사이 꽉, 높이 36px = 복사 버튼, 비공개는 네모 칸(켜면 노랑).
- **방 목록 창 위 줄**: 방 코드 칸이 늘어나 참가 버튼이 새로고침 바로 옆.
- **버튼 판 높이**: SPAWN 판이 위로 솟아 보이던 것 → 세 판 모두 버튼 안 같은 자리(위 16~아래 59px)에 오게 그림마다 판 줄을 잰 값으로 크기·위치(`style.css` "버튼 판 높이 맞춤"), 글씨·문양 칸도 같게.
- **재소환 줄**: 잉크병 줄과 같은 틀(왼쪽 이름 칸 104px·같은 글씨체, 칸 높이 46px = 잉크병 버튼).
- **맞을 때 잉크 색**: 검은(c 0) 그림인데 흰 잉크가 튀던 것 → `mainInk` 가 PaperCutout 과 같은 규칙.
- **시험 방 2개(A의 방·MSuveq) Firebase 에서 지움**. 원인: 헤드리스에서 창을 그냥 닫으면 pagehide 가 안 와 방이 남음 → 시험 스크립트가 닫기 전에 `showTitle()`(방 나가기).

### 2026-12-02 · 여러 명 판 헤드리스 시험 (방 목록·강퇴·비공개·게임 중·SPAWN)
- 새 `tools/multi_smoke.cjs`(브라우저 3개 = 방장 A·손님 B·구경 C, 로컬 PeerJS 서버 + 진짜 Firebase 방 목록) · `tools/multi_smoke_quick.cjs`(2명: 비공개 코드 들어가기→강퇴→다시 들어가기). 준비: `python3 -m http.server 8765 &` + PeerJS 서버(`npm i peer` 후 `PeerServer({ port: 9000, path: '/' })`, 저장소 밖 아무 폴더). 그래픽 '끄기'로 돌림(소프트웨어 렌더링 3개가 느림 — 이 클라우드에선 3개짜리는 가끔 시간 초과).
- 결과(12-02): ① B 가 목록에서 A 방 보고 눌러 들어감 ✓ ② 강퇴 → B 에 "방장이 방에서 내보냈어요" + 시작 화면, A 참가자 1명 ✓ ③ 비공개로 바꾸면 목록에 🔒, 코드로 들어감 ✓ ④ A(술래) 시작 → C 목록에서 "게임 중" 회색·못 누름 ✓ ⑤ SPAWN 눌러도 도화지·버튼 줄 위치 그대로(전후 픽셀 같음) ✓ ⑥ 방장 나가면 목록에서 사라짐 ✓ · 강퇴 뒤 다시 들어가기 ✓. 처음 실패 2개는 시험이 느려 시간 초과였음(기다림 90초로).

### 2026-12-02 · E 길게 진행 링 그림
- 사용자 그림 `art/ui/erase_ring/ref_erase_ring.webp` → 새 `tools/process_ring_art.py`(흰 배경·가운데 흰 구멍도 투명, 위 지우개 포함 정사각) → `assets/ui/erase_ring/empty.webp`·`fill.webp`(`ui.ring_empty|fill` → main.js `art-ring-*`). `.revive-ring`(잉크병 지우기·부활 둘 다 같은 링): 빈 링 92px 깔고 `::after` 채움 링을 conic-gradient mask 로 진행(--p)만큼 시계 방향. 그림 없으면 예전 초록 링. 캡처 `art/reference/erase_ring.png`(62%).

### 2026-12-02 · 방 만들기·참가하기 화면 다시
- 사용자: 방 만들기 창 대신 **예전처럼 바로 방(로비)으로**, 비공개 체크는 로비 위 ⚙ 왼쪽에 → `LobbyView.roomControls()`(방장·멀티만): 방 이름 칸(비우면 '○○의 방') + ☐🔒비공개 → `App.setRoom` → 방 목록에 바로 반영(공개↔비공개는 목록 id 가 달라 지우고 새로 올림). 방 만들기 창(`createRoomModal`)·문구(room.createTitle·public·publicHint·create·codeLabel)·CSS 삭제.
- 참가하기 창: 방 코드 칸 + 참가 버튼을 맨 위 새로고침·빠른 참가와 같은 줄·같은 높이로(왼쪽). 비공개방을 누르면 그 아래에 "🔒 ○○ — 방 코드를 넣어 주세요".
- 캡처 `art/reference/room_list.jpg`·`room_create.jpg`(로비 위). smoke 통과.

### 2026-12-02 · 술래 버튼 판 그림 (SPAWN·보스·올인·잉크병)
- 사용자 그림 원본 `art/ui/buttons/ref_spawn_boss_allin.webp`·`ref_inkwell.webp` → 새 `tools/process_button_art.py`(흰 배경·✦ 워터마크, 판과 왼쪽 문양 칸을 나눔 — 판의 문양 자리는 크레용 결로 메움) → `assets/ui/buttons/{spawn,boss,allin,inkwell}.webp` + `*_emblem.webp`. CSS(`style.css` 끝 "술래 화면 버튼 판 그림"): 판은 늘려 깔고 문양 칸은 높이에 맞춰 원래 비율로 왼쪽에 → 좁은 3분의 1 버튼에서도 문양이 안 찌그러짐. 보스·올인 꺼짐 = 흐리게, 켬 = 노란 빛. 잉크병 버튼은 🧪 아이콘 숨김(판에 병 있음). 캡처 `art/reference/tagger_buttons_art.png`.

### 2026-12-02 · 미술실 벽 그림 (아이들 낙서 6장)
- 사용자 압축 `artroom_taped_drawings.zip`(마스킹 테이프로 붙인 낙서 6장, 투명 PNG) → 물어봄: **방마다 나눠서 · 한 변 5m**. `assets/tex/artroom/wall_1~6.webp`(1024px), 비교 시트 `art/textures/artroom_wall/artroom_tape_sheet.png`.
- 새 `render/WallArt.js` `buildWallArt(scene, map, theme.wallArt)`: `ArchKit.roomWallPlaces` 후보 중 그림 폭만큼 뒤가 벽인 곳, 창(artwindow)·문·키 큰 소품을 피하고 서로 8m 이상 떨어진 최대 16자리에 6장을 번갈아, ±4° 삐뚤게, 가운데 높이 5.4m. 충돌 없음. 값은 `themes.js artroom.wallArt`. 지금 16장.
- 이미지 6장(약 1.3MB)이 시작할 때 다른 이미지와 같이 받아짐(맵과 상관없이) — 무거우면 나중에 미술실만 받게.
- 캡처 `art/reference/artroom_wall_drawings.jpg`.

### 2026-12-02 · 몬스터 맞는 효과 (추천 1+2)
- 사용자: 깜빡임 말고 맞는 이펙트 → 제안 5개 중 **1 종이·잉크 튐 + 2 흔들림**. 값은 `config/gunfeel.js monsterHit`(조각 수·크기·속도·퍼짐·수명·흔들림 시간·납작함·기울기).
- 튐: `Effects.hitBurst(point, dir, inkHex)` — 맞은 자리에서 총알 방향으로 잉크 방울(스프라이트, 그 몬스터 그림에서 가장 많이 쓴 색 = `MonsterRenderer mainInk`) + 종이 조각(쓰러짐 연출의 paperScrap 재사용).
- 흔들림: `MonsterRenderer.flash(id, { point, dir })` → hitT, 맞은 쪽 반대로 휘청 + 납작했다 펴짐(스프링 2번). 내 총알만(남의 총알은 몬스터 id 를 몰라 번쩍도 없음 — 예전과 같음).
- 방향 소리 `_panner` 가 깨진 값(NaN)이면 가운데로(시험 중 발견).
- 검증: 헤드리스에서 flash 직접 불러 잉크 7·종이 4·hitT 1 확인, `npm test` 73/73. 실제 손맛은 사람 판에서.

### 2026-12-02 · 잉크병 아이콘 · 구급상자 화살표 없앰
- 잉크병 표시(HUD "잉크병 n/max"·술래 잉크병 버튼)의 🧪 → 게임 속 잉크병 모델(`prop_inkbottle.glb`)을 헤드리스로 찍은 아이콘 `assets/ui/icons/inkwell.webp`(`ui.inkwell`, 128px). 알림 문구(놓았어요·지웠어요)의 🧪 는 그대로.
- 구급상자 위치 화살표(위쪽 가운데 고정 화살표)는 사용자 요청으로 **없앰**(`Hud` crate·`PlayerView.crateGuide`·CSS 삭제). 상자는 빛기둥으로 보인다.

### 2026-12-02 · 미로 탈출문 앞 통로 넓힘
- 사용자: 벽 중간만 깎으면 이상 → "복도를 실제로 넓힘" 선택. `maps.js widenApproach(cells, W, H, door, 1)`: 문 앞에서 안쪽으로 한 줄씩 통로 양옆 벽 칸을 바닥으로(방에 닿으면 멈춤, 넓힌 칸 바깥 벽 한 칸은 남김), 문 바로 앞 실제 빈 폭을 `door.approach`(m)에. 미로 세 문 모두 10m(서·동 넓힘, 북은 원래 5칸). 문틀은 `EscapeGate.frameHeight(hw, approach)` 로 통로보다 넓으면 통로 폭에 맞춰 줄임(문 구멍이 문 칸보다 약간 좁아짐 — 가장자리 0.5m). `gateFootprint` 도 같은 높이. 보이는 것 = 부딪힘. 전·후 `art/reference/maze_door_widened.jpg`.
- 맵 모양이 바뀜(서·동 문 앞 통로 2칸씩) → 밸런스 모의전은 안 돌림(영향 작다고 봄 — 필요하면 `node tools/sim.mjs --maps maze`).

### 2026-12-02 · 타이머 바 · 프리셋 창 단순화
- **타이머 바**(사용자 그림, 원본 `art/ui/timer/ref_timer_bar.webp`): 새 `tools/process_timer_art.py` → `assets/ui/timer/frame.webp`(시계·지우개 달린 틀)·`fill.webp`(빨강→주황 크레용, 채도로 투명). 새 `client/ui/TimeBar.js`(남은 비율만큼 clip-path 로 오른쪽부터 깎음, 1분 아래·문 열림이면 깜빡) → 1인칭 HUD 시간 오른쪽(`.hud-timerow`)·술래 화면 머리줄 시간 옆. 준비 시간엔 가득. 그림 없으면 CSS 기본 막대. 캡처 `art/reference/timer_bar.jpg`.
- **내 프리셋 창**(사용자): 칸 자체를 누르면 "시작할 때" 고르기(최대 3), 오른쪽 위 ✕(동그라미 없이)로 삭제, 체크박스·◀▶🗑 줄 없앰(순서 바꾸기도 빠짐), 안내 한 줄로.

### 2026-12-02 · 대기방 구역 나누기 · 방장만 표시 · 강퇴
- **구역 판**(사용자: 카테고리 구분이 안 됨): 참가자 / 역할 / 봇·AI / 맵 / 경기 규칙(경기 시간·술래 준비 시간·방장 규칙) 을 각각 판(`.lobby-sec`)으로, 제목은 노란 글씨. **방장만 바꾸는 구역(봇·AI·맵·경기 규칙)은 오른쪽에 👑방장만** 표시, 손님에겐 흐리게(`locked`). `LobbyView.section()`. 맵 제목의 "(방장이 고름)" 은 뺌.
- **강퇴**(사용자): 방장이 참가자 줄 오른쪽 ✕ → 확인 → `MSG.KICK` → 서버(`GameServer`)가 방장·로비일 때만, 대상에게 'err.kicked' 알림 뒤 0.2초 있다 연결을 끊음(끊기면 onLeave 가 로비에서 뺌, 내 PC 연결은 못 끊음). 시험 `tests/server.test.mjs` 강퇴 1개.
- **빠른 참가**: 방 목록 창 위 ⚡ 버튼(바로 들어갈 수 있는 첫 공개방) — 방 목록 작업에 포함.
- 캡처 `art/reference/lobby_sections.jpg`(가짜 로비 상태). `npm test` 73/73.

### 2026-12-02 · 방 목록 (공개·비공개방, 참가하기 목록)
- **사용자 결정**: 주기적 갱신 없음 — 바뀔 때만 쓰고(만들기·인원·맵·시작·끝) 방장이 나가면 지움. 찾는 사람은 새로고침으로 다시 읽음. 대기 중 최신순 → 게임 중·가득 찬 방은 회색 맨 아래. 비공개방 = 맨 왼쪽 자물쇠, 누르면 방 코드 입력. 방 이름은 만들 때 입력(비우면 '○○의 방').
- **저장소** 새 `src/net/firebase/FirebaseRest.js`(익명 로그인·요청 — `FirestoreGallery` 에서 빼냄) · 새 `src/net/rooms/`(`RoomDirectory` 인터페이스 + `FirestoreRooms` + `NullRooms`, Steam 때 로비 목록으로 교체 한 줄). Firestore `rooms/{id}` — 공개방 id = 방 코드, 비공개방 id 무작위·코드 '' (목록에 코드 안 나감). `firestore.rules` 에 rooms 규칙 추가 → **사용자가 Firebase 콘솔 → Firestore → 규칙 탭에 파일 통째로 붙여 넣고 게시해야 방 목록이 동작**(그 전엔 올리기가 거부돼 목록이 비고 코드 입력은 됨).
- **App**: `createRoom(name, { roomName, priv })` → `roomInfo` · `syncRoom` 이 로비 상태(인원·맵)·경기 시작(게임 중)·끝(대기)에서 바뀐 게 있을 때만 올림(한 번에 하나) · `teardownNet` 에서 지움 · 창 닫기(pagehide)는 keepalive DELETE. 목록에서 누른 방이 안 열리면(peerUnavailable·timeout) 그 방을 지우고 새로고침.
- **화면** 새 `client/ui/RoomViews.js`: 방 만들기 창(이름·🌐공개/🔒비공개) · 방 목록 창(새로고침·⚡빠른 참가·목록·코드로 들어가기). 캡처 `art/reference/room_list.jpg`·`room_create.jpg`(가짜 목록).
- **검증**: `tests/rooms.test.mjs` 5개(가짜 fetch — 만들기/고치기 요청 모양, 비공개 코드 숨김, 정렬·12시간 숨김, keepalive 지우기), `npm test` 72/72. 진짜 Firebase 로는 규칙 게시 뒤 사람 판에서 확인 필요.

### 2026-12-02 · 구급상자 화살표 · 증강 카드 글씨 · 설정 창(잉크선 뺌·언어 옮김)
- **구급상자 위치**(사용자): 화면 가장자리 8곳을 옮겨 다니는 세모 → 화면 위쪽 가운데(시간·잉크병 줄 아래)에 고정된 초록 화살표(SVG)가 상자 쪽으로 돈다, 상자가 있는 동안 늘 보임(`Hud` crate, `style.css .hud-medkit`).
- **증강 그림 카드에 마우스 올리면 글씨 사라짐**: hover 때 drop-shadow 필터가 바뀌며 rotate 와 같이 다시 그려지면서 글씨가 빠짐 → 그림 카드는 필터 그대로, 기울이지 않고 위로만 + will-change (헤드리스에선 카드가 바로 닫혀 재현 못 함 — 사람 확인).
- **설정 창**: '잉크 선' 줄 삭제·늘 꺼짐(예전에 켜서 저장한 값도 지움, `GraphicsSettings`). **언어 고르기를 설정 창 맨 위로**(국기+이름), 시작 화면·로비 구석 국기(`langPicker`) 삭제. 흰 이름 없이 노란 구역 제목 옆에 버튼(`secChoice`), 언어·화면 묶음 폭 같게(236px). 시작 화면은 언어가 바뀌면 다시 그리므로 설정 창이 열려 있었으면 다시 연다.

### 2026-12-02 · 미로 탈출문 파묻힘 · "클릭해서 시작" 없앰
- **탈출문**: 문틀 GLB 는 문 구멍(6m)보다 양옆 3m·방 쪽 1.7m 더 커서 문 앞 복도 옆벽·벽 윗면 캡에 파묻혔음 → `EscapeGate.gateFootprint(door)`(문틀이 차지하는 바닥 사각형, 문틀 높이 비율로 — 잰 값 상수 FRAME_HALF_W·BACK·FRONT) 와 겹치는 벽 칸을 깎아 남는 가장 큰 조각만 그림(`SceneBuilder rectOf` — 벽·캡·걸레받이·외곽선 같이, 안쪽 캡도). 충돌은 칸 그대로(깎인 자리는 문틀이 채움). 둥근 궁전은 제외, 미로·미술실에 적용. 전·후 `art/reference/maze_door_unburied.jpg`. 남은 것: 탑뷰에서 아치 위 모서리에 작은 빈 틈.
- **"Click to play" 안내 화면 없앰**(사용자): `PlayerView` lockHint·문구 3개·CSS 삭제. 화면 첫 클릭은 여전히 마우스 잠금만(브라우저 규칙). 1인칭으로 돌아올 때(Tab) 바로 잠금 시도.

### 2026-12-02 · 술래 3D 뷰 블룸 끔
- 사용자 캡처(미술실 탑뷰 흰 벽·바닥이 하얗게 번짐) "탑뷰도 모든 맵 빛 반사 없게, 선명하게만" → `TaggerCam` 의 후처리 `bloom: 0`(탑뷰·따라가기 모두, 모든 맵). `PostRenderer.present` 는 bloom 0 이면 밝은 곳 뽑기·흐림 4번을 건너뜀(빠름, rtA 만 비움). 1인칭 화면 블룸은 그대로. 전(위)·후(아래) `art/reference/topview_nobloom_before_after.jpg`.

### 2026-12-02 · 로고 교체 (종이 찢어진 로고 2번 + 팝업 틀 B)
- **사용자**: 압축 묶음 `ink_escape_torn_logos.zip`(로고 5종 + 시작 화면 팝업 틀 3종 + 적용 설명) 중 "2번" → 물어봄 → **2번 랜섬노트 콜라주 로고 + 틀 B(크라프트 스케치북)**, **바로 교체·옛 로고 백업**.
- `assets/ui/logo.webp` = 2번 로고(옛 것 `assets/ui/logo_v1.webp` — 되돌리려면 이름만 바꾸면 됨) · `assets/ui/title_card_frame_b.webp`(`ui.title_card` → main.js `art-title-card` → `style.css` 맨 끝: 한 장을 100% 100% 로, 9-slice 아님 — 테이프가 모서리 칸을 넘어감). 묶음의 설명서·5종 비교는 `art/ui/title/`(다른 로고·틀 A·C 로 바꾸고 싶으면 거기 CSS 그대로).
- **검증**: 헤드리스 시작 화면 캡처 `art/reference/title_logo2_frameB.jpg`, smoke 통과.
- (이어서) 사용자 "조작법·설정이 아래 그림(빨간 낙서·찢긴 띠)과 겹침" → 카드 안쪽 여백 위 44·아래 88px 로 내용을 위로. 이어서 "언어 바꾸는 것만 살짝 내려" → `.title-top` margin 6px 0 -6px (국기만 16px 아래, 로고 자리 그대로).
- (이어서) 대기방 참가자 줄이 테두리에 딱 붙음 → `.member` 여백 7·14px·최소 높이 40px, 줄 간격 6px. 프리셋 버튼 끝의 "null" 글자 → `replaceChildren` 은 null 을 글자로 넣어서 고른 그림이 없으면 빼게(`screens.js refreshPresetBtn`).

### 2026-12-02 · 프리셋 그림 넣기 · 멀리서 모자 깨짐
- **프리셋 그림** (사용자 Gemini 3장, 원본 `art/ui/presets/ref_panel|card|icons.webp`) → 새 `tools/process_preset_art.py`(증강 도구 함수 재사용: 흰 배경·✦ 워터마크) → `assets/ui/presets/panel|card|album|pin|ribbon.webp` + `assets/ui/icons/eraser.webp`(코드 SVG 대신). 카드는 왼쪽 스프링 틈으로 배경 지우기가 종이 안으로 새서 몸통은 불투명으로 메움. CSS: `art-preset-panel`(창 9-slice, 820px) · `art-preset-card`(칸 = 공책 종이, 고른 칸은 노란 빛) · 대기방 버튼 앨범 아이콘·고른 수 압정 · "시작할 때" 압정 · 결과 화면 리본. 캡처 `art/reference/preset_modal.jpg`.
- **멀리서 모자·목도리 깨짐** (사용자 캡처): Tripo 텍스처는 조각(UV 섬)이 빽빽해 멀리서 쓰는 작은 밉맵에서 옆 조각 흰 털이 섞여 흰 줄·점 → 캐릭터 재질만 밉맵 단계를 2 덜 내림(`CHARACTER.material.mapBias -2`, `ModelLibrary capLight` 가 map_fragment 의 texture2D 에 bias). 비교 `art/reference/character_far_hat_before_after.jpg`. 아주 멀면 살짝 반짝일 수 있음 — 그러면 -1.5 로.
- **검증**: `npm test` 67/67, smoke 통과.

### 2026-12-02 · 술래 화면 정리 2 · 캐릭터 번쩍임 없앰
- **술래 화면** (사용자 캡처): 맨 위 DIRECTOR 띠 뺌(잉크 게이지가 맨 위) · 색 칸을 오른쪽 줄 폭(`--palw` = 책상 폭의 24%, 120~170px)·세로 꽉(최대 420px)으로 키움 — `ColorPicker({ fit: true })` 가 화면 크기대로 캔버스를 다시 만들어 흐리거나 동그라미가 찌그러지지 않음(캔버스 자체 크기가 칸을 밀어 넓히지 않게 `min-width:0`·`width:0; flex:1 1 0`) · 지우개·휴지통 버튼 = 색 칸과 같은 폭, 높이 44px.
- **캐릭터가 하얗게 빛남** (술래 화면·1인칭 모두): 흰 털이 조명을 받아 블룸 문턱(`PostRenderer threshold 0.85`)을 넘어 번졌음 → 캐릭터 재질만 조명 받은 색을 채널마다 0.78 이하로 누름(`ModelLibrary capLight`, `models.js CHARACTER.material.maxLight`) — 번짐·반짝이는 하이라이트 없음, 흰색은 그대로. 토끼 4색은 색을 바꾸며 재질을 복사하므로 그 뒤에 다시 적용(재질 복사 때 onBeforeCompile 은 안 따라감 — 표시는 userData 가 아닌 `m._maxLight`). 비교 `art/reference/character_noglow_before_after.jpg`.
- **보류 (사용자 12-02)**: 궁전 잉크병 숨기기 · 마카롱 3D(이 PC 에서 안 함).
- **검증**: `npm test` 67/67, smoke 통과, 헤드리스 술래 화면·따라가기 카메라 캡처.

### 2026-12-02 · 프리셋·술래 화면 (사용자 요청 + 답: 대기방에서 3장 · 칸은 누르면 놓기+× · 5색 빼고 색 칸만 · SPAWN|보스|올인)
- **내 프리셋** 새 `client/state/PresetStore.js` (8칸, 이 PC localStorage `ink.presets.v1`, 순서·삭제·"시작할 때" 최대 3장 — Steam 때 같은 함수로 서버 저장) · 새 `client/ui/PresetView.js` (`presetModal` 8칸 창: ◀▶ 순서·🗑·"시작할 때" 체크 / `presetSaveButton` 결과 화면 "+ 프리셋"). 대기방 오른쪽 "🖼 내 프리셋 (n/8) · ★n" 버튼(누구나). 결과 화면: 술래 본인(혼자 테스트 포함) 그림마다 "+ 프리셋"(`LikeStrip` canSave, 좋아요 저장소 없어도 뜸 — `App.likeStrip`). 같은 그림 = 같은 id 라 다시 써도 좋아요가 쌓임. 잉크는 똑같이.
- **재소환 칸** (`TaggerView`): 칸 번호 고정(빈칸 null) · 경기 시작 때 "시작할 때" 프리셋으로 채움 · **빈칸을 누르면 지금 도화지 그림이 그 칸에**(잉크는 소환할 때) · 채운 칸은 누르면 놓기(예전대로) + 모서리 × 로 비우기 · 도화지에서 소환한 그림은 첫 빈칸에(다 차면 예전처럼 맨 앞에 넣고 밀어냄).
- **색 칸**: 5색 버튼·🎨 팝업을 빼고 채도·밝기 네모 + 색상 막대가 오른쪽 줄에 늘 보임(`ColorPicker` 에 크기 옵션 `{w:74,h:250}`), 지우개 든 동안 흐리게. **지우개** 아이콘 `assets/ui/icons/eraser.svg`(코드로 그린 SVG, `ui.eraser`) — 사용자 그림 오면 교체.
- **SPAWN | 보스 | 올인** 3분의 1씩(`.tg-spawnrow`, 보스 보라·올인 주황, 켜면 꽉 찬 색). 오른쪽 위 작은 버튼은 뺌.
- **증강 카드 위치**: 플레이어 = 화면 정중앙, 술래 = 탑뷰(왼쪽 칸, 머리줄 아래) 위아래·좌우 가운데 (`style.css .aug-pick` — `translate` 속성이라 pop 애니메이션과 안 부딪힘).
- **검증**: `npm test` 67/67, smoke `{"monsters":1,"errors":[]}`, 헤드리스 캡처 `art/reference/tagger_panel_presets.jpg`·`preset_modal.jpg`·`aug_center_tagger.jpg` (프리셋 3장이 재소환 칸에 미리 들어간 것 확인).

### 2026-12-02 · 사용자 10개 요청 + 벽 안 채우기
- **케이크 위 사격** (5): 원인 둘 — ① 몬스터 원기둥 판정이 들어가는 한 점 높이만 봐서, 위에서 비스듬히 쏘면 머리 위로 들어가 빗나감 처리 → 원기둥 구간 ∩ 높이 구간으로(`PlayerView.raycast`) ② 날아오른 몬스터의 맞는 높이가 땅에 남음(`MonsterRenderer.targets()` 에 group.position.y). 덤: 총알이 키 큰 소품을 2D 로만 봐서 윗면 위로 지나가도 막혔음 → `GameMap.shotDistance`(높이까지, 윗면에 내려앉으면 멈춤). 시험 `tests/map.test.mjs` 하나 추가.
- **쓰러진 카드** (4): 발을 축으로 넘어가 몸 길이만큼 고리 밖에 누웠음 → 넘어가는 만큼 뒤로 당겨 누운 카드 가운데 = 쓰러진 자리(`RemotePlayers.fallCard`). 높은 곳에서 쓰러지면 카드·고리도 그 높이.
- **대기방 이름표** (7): 한 줄이 최대 폭을 넘으면 판째 줄여 친구 이름이 작아졌음 → 두 줄(이름 / 🎲역할·배지), 글자 크기 그대로(`CharacterStage` makePlateTexture `h1`).
- **방향 소리** (9, 사용자 (나) 전부): 위치 있는 소리는 HRTF `PannerNode`(거리 감쇠는 예전 `_near`, 패너는 방향만, 0.6m 안은 가운데 — `config/sfx.js SPATIAL`). 듣는 자리·방향 = 지금 카메라(관전 중이면 보는 사람). **다른 플레이어 총소리** 새로(`WorldRenderer` EV.SHOT, far 45m). 술래 화면은 예전처럼 소리 없음(SILENT).
- **2단 점프 뽀잉** (10): 합성음(`Sfx._synth('boing')`, 값 `config/sfx.js SPRING`), `FpsController.onAirJump`. 만화 소리 금지의 예외(사용자 12-02).
- **미로 벽 횃불** (1): 맵 데이터 횃불 자리 60개 중 섞인 순서로 17m 이상 떨어진 20개만 `t.lit`(maps.js) — 나머지 자리는 그대로라 다른 벽 장식 배치 안 바뀜. 테마 `torches: 'lit'`·`torchFlame`(샹들리에와 같은 작은 불꽃+빛무리, `FlameSprites.addFlameAt`)·`torchPool`(벽·바닥 빛 번짐 한 덩어리, 새 `render/TorchPools.js`). 진짜 조명 없음. 술래 지도 횃불 빛도 켜진 것만(`DungeonKit.litTorches`). 캡처 `art/reference/maze_torch.jpg`.
- **벽 덩어리 안 채우기** (12-02 추가): 벽은 바닥에 닿은 칸만 그려 탑뷰에서 덩어리 안이 바닥처럼 보였음(데이터는 벽 — 놓기는 원래 막힘) → 안쪽 벽 칸도 윗면 캡(`SceneBuilder` innerCells, 미로 1079칸, 그리기 +0). 그리고 술래 탑뷰 클릭이 벽 윗면·옆면에 먼저 닿으면 그 너머 바닥을 고르지 않게(`TaggerCam` pick). 캡처 `art/reference/maze_top_filled.jpg`.
- **준비 시간에 소품 늦게 뜸** (8): 소품 GLB 가 lazy 라 경기 시작 뒤에 받았음 → 로비에서 고른 맵 장면을 화면 밖에서 한 번 만들어(그리지 않음) 모델·텍스처를 미리 받음(새 `client/player/MapPreload.js`, `screens.js` 로비). 헤드리스 확인: 미술실 고르면 로비에서 art_*.glb 10개 받고 시작 뒤 0개.
- **좋아요** (2(가)): 결과 화면이 열려 있는 동안 4초마다 수를 다시 읽어 남이 누른 것도 보임(`LikeStrip.poll`, `config/gallery.js pollSec`). (나) 저장 문제는 아니라고 사용자 확인. (다) 프리셋은 질문 중.
- **검증**: `npm test` 67/67, smoke `{"monsters":1,"errors":[]}`, 미로·미술실 헤드리스 캡처. 사람 판 확인은 "의논 중"에.

### 2026-12-01 · 증강 아이콘 20개 · 증강 창·카드 그림
- **사용자**: 증강 20종은 지금 것 유지 → 아이콘·창 배경 프롬프트 받아 Gemini 로 8장(아이콘 줄 4장 + 창 2 + 카드 2) 보냄. 원본 `art/ui/augments/ref_*.webp`.
- **도구** 새 `tools/process_augment_art.py` (Pillow·numpy, `python -I tools/process_augment_art.py`): 가장자리에서 이어진 흰 배경만 투명(그림 안 흰색은 남김, 경계 흰 번짐 뺌) → 아이콘 줄을 투명 틈으로 5개씩 잘라 정사각 160px → `assets/ui/augments/<키>.webp`, 창 1100px·카드 420px.
  - **워터마크 ✦**: 지우고 메우면 테두리가 번졌다 → Gemini 별은 반투명 흰 별(astroid)이라 모양·투명도로 원래 색을 거꾸로 계산. 자리(오른쪽 120·아래 116 + dx·dy)·반지름은 그림 종류마다 매끈해지는 값으로 맞추고(아이콘 줄 / 창·카드), 투명도는 눈으로 비교해 0.30 (`WM_STRIP`·`WM_OTHER`). 다른 크기 그림이면 다시 맞춰야 할 수 있음.
- **게임**: `config/assets.js` `aug.<키>` 20개(카드·HUD·술래 화면이 자동으로 그림 사용) + `ui.aug_panel_player|tagger`·`ui.aug_card_player|tagger` → `main.js` 가 `--img-aug-*` 변수·`art-aug-*` 클래스. `style.css`: 창·카드를 9-slice(border-image — 모서리·토끼 귀·악마 뿔은 그대로, 가운데만 늘림, outset 으로 레이아웃 크기 그대로). 고른 카드는 노란 빛 테두리(drop-shadow). 술래 창은 그림이 바깥으로 나와 top 132px·폭 44vw 로.
- **검증**: `npm test` 66/66. 브라우저에서 레벨업 카드(플레이어)·술래 카드 띄워 캡처 `art/ui/augments/shot_player_pick.jpg`·`shot_tagger_pick.jpg`.

### 2026-12-01 · 플레이어 = 토끼 4색 (1P 빨강·2P 노랑·3P 초록·4P 파랑)
- **사용자**: "플레이어 캐릭터 4종을 모두 토끼로, 모자·목도리 색만 다르게, 안 고르고 무작위로 하나씩 — 1P 빨강 2P 노랑 3P 초록 4P 파랑" → 물어봄 → **로비에 들어오면 빈 번호 중 무작위, 방에 있는 동안 유지** · 색은 **술래 화면**에도 · 예전 모델은 **남겨 둠**. 이어서 "캐릭터 고르는 칸·참가자 얼굴 빼기", "술래 화면 이름표(카드) 배경을 그 색, 얼굴은 그 색 모자 토끼", "술래 화면에서 캐릭터 둘레에 그 색 동그라미 — 늘 가운데, 잘 따라다니게", "모자에 흰 점 안 보이게 깔끔하게".
- **캐릭터 키** = `rabbit_red|yellow|green|blue` (`shared/protocol.js PLAYER_COLORS·PLAYER_ANIMALS·speciesOf·playerSlot·playerColor`). 술래는 그대로 `devil`.
- **모델**: `config/models.js` 에 `{ base: 'rabbit', tint }` 4줄 → `ModelLibrary` 가 토끼를 한 번 받아 복제하고 텍스처의 모자·목도리 색만 바꿈. 토끼만 시작할 때 받고 시바·곰·고양이는 lazy(파일만 남김).
- **색 바꾸기** 새 `render/HatTint.js`: 주황(색상 15~60°, 채도·밝기 문턱)만 목표 색상으로(명암 그대로) → 조각 가장자리의 연한 주황 테두리도 3칸까지 같이(`growEdges` — 3D 에서 흰 점처럼 비치던 것) → 모자 안 작은 흰 점(원래 주황 모자에도 있던 회색 테두리 흰 동그라미 등)은 둘레 9×9 의 62% 이상이 모자면 둘레 색 평균으로 메움(`fillSpecks`, 누적 합이라 1024² 도 빠름). 눈·볼·분홍 귀는 그대로(확대 비교 `art/models/rabbit_colors/`).
- **종마다 하나인 것**: 1인칭 앞발(`createViewModel` → 토끼 앞발), 초상화(`drawAnimalFace` — 토끼 초상화를 그 색으로), 쓰러짐 종이 그림(`RemotePlayers.koTexture` — 그 색으로), 임시 도형(`ANIMAL_LOOK` 에 4색 — 모자·이름 색).
- **로비** (`server/Lobby.js`): 들어올 때 빈 색 중 무작위(`freeAnimal`, `new Lobby({ rng })`), 역할을 바꿔도 그대로. 봇은 남은 색. 화면(`ui/screens.js`): 캐릭터 고르는 칸·참가자 얼굴 지움 — 내 캐릭터는 단상에. 이름 `animal.rabbit_*` ko·en ("1P 빨강 토끼"…).
- **술래 화면**: 플레이어 카드 배경 = 그 색(`TaggerView` `--pc`, `style.css .tg-prow.tinted`), 얼굴 = 그 색 모자 토끼. 3D(`WorldRenderer` 가 술래 화면일 때 `RemotePlayers({ markers: true })`): 살아 있는 플레이어 발밑에 그 색 고리(반지름 0.62~0.82m) — 몸과 같은 보간 좌표로 매 프레임 놓아 늘 가운데. 미니맵 점도 그 색(`ANIMAL_LOOK.label`).
- **시험**: 로비 시험(무작위로 서로 다른 4색, 역할 바꿔도 그대로)·봇·방장 이전 시험을 새 키로. `npm test` 66/66. 브라우저: 로비 단상 빨강 토끼(흰 점 없음) 캡처 `art/models/rabbit_colors/lobby_red.jpg`, 4색 얼굴·텍스처 `faces_4.jpg`. **술래 화면의 카드 색·발밑 고리는 화면으로 못 봄**(미리보기 창이 자주 닫힘) — 사용자 확인 필요.

### 2026-12-01 · 로비: 술래(악마) 안내 글씨를 넓게
- **사용자**: 술래를 고르면 악마 카드 옆 "술래는 악마 캐릭터만 쓸 수 있어요."가 좁은 칸에서 세 줄로 꺾임 → 길게. `screens.js` 안내에 `animal-note`, `style.css` `.animal-btns > .animal-note { grid-column: 2 / -1 }` (카드 옆 남은 4칸을 다 씀, 가운데 높이). 화면 확인은 못 함(방 만들기는 PeerJS 서버가 필요) — 사용자 확인.
- 같은 때 물음: "봇 1명 이상일 때만 난이도" → 물어봄 → "봇이나 AI 술래가 있을 때" = 이미 그렇게 동작(사진은 AI 술래가 빈 술래 자리를 맡아서 보였던 것). 코드 변경 없음.

### 2026-12-01 · 증강 중첩 없앰
- **사용자**: "증강들 중첩 안 되게". `config/balance.js aug.*.max` 를 모두 1 로 (예전 수치형 2·효과형 1). `SupplySystem.offer` 가 이미 max 에 닿은 증강을 카드에서 빼므로, 한 번 고른 증강은 다시 안 나온다(플레이어 레벨업 3번·술래 카드 3번 < 증강 10종이라 카드가 모자라지 않음). 관리자 옵션 "최대 중첩"으로 다시 늘릴 수 있음.
- 시험 추가(`tests/supply.test.mjs`): 모든 증강 max 1 · 가진 증강은 카드에서 빠짐. `npm test` 65/65.

### 2026-12-01 · 술래가 색을 많이 쓰면 튕기던 것 (큰 메시지 나눠 보내기)
- **사용자**: "술래가 컬러 많이 쓰면 튕기는 듯, 술래 자꾸 팅겨".
- **원인**: PeerJS json 연결(`vendor/peerjs.min.js`)은 메시지 하나가 16300 바이트 이상이면 `message-too-big` 오류("Message too big for JSON channel")를 내고, `PeerLink` 가 오류에 연결을 닫았다. 색을 자주 바꾸면 획이 잘게 쪼개져 소환 메시지(그림 획)·방장이 모두에게 보내는 소환 알림이 16KB 를 넘는다 → 술래(손님)가 튕김.
- **고침**: 새 `src/net/chunks.js` — `splitMessage`(JSON 글자로 바꿔 12000 바이트 넘으면 `{__ck,i,n,s}` 조각들로) + `Reassembler`(조각을 모아 원래 메시지로, 순서 섞여도 됨). `PeerLink.send`/`data` 가 이걸 씀(방장·손님 양쪽). 통신 수단과 무관한 순수 함수라 Steam 판에서도 쓸 수 있음.
- **검증**: `tests/net_chunks.test.mjs`(획 300개 그림 = 예전 끊기던 크기 → 조각마다 16KB 미만, 거꾸로 와도 똑같이 합쳐짐, 작은 메시지는 그대로). `npm test` 64/64. 실제 PeerJS 두 PC 연결로는 아직 못 해 봄 — 사용자 판에서 확인 필요.

### 2026-12-01 · 구급 상자 회복 숫자 정수로
- **사용자**: "구급 상자 먹으면 가끔 소수로 회복됐다고 나옴 → 정수로만". 원인: HP 가 근접 피해(초당 피해 × dt)로 소수가 되는데 회복량 = min(35, 최대 HP − HP) 라 소수.
- `SupplySystem`: 회복량 = min(round(healHp), ceil(최대 HP − HP)), HP 는 최대를 넘지 않게. 알림 `supply.medkit` +{n} 이 정수. 시험(`tests/supply.test.mjs`)에 HP 96.37 일 때 회복 알림이 정수인지 추가. `npm test` 62/62.

### 2026-12-01 · 관리자 옵션 값을 기본값(balance.js)으로
- **사용자**: 관리자 옵션 값이 다른 주소·브라우저에선 안 바뀜 → "값 코드에 넣기". 엣지 콘솔 `copy(localStorage.getItem('ink.rules.v1'))` 로 받은 14개를 `config/balance.js` 기본값으로:
  술래 잉크 회복 `ink.byPlayers.N.regen` 1·2·3·4인 0.5·0.8·1.1·1.4 → **1·2·4·6**, 4인 `monDmg` 1.2 → **1.5**, `monster.hpPerInk` 20 → **10**, `inkwell.baseRegen` 0.4 → **0.6**, `inkwell.cost` 15 → **5**, `growSec` 25 → **15**, `cooldownSec` 20 → **15**, `xp.perHp` 1 → **3**, 점수 `score.taggerSpawn` 20 → **300**, `taggerBoss` 100 → **1000**, `taggerDown` 40 → **2000**.
  잉크병 1개당(`perWellByMap`, 이번에 새로 생긴 칸)은 사용자가 baseRegen 0.6 으로 해 보던 판의 값 = (1−0.6)/최대 수 → 궁전 0.067·미로 0.08·미술실 0.1·그 밖 0.08.
- 시험 2개를 숫자 대신 balance 값을 따르게 고침(경험치 나눔, 잉크병 회복). `npm test` 62/62.
- **주의**: 위 승률 50:50 모의전 숫자는 바꾸기 전 것 — 술래가 훨씬 세졌을 수 있음(사용자 체감으로 정한 값). 필요하면 `node tools/sim.mjs` 로 다시 잼. 각 브라우저에 저장된 옛 옵션 값은 지금 기본값과 같지만, 앞으로 기본값을 바꾸면 덮어쓰므로 관리자 옵션 "기본값으로 되돌리기"로 비우는 걸 사용자에게 안내함.

### 2026-12-01 · 관리자 옵션: 잉크병 1개당 회복 비율 · 탈출문 이름 알림 뺌
- **사용자**: "관리자 설정에서 잉크병 1개당 추가로 얻는 잉크 비율이 조정이 안 됨", "마지막에 어떤 문이 열리는지 안 알려 주고 문이 열린 것만" → 물어봄 → "글씨만 숨기기(빛기둥은 남김)". 그리고 "관리자 설정 값이 다른 html 에는 안 바뀜" → 답: 값은 그 브라우저의 localStorage(`ink.rules.v1`)에만 저장 — 주소(localhost·github.io)·브라우저·PC 마다 따로, 같이 하는 판은 방장 값. **확정 값을 balance.js 에 넣을지 / 복사·붙여넣기 버튼을 만들지 사용자 답 기다림.**
- **잉크병 회복**: 예전엔 1개당 = (1 − baseRegen) ÷ 맵 최대 수로 자동 계산이라 옵션에 칸이 없었다 → `balance.inkwell.perWellByMap`(궁전 0.1·미로 0.12·미술실 0.15 = 예전 계산과 같은 값) + `perWellDefault` 0.12. `shared/inkwell.js regenFactor(b, grown, mapId)` = baseRegen + perWell × min(다 자란 병, 최대 수). 옵션 이름 ko·en(`opt.inkwell.perWellByMap` — {map}), `OptionsView.labelOf`·옵션 시험이 `…ByMap` 을 맵 이름으로.
- **탈출문**: 열리기 전 "탈출 문 위치: ○○ 문 (빛기둥)" 배너 지움(`PlayerView` DOOR_REVEAL, 글씨 `player.doorReveal` 지움). 빛기둥·HUD "빛기둥이 탈출 문"은 그대로, 열릴 때 "문이 열렸다!" 그대로.
- **검증**: `npm test` 62/62 (잉크병 시험에 "1개당 값을 바꾸면 따라감·최대 수 넘게는 안 셈" 추가).

### 2026-12-01 · 초대형이 소품 틈에 안 끼게 · 술래 탑뷰 우클릭 회전 · 탄피 소리 뺌
- **사용자**: "초대형도 오브젝트에 끼는데 끼지 않고 돌아가게"(궁전 깃대·기둥 사이 사진), "술래 뷰에서 우클릭으로 화면 돌리게 — 벽에 가려진 곳에 소환이 불편", "탄피 배출 소리를 빼줘".
- **원인**: 길표(FlowField)가 칸이 비어 있기만 하면 길로 봐서, 큰 몸(반지름 1.6)이 몸보다 좁은 틈(작은 소품·기둥 사이)으로 길을 잡고 끼었다.
- **큰 몸 길**: `GameMap.clearance(cx,cy)` = 칸 가운데에서 가장 가까운 벽(격자·둥근 벽)·소품 가장자리까지 거리(처음 부를 때 한 번 잼, 최대 4m, 문 칸은 길로 봄). `blocked(cx,cy,low,r)` 가 여유 < r 인 칸을 막고, `FlowField(map, top, r)`(목표 칸과 바로 옆은 여유를 안 봄). `NavigationSystem` 이 반지름 1.0 이상 몬스터가 있을 때만 큰 몸 길표(여유 1.5m, `MonsterSystem.js BIG_BODY`)를 만들고, 큰 몬스터는 그걸 따라감. 큰 몸 길이 아예 없으면 예전 길표로.
- **미로 소품 2개 옮김** (12-01 2배로 커진 뒤 큰 몸이 못 들어가던 방): D(서쪽 탈출문 방) 동쪽 입구 앞 돌무더기 → 남서 구석, 관 → 남쪽 벽을 따라 눕힘(`pillarSpots` 4번째 값 = 고정 방향, 난수 쓰는 횟수는 그대로라 다른 소품 자리는 안 바뀜). F(동쪽 탈출문 방) 서쪽 입구 앞 돌무더기 → 북쪽 벽 가운데. 겹침·벽 검사 0.
- **술래 탑뷰 회전**: `TaggerCam` 오른쪽 버튼 끌기 = 맵 가운데 둘레로 돌림(좌우 yaw, 위아래 기울기 0.55~1.4 rad, `TOP_ROT`), 돌릴 때마다 맵이 다 들어오는 거리를 다시 잼(`_fitTop`). 끌지 않은 우클릭은 예전처럼 소환 취소(끌었으면 그 우클릭은 `stopImmediatePropagation`). 관전 카메라 우클릭 회전은 그대로.
- **탄피 소리 뺌**: `Shells.js` 가 소리를 안 냄(`sfx` 안 받음), `gunfeel.shells.clinkSec` 지움. `shell` 파일·표 줄은 남김(안 씀).
- **검증**: `npm test` 62/62 (새 시험: 세 맵 모두 큰 몸 길로 모든 방·탈출문까지 감). 시뮬: 세 맵 × 24곳에서 반지름 1.6 몬스터가 방 가운데 플레이어를 60초 안에 따라잡음 — 고치기 전 미로 5번 막힘 → 0. 탑뷰 회전은 화면으로 못 봄(미리보기 창이 닫힘) — 사용자 확인 필요.

### 2026-12-01 · 높은 곳 규칙(날개·원거리가 닿게) · 근접 높이 · 총·탄피 소리 한 번 · 타이틀 곡 바로 시작
- **사용자**: 케이크 꼭대기 규칙으로 "날개·원거리가 닿게"를 고름. 이어서 "탄피 소리가 한 발에 2번·너무 늦게(탄피가 화면에서 사라진 뒤)", "총 한 발에 '터컥' 2번 → '탕' 하나로", "게임 켜면 음악 앞에 2초 공백".
- **높은 곳**: 예전엔 케이크 2층 위 = 어떤 몬스터도 못 닿는 안전지대(걷는 몬스터 못 오름 + 시야가 2D 라 케이크가 가림). 고침:
  - `GameMap.sightLine(ax,ay,az,bx,by,bz)` 높이까지 보는 시야 — 벽은 늘 막고, 키 큰 소품은 윗면 `h` 위로 지나가는 선은 통과. `raycast(…, props=false)` = 벽만. 몬스터 시야(원거리 발사·돌진·곧장 가기)가 이걸 씀: 눈 = 발 + 키×0.6, 목표 = 플레이어 발 + 0.9. 케이크 1층 가장자리 사람은 아래에서 보이고, 꼭대기 한가운데는 층에 가려 안 보임(→ 날개 몬스터 몫).
  - 나는 몬스터는 쫓는 플레이어 높이 + 평소 높이(flyY)까지 `balance.monster.flyClimb`(3m/s)로 오르내림, 천장 아래 `ceilGap` 0.5m 에서 멈춤. 발 높이 = mon.y 라 그보다 낮은 소품 위로 지나감. `entities.monsterTop` = mon.y + 키.
  - 근접 공격은 위아래 틈이 `monster.meleeReachY`(0.6m) 넘으면 안 닿음 (예전엔 케이크 1층 위 사람을 4m 아래에서 때림).
  - 서버가 플레이어 높이를 10m 로 자르던 것 → `WALL_H`(케이크 꼭대기 10.35m).
  - 화면: 스냅샷 몬스터 배열 7번째 = 발 높이(`Match`), `GameSession.monsterPos().y`, `MonsterRenderer` 가 나는 몬스터를 그 높이로 올리고(그때는 천장 한계 VIEW_H 대신 진짜 천장) 그림자는 바로 밑 바닥·소품 윗면에. 옵션 글씨 3개 ko·en.
- **소리**: 연사판 총소리(`shot`) 파일은 한 발 안에 소리가 두 번(0·0.1초) = "터컥" → 사용자 "'탕' 하나로 고정" → `SHOT_KEYS = ['shotb']`(단발판만, `?gun=a` 로 연사판 시험은 그대로). 새 탄피 파일(반지+연필)도 0·0.24초 두 번 → `config/sfx.js` `dur`(파일 앞부분만 재생, 끝 살짝 줄임, `Sfx._playFile`) 로 `shell` 앞 0.18초만. 탄피 소리는 바닥에 닿을 때(화면 밖, 0.7초쯤 뒤) 대신 튀어나오고 `gunfeel.shells.clinkSec` 0.12초 뒤 한 번(`Shells.js`).
- **타이틀 곡**: 첫 클릭 때에야 곡(4MB)을 받고 풀어서 2초쯤 조용했다 → `Music.warm('menu')` 로 켤 때 미리 받아 풀어 둠(소리 장치는 멈춘 채), 첫 클릭·키 입력 때 바로 시작(0.01초). 브라우저가 클릭 전 재생을 허락하면 클릭 없이 바로.
- **검증**: `npm test` 60/60 (새 시험: 날개 몬스터가 케이크 꼭대기까지 올라 때림·걷는 몬스터는 못 때림·높이 시야). 브라우저: 타이틀 곡이 켤 때 미리 풀려 있고 unlock 0.01초 뒤 시작. **귀로 들어 본 건 사용자만** — 총 '탕'이 너무 짧게 잘렸는지, 탄피 소리 때가 맞는지 확인 필요. 날개 몬스터가 케이크 위로 오르는 화면은 아직 못 봄(미리보기 창이 닫힘).
### 2026-12-01 · '펑' 쓰러짐 소리 + 탄피 소리 교체 (사용자 파일 두 개씩 섞음)
- **펑** `assets/sfx/poof.wav`: `dragon-studio-bang`(낮고 묵직한 쿵) + `freesound_community-lightening-bang-impact`(고음 파직) 시작점 맞춰 겹침 1.3초. `config/sfx.js` `poof` (gain 0.9, far 35). `PlayerView` EV.PDEATH: 내가 쓰러지면 크게, 남이 쓰러지면 그 자리에서 거리만큼(예전 `death` 소리 대신). 팀원 쓰러짐 알림은 그대로.
- **탄피** `shell_1~3.wav` 교체: `soundsforstory-ring-drop`(반지 금속 '팅') + `tohubohu-pencil-drop-clatter`('타닥') 겹쳐 0.5초 3변형, gain 0.7 (탄피마다 나므로 크면 낮추기).
- 출처: 파일 이름이 Pixabay 모양 — `assets/sfx/CREDITS.md` 에 '확인 필요'. 검증: `npm test`, 브라우저에서 소리 없이 디코딩(poof 1.3초)·콘솔 오류 없음.

### 2026-12-01 · 쓰러짐 연출 (펑 → 종이 그림 → 팔랑) + 1인칭 낙서체
- 사용자가 '기절한' 전신 손그림 4종을 Gemini 로 한 장에 뽑아 줌(흰 스티커 테두리, 워터마크 없음) → 칸마다 잘라 가장자리에서 이어진 흰 배경만 지우고 **가장 큰 덩어리만 남김**(밖에 떠 있던 별 지움) → 높이 512px webp `assets/ui/knockout/<shiba|bear|rabbit|cat>.webp`, `config/assets.js` `ko.*`.
- `RemotePlayers`: 죽는 순간 `knockDown` — `Effects.poof` + 3D 몸 숨기고 그림 카드(발이 축, 앞면 = 바라보던 쪽) → `fallCard`: 0.18초 서 있다가 0.55초 동안 뒤로 넘어가(점점 빠르게) 앞면이 하늘을 보게 눕고 살짝 튐. 살아나면 `standUp` 으로 바로 3D (연출 없음, 사용자). 그림을 못 불러오면 예전처럼 3D 몸을 눕힘. 탈출·나감이면 카드 치움.
- `Effects.poof(x, z, 키)`: 몸 높이 전체에 부드러운 연기 14덩이(흰 종이색·잉크색, 커지며 옅어짐) + **아주 작은 지우개 폭탄·보스 연필·잉크 폭탄 모델 9개**(사용자 제안, 빙글 돌며 튀고 끝에 작아져 사라짐) + **종이 조각 14장**(공책 줄·흰·모눈, 팔랑팔랑 천천히 — 사용자 '종이 조각도 섞어') + 노란 낙서 별 5개.
- **1인칭 낙서체** (`DeathFx`, 앞 커밋) 와 같이 동작. 소리는 지금 death 효과음 — **'펑' 소리로 교체 필요**.
- 검증: `npm test`, 혼자 테스트에서 술래 화면 따라가기 카메라로 내 캐릭터를 쓰러뜨려 캡처 `art/reference/knockout_poof.png`(펑 + 서 있는 종이 그림)·`knockout_fallen.png`(쓰러진 그림 + 떨어지는 종이 조각). 소리는 켜지 않음.

### 2026-12-01 · 결과 화면 승리 곡
- 사용자: 결과 음악을 승리·패배 둘로 → AI 가 음악 AI 프롬프트 2개 줌(승리: 짧은 금관 팡파르 → 따뜻한 오케스트라 반복 100BPM 장조 / 패배: 낮은 금관 쿵 → 피아노·첼로·오르골 70BPM 단조, 둘 다 가사 없음·60초 반복) → 승리 곡 `Resting_The_Blade.mp3` 보냄.
- `assets/music/victory.mp3`(63초, -14dB = 다른 곡과 같은 크기, 끝 2초 잦아듦 → xfade 3), `config/music.js` `victory` + `RESULT_MUSIC` {win, lose}, `App.endMatch` 가 이긴 쪽엔 승리 곡·진 쪽엔 패배 곡(**패배 곡도 넣음 12-01**: `The_Villain_s_Tiptoe.mp3` → `assets/music/defeat.mp3`, 47초·-14dB, 사용자가 고른 '놀리는 느낌'). 짧은 승리·패배 효과음은 그대로.
- **확인 필요**: 음악 AI 요금제(Suno·Udio 는 유료여야 상업 사용).
- 검증: 혼자 테스트에서 경기 중 궁전 곡 → 술래 승리로 끝내니 결과 화면에서 victory 재생.

### 2026-12-01 · 상태 이상 아이콘 넣음
- 사용자가 프롬프트 하나로 Gemini 에서 4개를 한 장(2000×496)에 뽑아 줌 → 열마다 흰 배경이 아닌 칸으로 경계를 찾아 420px 정사각으로 자르고, 가장자리에서 이어진 흰 배경만 투명(얼음 속 흰색은 그대로), 넷째(방패) 오른쪽 아래 Gemini ✦ 워터마크는 주변 검정 무늬로 덮음 → 128px webp: `assets/ui/icons/status_burn|slow|poison|invuln.webp`.
- `config/assets.js` `icon.st_*`, `Hud.js` 상태 줄을 그림 아이콘 + 짧은 이름 칩으로(`STATUS_LIST`, 나타날 때 톡 튀는 효과, 그림이 없으면 예전 이모지), 글씨 `status.*` ko·en.
- 검증: 혼자 테스트에서 넷 다 걸어 HP 위에 아이콘 4개 + 이름 확인(이미지 128px 로드).

### 2026-12-01 · 상태 이상 아이콘 프롬프트 (사용자가 뽑음) · 미술실 2D 뺌
- 사용자: "상태이상 아이콘 뽑을 프롬프트 좀. 미술실 2D 는 일단 빼줘" → HANDOFF·`docs/ASSET_LISTS.md` 에서 미술실 2D 를 "일단 뺌"으로.
- 기존 속성 아이콘(`assets/ui/icons/elem_*.webp`) = 검은 **둥근** 배지 + 크레용 손그림 기호(불·해골·눈꽃·번개). 상태 이상은 플레이어 몸에 걸린 효과라 **둥근 사각 배지 + 다른 기호**로 구분(속성 불꽃·해골·눈꽃과 헷갈리지 않게): 화상 = 주황 불씨·작은 불꽃 여러 개, 느려짐 = 얼음에 갇힌 발자국, 독 = 초록 독 방울·거품, 무적 = 금빛 방패.
- 공통 프롬프트(영어): `Hand-drawn game UI status icon, thick crayon and oil-pastel strokes like a child's notebook doodle but clean and readable, a black rounded-square badge with slightly rough sketchy edges and a thin colored rim, one bold symbol centered, flat bright colors, subtle paper grain, no text, no letters, no numbers, square 1:1, centered, solid pure white background` + 기호 문장(사용자에게 준 4줄). 받을 파일: 정사각 512px 이상 → AI 가 배경 지우고 128px webp 로.

### 2026-12-01 · 새 3D 셋 넣기 (왕좌 계단 · 갑옷 · 미술실 의자)
- **왜**: 11-30 에 구멍 난 TRELLIS 계단·갑옷과 밑이 고리 가로대인 의자를 새 Gemini 그림(`art/models/<이름>/ref_gemini_v2.webp`)으로 다시 뽑음. RTX 4060 PC 에서 변환(계단·갑옷 `FACES=12000`, 의자 6000, 빠른 설정), `glb_check` 셋 다 OK(구멍 0). 사용자가 사진 보고 "셋 다 넣어".
- **계단**: `config/models.js` 를 GLB 줄 `prop('palace_throne_stairs', 4.2, …)` 로 (예전 코드 계단은 `?models=code`). 모델을 잘라 재 보니 앞 2.7m 가 계단(0.28→1.43m), 왕좌 쪽 1.5m 는 높이 1.43 평평한 단 → `maps.js buildPalace`: 그림 `stairs` 는 부딪힘 없이, 판정은 그림 없는 `stairpart` 둘 — 경사(hz 1.35, h 1.43) + 단(h 1.43, 경사 끝보다 0.3m 뒤에서 시작해야 몸이 단에 걸리지 않음).
- **갑옷**: 같은 크기(높이 2.1). 어깨 폭 1.15 라 부딪힘 hx 0.5→0.56.
- **의자**: 높이 2.6(폭 1.8 은 예전과 같음). 다리 사이 틈 0.65m < 몸 폭 0.9 라 밑으로 못 지나감 → 물어봄 → 사용자 "2.6m, 엄폐물만". `ART.stool` = `{ solid: { r: 0.95 } }` (올라서기 없음 — 너무 높음).
- **검증**: `npm test` 60/60 (새 시험: 궁전 계단 앞에서 걸어 올라가 1.43m 단에 서고 걸어 내려옴 — `tests/ramp.test.mjs`), 스모크 `errors: []`·몬스터 1, 브라우저로 궁전 계단(옆에서·계단 위 발 높이 1.06 = 경사 값)·갑옷·미술실 의자 눈 확인.

### 2026-12-01 · 총소리 2종(비교용) + 탄피 쇠소리
- **사용자**: `foisal72-gun-fire-346766.mp3` "이런 느낌으로 타다다다닥 — 중간에 끊기고 다시 쏘고, 쇠소리도 섞여 있는데 구분해서 자연스럽게" → 이어서 `u_f09vejvoga-gun-shot-350315.mp3` "이것도 줄게 더 나은 거로".
- 분석(10ms 창 크기·고음 비율, scratchpad 의 node 스크립트): 첫 파일 = **초당 10발 연사 녹음**(게임 연사와 같은 박자) 13·7·3발, 연사 끝 0.19초 뒤 낮은 쇠소리 한 번씩, 고음이 적어 둔탁. 둘째 = **단발 5번**, 날카로운 "탕"(고음 비율 9배) + 0.9초 울림 + 0.4초 뒤 낮은 메아리 → 그대로 연사하면 뭉개져서 "탕"만 0.2초.
- 넣은 것: `shot_1~5`(첫 파일 한 발씩), `shotb_1~5`(둘째 파일 "탕"), `shell_1~3`(쇠소리 → 탄피가 바닥에 떨어질 때), 옛 `shell.wav` 삭제. `config/sfx.js` shot n5·gain 0.9, **shotb n5·gain 0.85, `SHOT_KEY` — 주소에 `?gun=b` 면 shotb** (사용자가 듣고 고를 때까지), shell n3·gain 0.8. `Sfx.play('shot')` 이 SHOT_KEY 를 씀.
- **사용자 결정 (12-01)**: "둘 다 괜찮다 — 게임 시작할 때 둘 중 랜덤" → `Sfx.pickShot()` 이 판마다(`App.startMatch`) `SHOT_KEYS` ['shot','shotb'] 중 하나를 고름. 시험용으로 `?gun=a`(연사판)·`?gun=b`(단발판) 고정(`SHOT_FORCE`). 브라우저에서 40번 뽑기 22:18, 판 시작 때 새로 고름 확인. 탄피 쇠소리가 매 탄피마다(초당 최대 10번) 나므로 시끄러우면 gain 을 낮추거나 몇 발에 한 번만.
- 출처: 파일 이름이 Pixabay 모양 — `assets/sfx/CREDITS.md` 에 "확인 필요"로 적음.
- **검증**: 브라우저(로컬 8776)에서 shot 5·shotb 5·shell 3 디코딩, `?gun=b` 로 SHOT_KEY=shotb, 0.1초 간격 10발 재생 확인 (귀로 듣는 건 사용자).

### 2026-12-01 · 발소리·재장전 소리를 실제 소리로 교체
- **사용자**: "총 발사·탄피·장전·걷는 소리가 너무 게임 같고 유아틱 → 실제 소리처럼". 먼저 발소리(`footstep_0_to_4s.m4a`, 걷기·뛰기 같이)와 재장전 2개(ElevenLabs "무기 교체·짧은 금속성 딸깍")를 보냄. **총 발사·탄피 소리는 아직 안 옴** (AI 추천 방향: 가까이서 녹음한 짧고 단단한 9mm 기관단총·카빈 연사음, 변형 3~5개, 0.15~0.3초 — 상업 무료 출처는 Sonniss GDC 묶음·Freesound CC0·Pixabay).
- `assets/sfx/step_1~7.wav`(7걸음을 한 발씩 0.24초), `reload_1~2.wav`(0.36초), 옛 `reload.wav` 삭제. `config/sfx.js`: step n 7·gain 1.2·pitch 0.06, reload n 2·gain 1.2 (실제 녹음이라 평균 크기가 옛 합성 파일보다 작음 — 크면 gain 만 낮추면 됨). 걷기·뛰기는 같은 파일(간격만 `STEP_STRIDE`).
- **새 파일 `assets/sfx/CREDITS.md`**: 효과음 출처·라이선스 표 + 자르는 방법. **확인 필요**: 발소리 원본 출처, ElevenLabs 계정 요금제(무료 요금제는 상업 사용 불가로 알려짐) — Steam 전에 사용자에게 확인.
- 이 PC 의 ffmpeg: `%LOCALAPPDATA%\VideoEdit\ffmpeg.exe` (영상 편집 도구 것 — 다른 기기엔 없을 수 있음). 압축 파일(m4a)에서 바로 `-ss` 로 자르면 위치가 틀어져서 wav 로 먼저 풀고 `atrim` 으로 자름.
- **검증**: `npm test` 59/59, 브라우저(로컬 8776)에서 step 7개(0.24초)·reload 2개(0.36초) 디코딩·재생 확인. 실제 귀로 듣는 크기는 사용자가 확인.

### 2026-12-01 · 미로 소품 약 2배 · 좋아요 버튼 즉시 반응
- **왜**: 사용자 "미로 맵에 오브젝트가 너무 허전 … 똑같은 게 여러 번 반복되면 그것도 별로 — 일단 크기만 2배 정도, 초는 작아도 되고 뼈가 좀 작은 듯, 비율은 너가". / "좋아요 투표 해 봤는데 눌러도 반응이 조금 느려".
- **미로**: 개수·종류는 그대로, 크기만. `config/models.js` maze_* (가장 긴 변 m): 해골 1.3→2.6 · 뼈 1.8→4.0(납작, 밟고 지나감) · 관 2.1→3.4 · 철창 2.2→3.6 · 표지판 2.2→3.8 · 사슬 1.3→2.4 · 묘비 1.3→2.4 · 초 1.1→1.4(작게 둠) · 돌무더기 2.2→4.0 · 깃발 3.0→5.0.
  `maps.js buildMaze`: 부딪힘 모양을 `MZ` 표 하나로(새 크기에서 잰 바닥 모양, 관은 모델 긴 쪽이 로컬 X), `put()` 으로 배치. 키 큰 것은 올라서기(`h`) 뺌, 사슬만 0.94 로 올라섬. 철창 매달기 높이 3.6.
  커지며 겹친 자리 옮김: 상자 4개(14,9→15,11 · 25,5→24,8 · 10,35→7,36 · 51,39→47,40), I 방 관(남쪽 벽에 가로로), H 방 돌무더기(벽에서 안쪽으로), 북문 깃발 둘(안쪽으로, 여전히 대칭).
- **좋아요**: `LikeStrip.like` 가 누르는 즉시 하트·+1 표시(톡 튀는 효과 `.like-btn.pop`), 저장은 뒤에서 — 실패하면 되돌리고 알림. 결과 화면이 뜰 때 `gallery.warmup()` 으로 익명 로그인을 미리 (`FirestoreGallery.warmup`, `NullGallery.warmup` 빈 함수, 인터페이스 문서 `src/net/gallery/index.js`). Steam 갤러리도 `warmup` 은 선택.
- **검증**: 미로 소품 72개 겹침 검사(부딪힘이 바닥 칸 안·벽 안 뚫음·소품끼리·출발점 4m·문 5m) 문제 0. `npm test` 59/59, 스모크 `errors: []`·몬스터 1. 브라우저(혼자 테스트·미로)에서 A 감옥·I 남쪽 방·중앙 홀 눈 확인. 좋아요: 1.5초 늦게 답하는 가짜 갤러리로 화면 반영 ~50ms 확인(진짜 Firebase 는 사람 판에서).

### 2026-11-30 · 맵마다 배경음악 (궁전·미로·미술실)
- **사용자**: 곡 3개(궁전·미로·미술실 브금 mp3)를 보내며 "저장하고 맵마다 적용".
- **넣은 곳**: `assets/music/palace.mp3`·`maze.mp3`·`artroom.mp3` + `config/music.js` `MUSIC_DEFS` 세 줄 + `MAP_MUSIC` 연결 (경기 시작 때 `App.startMatch` 가 그 맵 곡으로, 타이틀·로비는 그대로 `menu`). 세 곡 모두 전체 크기가 타이틀 곡과 같아(-14dB) `gain 0.12` 그대로, 끝 3~4초가 잦아들어 `xfade 3`(끝과 처음 3초 겹쳐 반복). 길이 궁전 162초·미로 159초·미술실 143초.
- **검증**: `npm test` 59/59, 브라우저에서 세 곡 디코딩 확인, 미로 판 시작 때 타이틀 곡 → 미로 곡으로 바뀜. 귀로 들어 본 건 사용자만.

### 2026-11-30 · 몬스터 체력바가 까맣게만 보이던 것
- **사용자**: "몬스터 머리 위 체력바가 빨간색으로 남은 체력을 보여야 하는데 그냥 검정색으로만 보일 때도 있음".
- **원인**: 체력바 검은 바탕과 빨간 막대가 같은 그리기 순서(`drawOnTop(bar, 31)`)에 둘 다 반투명 스프라이트라 카메라 거리순으로 그려짐. 빨간 막대는 왼쪽 끝 기준이라 중심이 달라서, 보는 각도에 따라 바탕이 막대를 덮었다.
- **고침**: `MonsterRenderer.js` 빨간 막대 `renderOrder = 32` (바탕 31 다음). 시험: 여러 각도로 그려 빨간 칸 수 비교 — 예전 오른쪽에서 볼 때 0칸, 고친 뒤 모든 각도에서 보임.

### 2026-11-30 · 효과음 파일 46개 · 타이틀 배경음악 · 타이틀 뒤 맵 둘러보기 · 설정 창 · 국기 언어 버튼
- **사용자**: 효과음이 "너무 AI 티 나고 가벼워, 어린 게임 같음" → 묵직한 톤으로 프롬프트를 다시 써 드림(`docs/ASSET_LISTS.md` 효과음 표) → 사용자가 46개 묶음(`Dark_Action_SFX_46_Pack.zip`)과 타이틀 곡(`Notes_from_the_Margin.mp3`, 음악 AI)을 보냄. 이어서 "타이틀 뒤에 맵들을 천천히 이동하며 번갈아, 맵이 늘면 자동으로", "소리 너무 시끄러", "그래픽·잉크 선·음향을 모은 설정 창 + 옵션은 관리자 옵션으로", "언어는 글자 대신 동그란 국기".
- **효과음**: `assets/sfx/<키>.wav` (모노 44.1kHz, 앞 무음 없음, 합 2.5MB) + 표 `config/sfx.js` (`SFX_DEFS`: 변형 수 n·크기 gain·높낮이 흔들기 pitch·들리는 거리 far·반복 loop). `render/Sfx.js` 가 첫 클릭 때 다 받아 파일로 내고, 없으면 예전 합성음. 위치 소리 = `play(키, {x,z})` + 1인칭이 `setListener`. 새로 연결: 발소리(걸은 거리마다, `STEP_STRIDE`)·몬스터 근접(닿아 있는 동안 `MELEE_SWING_SEC` 마다)·돌진·원거리 발사·탄 맞음·수류탄 던짐·보스 등장(`boss`, 예전엔 siren)·1분 남음(siren)·두 번째 심장·상태 이상(화상·독·느려짐)·카드 고름·술래 그리는 중(연필 반복)·버튼 클릭·판 끝 승리/패배(`App.endMatch`). `empty`·`tick` 은 파일만 있고 아직 쓰는 곳 없음.
- **배경음악**: `render/Music.js` + 표 `config/music.js` (`MUSIC_DEFS.menu` = `assets/music/title.mp3`, 타이틀·로비. `MAP_MUSIC` = 맵별 경기 곡 자리, 지금 비어 있음). 곡 끝 ~5초가 잦아드는 곡이라 끝 4초를 다음 바퀴 처음과 겹쳐(`xfade`) 이음새 없이 반복. 화면이 바뀌면 1.2초 줄였다 키움.
- **소리 크기**: 사용자 "너무 시끄러" → 효과음 전체 0.35→0.2, 곡 0.32→0.12. 설정 창 슬라이더(효과음·배경음악 0~100, `render/AudioSettings.js`, 이 브라우저에 저장)가 그 위에 곱해진다.
- **타이틀 뒤 맵 둘러보기**: `ui/TitleFlyover.js` — `PLAYABLE_MAP_IDS` 를 차례로(맵이 늘면 자동), 실제 맵(`buildScene`)을 14초씩 바닥 위 곧은 길로 천천히 지나가며, 바뀔 때 검게 어두워졌다 밝아짐. 길 고르기 = 양옆·앞이 트인 길(벽·소품에 안 부딪힘). 숫자는 `config/graphics.js TITLE_FLYOVER`. 한 번 만든 맵은 다시 쓰고, 타이틀을 떠나면 GPU 를 비움. 시험: 세 맵 다 나옴(미술실은 작업 중이라 모습이 바뀔 수 있음).
- **설정 창**: `ui/SettingsView.js` — 그래픽(끄기·보통·높음)·잉크 선·효과음·배경음악. 타이틀 "⚙ 설정" 버튼, 로비는 위 오른쪽 ⚙. 예전 위쪽 그래픽 줄(`gfxPicker`)은 지움. "옵션" → **"🛠 관리자 옵션"**(창 제목도). 글씨 `settings.*`·`title.settings`.
- **언어 버튼**: 동그란 국기 하나(지금 언어) → 누르면 다른 언어 국기가 펼쳐짐. 국기는 `ui/flags.js` SVG(Windows 는 국기 이모지가 글자로 나와서) — 한국어 태극기, 영어 **미국 국기**.
- **검증**: `npm test` 59/59. 브라우저: 효과음 46개·곡 받음(200), 타이틀 뒤 세 맵, 설정 창(타이틀·로비), 국기, 혼자 테스트 판 15초 오류 없음. 이 PC 에 Playwright 가 없어 `tools/smoke.cjs` 는 못 돌림. **귀로 들어 본 건 사용자만** (AI 는 소리를 못 들음) — 크기·느낌은 사용자 확인 필요.
- **ComfyUI (이 PC, AMD RX 9070 XT)**: ComfyUI Desktop(AMD판) 있음, TRELLIS 모델 6개(9GB) 받음, 실행 옵션 `--cuda-device 1`(0번은 CPU 내장 그래픽, 원래 설정은 `%APPDATA%/Comfy Desktop/installations.json.before-cuda-device`). 하지만 9070 XT 에 메모리를 잡는 순간 ROCm 이 죽음(내장 그래픽은 됨) → 드라이버 공장 초기화 재설치를 사용자가 하는 중. 계단·갑옷 입력 PNG 는 그때 다시 만들면 됨(`ref_gemini_v2.webp` → PNG).

### 2026-11-30 · 케이크 계단: 딸기와 겹친 하늘색 마카롱 빼기
- **사용자**: 1층 딸기와 겹친 하늘색 마카롱(5.5m)이 이상함 → "하늘색 없애고 딸기를 살짝 줄여서 밟게".
- **시도**: 케이크 모델에서 그 딸기 정점만 낮추기(위치로 고르기 → 뒤 2층 벽까지 눌려 하늘색 줄, 텍스처 색으로 고르기 → 딸기와 케이크가 붙은 자리가 찢어짐). 케이크가 한 덩어리 TRELLIS 모델이라 일부만 줄이면 깨진다(깨진 모양 금지 규칙) → 버림.
- **결과**: 모델은 그대로. 1층 딸기 6개(모델을 잰 자리, 꼭대기 6.5m)에 충돌 `cakeberry`(r 0.9, 올라서지 못함). 계단 = 바닥 마카롱 기둥 1·2·3·4·5·6m(케이크 옆 반지름 7.0, 딸기에 안 닿음) → 1층 위 마카롱 7·8·9m(반지름 5.0, 두 딸기 사이, r 0.55) → 2층 9.45 → 3층 10.35. 하늘색은 안 씀. 바닥 4m 기둥에서 1층(4.5)으로 바로 올라서는 길도 있음.
- **검증**: `npm test` 59/59 (미술실 시험에 "마카롱·딸기끼리 안 겹침" 추가), 겹침 검사 0, 브라우저 화면 2장(남쪽·남동쪽) 확인.

### 2026-11-30 · 미술실 거대 나라 (소품 3배 · 탁자·책상 밑 지나가기 · 케이크 마카롱 계단)
- **사용자**: "햇살 미술실 오브젝트들 크기를 엄청 키워줘, 거대 나라에 들어온 소인처럼" → 결정: 3배, 밑으로 지나가기, 방은 그대로·소품 수 줄임, 케이크 둘레를 도는 계단(한 칸 ~1m).
- **크기**: `config/models.js` 미술실 소품 9개 ×3 (창은 그대로). 케이크 13.5m, 큰 탁자 12m, 이젤 6.6m, 찬장 7.2m, 흉상 5.7m, 책상 6m, 캔버스 더미 4.8m, 의자·물감통 1.8m. 못 받았을 때 도형도 ×3 (`PalaceBuilder FALLBACK_SCALE`).
- **밑으로 지나가기**: 소품에 `under`(밑 빈 높이 m). `GameMap.collideCircle(x,z,r,y,top)`·`clearPath(...,top)` — 머리 높이(top)가 under 이하면 그 소품 윗판에 안 부딪힘. 다리·가로대·서랍장은 그림 없는 `artpart` 소품(모델을 잘라 잰 자리). 길찾기: `GameMap._lowCells`(under 소품 뺌) + `blocked(cx,cy,low)` + `isLow(top)`, `FlowField(map, top)`. `NavigationSystem` 이 under 소품 있는 맵에서 키 작은 몸용 길표를 따로 만든다(`field(id, top)`). 몬스터 머리 = `entities.monsterTop`(나는 것 flyY + 키, 걷는 것 발 + 키). 플레이어·봇 키 `balance.player.height` 1.6 (옵션 이름 ko·en).
  - 큰 탁자: 밑 2.2m, 네 다리·양끝 가로대·가운데 긴 가로대 → 앞·뒤 반쪽으로 나뉨. 책상: 밑 1.9m, 오른쪽 서랍장 막힘, 무릎 자리·왼쪽(다리만)으로 들어감. 이젤: 받침대 밑 1.65m, 다리 넷만 막음. 의자·물감통은 밑으로 못 지나감(의자 모델 밑에 고리 가로대).
- **배치** `maps.js buildArtRoom` 새로: 월드 m 좌표 `place(kind,x,z,ry)` + ART 표. 방마다 1~5개로 줄임, 문·방 입구 앞은 비움. 시작 지점 (49, 59) = 전시실 남쪽. 방 가운데 점이 소품 속이면 가장 가까운 빈 바닥으로(`nearestFloor`).
- **케이크·계단**: 전시실 한가운데 (49,49). 층 충돌 `caketier` 반지름·윗면 = [6.0, 4.5] [4.26, 9.45] [2.64, 10.35] + 꼭대기 체리 r 1.25(올라서지 못함). 마카롱 기둥(`macaron` 소품: y 바닥, h 윗면, 색 tint) — 바닥 1·2·3·4m(케이크 옆 r 6.85) → 1층 4.5 → 1층 위 5.5·6.5·7.5·8.5(r 5.1) → 2층 9.45 → 3층 10.35. 한 칸 오름 ≤ 1.0m (점프 1.22). 마카롱 = 새 코드 모델 `render/models/macaron.js`(`art_macaron`, procedural), `PalaceBuilder` 가 0.5m 쯤마다 쌓고 껍질 색을 기둥마다 바꿈(STACKED).
- **검증**: `npm test` 59/59 (새 시험 1개: 탁자 밑 서기·큰 몬스터 밀림·가로대·책상 무릎 자리·보스와 작은 몸 모두 모든 방·문에 길·계단 오름 ≤1m), 봇 탈출(미술실) 통과. 소품끼리·벽·케이크·마카롱 겹침 0 (검사 스크립트). 브라우저(8765)에서 케이크·마카롱·책상·큰 탁자 화면 확인, 마카롱 1·5.5~8.5m·3층 둘레에 서기 확인. `tools/smoke.cjs` 는 이 PC 에 puppeteer 가 없어 못 돌림.

### 2026-11-30 · 옛 임시 도형 안 보이게 · 미로 윗부분 안개
- **사용자**: "3D 뽑기 전까지 썼던 더미들 제거 — 깃허브에서 과거 데이터가 한 번씩 불러와짐" + "미로 맵은 윗부분에 안개 낀 것처럼 살짝 뿌옇고 어둡게".
- **임시 도형**: 모델을 받는 동안 보이던 옛 코드 도형(소품 FALLBACK·공 모양 동물·코드 총·코드 앞발·돌 상자 기둥)을 이제 **못 받았을 때만** 보여 준다. 받는 동안은 빈 자리 → 도착하면 바로 진짜 모델. `ModelLibrary.onFail(name, fn)` 새로 추가(`failed` 집합). 바꾼 곳: `MapModels.placeModel`(맵 소품·문·잉크병·보급 상자·보스 모델 전부 여기로 지남), `AnimalModels.createGunMesh`·`createAnimalModel`·앞발 `build`, `SceneBuilder` 고딕 기둥 상자. 임시 도형 코드는 지우지 않았다(CLAUDE.md: 못 받으면 임시 모델로 대체).
- **미로 안개**: 새 `render/HeightHaze.js` — 맵 전체를 덮는 반투명 안개 판 8겹(5.5m ~ 13.6m, 위로 갈수록 진함 0.07 → 0.32, 무늬가 천천히 흐름). 플레이어 카메라만 보는 천장 레이어라 술래 탑뷰는 안 가린다. 설정은 `config/themes.js` 미로 `haze`.
- **검증**: `npm test` 58/58, 브라우저(8765) 미로에서 벽 윗부분·천장이 위로 갈수록 어둡고 뿌옇게(안개 판을 빨강으로 바꿔 자리 확인 후 되돌림). 궁전·미로 화면 정상.

### 2026-11-30 · 궁전 천장 아치(서까래 고리) 뺌
- **사용자**: 왕좌의 방 네 입구 양옆에 고딕 기둥을 두고 위를 아치 다리로 잇는 안을 두 번 보여 줌(입구 바깥 → 벽 끝 선, 다리 내리기) → "원래대로 하고 저 아치형만 원래꺼에서 제거해줘".
- **결과**: 기둥·깃발 배치는 예전 그대로(바깥 둘레 기둥 8개 + 왕좌의 방 안 4개). 궁전 테마 `config/themes.js` 의 `arch` 에서 `rafter`(천장 서까래 고리 `ceil_rafter_module`)만 뺌. 모델 표 줄은 남김(쓰는 곳 없음). 다리 시험 코드(`GameMap.portals` 등)는 커밋하지 않고 버림.
- **검증**: `npm test` 58/58, 브라우저(8765) 궁전 화면에서 서까래 없음·기둥 12개 그대로 확인.

### 2026-11-30 · ComfyUI 결과 깨짐 검사기 (`tools/glb_check.mjs`) + 변환 도구 자동 재시도
- **왜**: 사용자 "ComfyUI 작업할 때 그래픽 안 깨지게 해줘, 일부러 깨뜨린 모양 제외". 왕좌 계단 TRELLIS 모델을 재 보니 구멍(열린 모서리)은 0 — 깨져 보인 건 **면이 접혀 겹친 곳(세 면 이상 만난 모서리 23개)** 과 그 자리의 텍스처 번짐(카펫에 돌 색).
- **검사 항목**(정점은 위치로 합쳐 봄): 열린 모서리 비율·큰 구멍 고리(둘레 ≥ 모델 대각선 3%)·떠 있는 부스러기(삼각형 0.2% 미만 덩어리 7개 이상)·뒤집힌 면(같은 모서리를 같은 방향으로 지나는 두 삼각형 0.1% 초과)·접혀 겹친 면(세 면 이상 모서리 0.1% 초과). 기준값 `LIMITS`.
- **지금 모델 결과**: 옛 왕좌 계단 BROKEN(겹침 23). `palace_pillar`(Tripo) BROKEN 구멍 6·뜯김 0.87%, `palace_throne`(Tripo) 큰 구멍 1, `palace_window`(Tripo) 큰 구멍 11 — 셋 다 원래 열린 장식 모양일 수 있어 화면에서 깨져 보이는지 확인 필요(다음 할 일). TRELLIS 소품(미로·미술실·궁전)은 모두 OK.
- **변환 도구**: `comfy_trellis.mjs` 가 뽑을 때마다 검사 → 깨지면 면을 늘려 다시(×1.6·×2.5, 최대 2만) → 그래도 깨지면 설치 안 함, 줄인 뒤 한 번 더 검사. `--broken-ok` = 일부러 부서진 모양.
- **프롬프트**: `docs/ASSET_LISTS.md` 공통 끝말에 "두툼·통짜·얇은 부분/떠 있는 조각/틈 없음" 추가.
- 이 PC(AMD 그래픽, ComfyUI 없음)에서는 변환을 못 돌림 — 검사기만 확인.

### 2026-11-30 · 궁전 왕좌 계단을 코드 모델로 (TRELLIS 모델 구멍)
- **왜**: 사용자 사진 — 계단이 깨져 보임. 확인 결과 TRELLIS `palace_throne_stairs.glb` 카펫 계단·옆면에 실제 구멍(한쪽 면/양쪽 면으로 그려도 같음 → 면 뒤집힘 아님, 면 6000 감면 때 뚫린 것으로 보임). 같은 사진의 갑옷(`palace_armor`)은 멀리선 멀쩡, 가까이서 어깨가 조금 일그러짐 — 다음에 TRELLIS 로 면을 늘려(10000~15000) 다시 뽑을 후보. 미술실 케이크는 구멍 없음(가까이서 텍스처가 조금 흐림).
- **어디**: 새 `client/render/models/throneStairs.js` (`createThroneStairsModel` — 6칸 돌 디딤판 + 진홍 카펫·금색 테·모서리 띠 + 양옆 계단식 돌 난간벽 + 금색 손잡이·공). 폭 3.34·깊이 4.2·높이 1.1, 앞(+Z) 낮고 뒤(-Z) 높음 = `maps.js` stairs 경사 판정과 같은 방향. 등록 `models/index.js PROCEDURAL_MODELS.throneStairs`, `config/models.js palace_throne_stairs: { procedural: 'throneStairs' }`. 옛 GLB 는 지움(원본 그림 `art/models/palace_throne_stairs/` 는 둠). 색은 파일 위 `COLOR`.
- **검증**: 궁전 화면(멀리·가까이) 구멍 없음, 경사 높이 앞→뒤 0·0.26·0.55·0.84·1.1, `npm test` 통과.

### 2026-11-30 · 곰 편 손 앞발·참고 그림 각도 시도 → 사용자 지시로 손·총 원래대로
- **사용자**: 곰 1인칭 앞발이 주먹이라 어색 → AI 가 써 준 프롬프트로 편 손 그림(Gemini) → 3D 요청. 이어서 참고 그림(`art/style/reference/fps_viewmodel_ref_1130.webp` — 총이 오른쪽 아래 구석에서 조준점 쪽으로 비스듬히·크게, 앞손이 아래서 받침) 각도를 요청 → 마지막에 **"걍 손이랑 총 원래대로 돌려줘"** → 코드는 그 전 상태 그대로(커밋하지 않음).
- **남겨 둔 것(다시 할 때)**: `assets/models/paw_bear_open.glb`(TRELLIS.2 면 1만, 원본 `art/models/paw_bear_open/ref_user.webp`) — 결과는 팔이 Z 방향(손 +Z), 등록 시 `rotateY: Math.PI`. 손바닥 방향을 텍스처 색으로 찾으려 했으나 분홍 젤리가 텍스처에서 안 잡힘(확인 못 함). 참고 그림 각도는 `Weapon.js` 값 `VIEW_POS [0.46,-0.33,-0.33]`·`VIEW_SCALE 2.6`·`AIM_DIST 4` 로 비슷하게 나왔다(브라우저 콘솔 `weapon.vm` 으로 바로 바꿔 볼 수 있음, `_aimed = null` 이면 다시 겨눔).
- 나머지 세 동물(고양이·토끼·시바) 편 손 그림은 채팅에 붙였지만 파일로 저장되지 않았다(이미지 폴더에 없음) — 쓰려면 다시 붙여야 함.

### 2026-11-30 · 총·손 되돌림 + HANDOFF 정리
- **사용자**: (새 총에서 "손이 접혀 총이 주먹 위에 올라간 것 같다" 뒤) "걍 총이랑 손을 총 이미지 바꾸기 전으로 돌려줘 — 총이랑 손만".
- **되돌림**: `src/config/models.js`·`src/client/render/AnimalModels.js`·`src/client/render/CharacterRig.js` 를 새 총 넣기 전 커밋(59a2cbd) 상태로 — 세 파일은 그 뒤 총·손만 바뀌었다. 다른 작업(케이크·횃불·결과 화면·방장 자동 선택·창빛·미술실)은 그대로. 새 총 GLB·원본 그림은 저장소에 남김.
- 새 총으로 다시 할 때 알게 된 것(아래 두 기록): 총 손잡이를 손에 맞추면 3인칭 파묻힘이 풀림(`CharacterRig.placeGun` 에 grip 사용), 앞발 GLB 는 주먹 구멍이 총 앞몸통보다 작아 손을 올리면 뚫음 → 총 왼쪽 옆으로 붙이기(dx -0.075·dy 0.015, 곰 기준)가 쥔 모양에 가까움, 잘린 팔은 `extendForearm`(잘린 끝에 같은 색 원기둥) 방식. 코드는 커밋 6390f96·d322750 에 있다.
- **HANDOFF 정리**: 1,200줄 → 약 370줄. 예전 작업 기록(11-29 이전) → `docs/HANDOFF_log.md`, 예전 질문·답·잉크병 기획 상세·Firebase 준비·성능 메모 → `docs/HANDOFF_reference.md`, 3D·2D·효과음 목록과 ComfyUI 설치 기록 → `docs/ASSET_LISTS.md`. "의논 중"·"다음 할 일"은 지금 기준으로 새로 씀(AI 점검: TURN 중계, 높은 곳 악용, 재접속 등), "알려진 문제"에 3개 추가.

(이보다 오래된 작업 기록은 `docs/HANDOFF_log.md` — 2026-11-30 사용자: HANDOFF 가 너무 길다)
