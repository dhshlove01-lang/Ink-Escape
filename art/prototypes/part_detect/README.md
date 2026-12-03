# 부위 판정 시범 (2026-12-03) — 게임에는 JS 로 옮겨 넣음: src/shared/judge/detectors/parts.js (이 폴더는 참고용)

사용자 "날개라고 그렸는데 돌진으로 나오고, 생각도 안 했는데 날고" → 그림을 머리·몸통·팔·다리·날개·가시·귀로 나누는 시범.
결과 그림: `art/reference/part_preview_mock.png`.

다시 돌리기 (이 폴더에서):
1. `node samples.mjs` — 시범 그림 6장 → 지금 게임 판정 + 실루엣 → `samples.json`
2. `python3 parts.py` — 새 부위 판정 → `parts.json` (numpy)
3. 칠한 그림 png 4장은 작업 기록의 스크립트로 만들었고, `mock.html` + `NODE_PATH=$(npm root -g) node shot.cjs` 로 한 장

판정 방법 (`parts.py analyze`): 가장자리까지 거리 → 가장 두꺼운 덩어리(최대의 0.7 이상)를 그 두께의 원으로 채운 곳 = 몸통 · 나머지 가지마다
뿌리(몸통에 닿는 곳)·끝·길이·가장 두꺼운 곳으로: 가운데 위 둥근 덩어리 = 머리 / 아래쪽까지 = 다리 / 짧고 뾰족 = 가시 / 옆에 넓적 = 날개 / 가운데 위로 곧게 = 귀·뿔 / 나머지 = 팔. 붙어 그린 다리는 끝 개수로 셈.
한계: 시범 그림 6장만 맞춰 봄 — 실제 사람 그림(겹친 획, 몸 앞을 지나는 팔)으로 시험 묶음을 만들어 맞춰야 함. 게임에 넣을 땐 JS 로 옮겨 `shared/judge/detectors` 에 감지기로.
