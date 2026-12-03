// 조립 지점 (Composition Root). 구현체를 고르고 서로 연결하는 곳은 여기 한 곳뿐이다.
// 통신 수단을 Steam 등으로 바꾸려면 network 객체만 갈아 끼우면 된다.

import { BALANCE } from './config/balance.js';
import { applyRules, loadLocalRules } from './config/balanceStore.js';
import { PALETTE, ATTRIBUTES } from './shared/attributes.js';
import { createJudge } from './shared/judge/Judge.js';
import { createMap } from './shared/map/maps.js';
import { GameServer } from './server/GameServer.js';
import * as PeerNetwork from './net/PeerNetwork.js';
import { App } from './client/App.js';
import { Sfx } from './client/render/Sfx.js';
import { Music } from './client/render/Music.js';
import { modelDefsFor } from './config/models.js';
import { ModelLibrary } from './client/render/ModelLibrary.js';
import { setModelLibrary } from './client/render/AnimalModels.js';
import { IMAGE_DEFS } from './config/assets.js';
import { loadImages, url } from './client/render/Images.js';
import { UpdateWatcher } from './client/UpdateWatcher.js';
import { mountPerfOverlay } from './client/ui/PerfOverlay.js';
import { gfx } from './client/render/GraphicsSettings.js';
import { DrawingStore } from './client/state/DrawingStore.js';
import { createGallery } from './net/gallery/index.js';
import { createRooms } from './net/rooms/index.js';
import { GALLERY } from './config/gallery.js';

// 새 배포 감지 (서비스 워커 등록·배포 전용 주소는 index.html 이 한다)
// 성능 표시 (F3)
mountPerfOverlay();

const updates = new UpdateWatcher({ base: window.BUILD_STAMP });
updates.start();

// 3D 모델 파일(GLB): 기다리지 않고 불러오기 시작. 늦게 끝나면 임시 모델을 바꿔 끼운다.
// ?models=code → 코드로 만든 모델 묶음으로 바꿔 본다 (config/models.js MODEL_VARIANTS)
const models = new ModelLibrary(modelDefsFor(new URLSearchParams(location.search).get('models')));
setModelLibrary(models);
models.loadAll();

// 옵션 창에서 바꿔 둔 밸런스 (내 PC 저장) — 내가 방장인 방은 이 값으로 (config/balanceStore.js)
applyRules(loadLocalRules());

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });

const app = new App({
  root: document.getElementById('app'),
  balance: BALANCE,
  palette: PALETTE,
  attributes: ATTRIBUTES,
  judge,
  createMap,
  // restore: 계산 PC 를 옮겨 받을 때 예전 호스트의 로비 상태 (server/HostMigration.js)
  createServer: ({ solo, restore = null }) => new GameServer({ balance: BALANCE, judge, paletteLength: PALETTE.length, createMap, solo, restore, savedDrawings: () => DrawingStore.load() }),
  network: {
    randomRoomCode: PeerNetwork.randomRoomCode,
    hostRoom: PeerNetwork.hostRoom,
    joinRoom: PeerNetwork.joinRoom,
    measure: PeerNetwork.measure, // 손님끼리 핑 재기 (계산 PC 자동 선택) — Steam 판은 Steam 핑 API 로
  },
  sfx: new Sfx(),
  music: new Music(),
  updates,
  gallery: createGallery(GALLERY), // 그림 좋아요 저장소 (지금 Firebase, 나중에 Steam — config/gallery.js)
  rooms: createRooms(GALLERY), // 방 목록 (같은 Firebase 프로젝트, 나중에 Steam 로비 목록 — src/net/rooms)
});

// 소리는 첫 클릭·키 입력 때 켤 수 있다(브라우저 규칙). 타이틀 곡은 켤 때 미리 받아 풀어 두어 그 순간 바로 나온다
app.music.warm('menu');
const unlockAudio = () => (app.sfx.unlock(), app.music.unlock());
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
// 버튼 누르는 소리 (모든 화면 공통)
document.addEventListener('click', (e) => e.target.closest?.('button') && app.sfx.play('click'));
// 2D 이미지를 (최대 4초) 기다린 뒤 시작. 늦거나 없으면 코드 그리기로 대체된다.
// 캔버스에 글씨를 그리기 전에 폰트도 준비 (이름표 등)
const loadFonts = () =>
  Promise.allSettled(['24px Jua', '24px "Luckiest Guy"', '16px Pretendard', '20px Gaegu'].map((f) => document.fonts.load(f, '가나다 ABC 123')));
await Promise.race([Promise.all([loadImages(IMAGE_DEFS), loadFonts()]), new Promise((r) => setTimeout(r, 4000))]);
// CSS 가 쓰는 UI 이미지: 불러온 것만 변수 + art-* 클래스로 켠다 (없으면 기존 CSS 모양)
for (const [key, name] of [['ui.title_bg', 'title-bg'], ['ui.spawn_btn', 'spawn-btn'], ['ui.bar_hp', 'bar-hp'], ['ui.bar_boss', 'bar-boss'], ['ui.pencil', 'pencil'], ['ui.crosshair', 'crosshair'],
  ['ui.aug_panel_player', 'aug-panel-player'], ['ui.aug_panel_tagger', 'aug-panel-tagger'], ['ui.aug_card_player', 'aug-card-player'], ['ui.aug_card_tagger', 'aug-card-tagger'],
  ['ui.preset_panel', 'preset-panel'], ['ui.preset_card', 'preset-card'], ['ui.title_card', 'title-card'],
  ['ui.timer_frame', 'timer-frame'], ['ui.timer_fill', 'timer-fill'],
  ['ui.btn_spawn', 'btn-spawn'], ['ui.btn_spawn_emblem', 'btn-spawn-emblem'], ['ui.btn_boss', 'btn-boss'], ['ui.btn_boss_emblem', 'btn-boss-emblem'],
  ['ui.ring_empty', 'ring-empty'], ['ui.ring_fill', 'ring-fill'],
  ['ann.band_info', 'ann-band-info'], ['ann.band_warn', 'ann-band-warn'], ['ann.band_good', 'ann-band-good'], ['ann.band_boss', 'ann-band-boss'],
  ['ui.btn_allin', 'btn-allin'], ['ui.btn_allin_emblem', 'btn-allin-emblem'], ['ui.btn_inkwell', 'btn-inkwell'], ['ui.btn_inkwell_emblem', 'btn-inkwell-emblem']]) {
  const u = url(key);
  if (!u) continue;
  document.documentElement.style.setProperty(`--img-${name}`, `url("${u}")`);
  document.body.classList.add(`art-${name}`);
}
// 공용 UI 키트: 하나라도 없으면 통째로 끄고 기존 CSS 모양 (반쯤 섞인 화면 방지)
const kitKeys = Object.keys(IMAGE_DEFS).filter((k) => k.startsWith('kit.'));
if (kitKeys.every((k) => url(k))) {
  for (const k of kitKeys) document.documentElement.style.setProperty(`--kit-${k.slice(4).replace(/_/g, '-')}`, `url("${url(k)}")`);
  document.body.classList.add('art-kit');
}
app.start();
window.__app = app; // 디버그·자동 테스트용
window.__gfx = gfx; // 디버그·자동 테스트용 (그래픽 설정·성능 숫자)
