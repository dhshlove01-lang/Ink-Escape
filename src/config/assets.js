// 2D 이미지 목록 (tools/process_assets.py 가 만든 webp). 새 이미지는 한 줄 추가.
// 못 불러오면 각 화면이 기존 코드 그리기로 대체한다.

const A = 'assets/';

export const IMAGE_DEFS = {
  // 맵 텍스처
  'tex.wall': A + 'tex/wall.webp',
  'tex.floor': A + 'tex/floor.webp',
  'tex.pillar': A + 'tex/pillar.webp',
  'tex.palace_wall': A + 'tex/palace_wall.webp', // 대마왕 궁전 (심리스 1024)
  'tex.maze_wall': A + 'tex/maze_wall.jpg',
  'tex.palace_sky': A + 'tex/palace_sky.webp', // 궁전 높은 창 밖 하늘 (2:1 파노라마, 원본 art/reference/palace_sky/ref_gemini.webp — 창틀 자르고 노을을 위 30% 로, 좌우 이음 · 2026-12-03)
  // 미술실 벽 그림 6장 (2026-12-02 사용자, 마스킹 테이프 붙은 아이들 낙서 — render/WallArt.js, 테마 wallArt)
  'art.wall1': A + 'tex/artroom/wall_1.webp',
  'art.wall2': A + 'tex/artroom/wall_2.webp',
  'art.wall3': A + 'tex/artroom/wall_3.webp',
  'art.wall4': A + 'tex/artroom/wall_4.webp',
  'art.wall5': A + 'tex/artroom/wall_5.webp',
  'art.wall6': A + 'tex/artroom/wall_6.webp', // 2026-11-30 Gemini 이끼 돌 (원본 art/textures/maze_*_ref_gemini.webp)
  'tex.maze_floor': A + 'tex/maze_floor.jpg', // 18% 어둡게
  'tex.maze_ceiling': A + 'tex/maze_ceiling.jpg',
  'tex.palace_floor': A + 'tex/palace_floor.jpg', // 2026-11-30 Gemini 손그림 금테 흑요석 (원본 art/textures/palace_floor2_ref_gemini.webp)
  'tex.palace_carpet': A + 'tex/palace_carpet.webp',
  'tex.palace_ceiling': A + 'tex/palace_ceiling.jpg', // 2026-11-30 Gemini 금빛 고딕 볼트 (25% 어둡게, 원본 art/textures/palace_ceiling2_ref_gemini.webp)
  'tex.art_wall': A + 'tex/art_wall.jpg', // 2026-11-30 Gemini 크림색 물감 벽 (원본 art/textures/art_*_ref_gemini.webp) — 햇살 미술실
  'tex.art_floor': A + 'tex/art_floor.jpg', // 밝은 나무 마루 (물감 방울)
  'tex.art_ceiling': A + 'tex/art_ceiling.jpg', // 나무 격자 천장 판
  // 이펙트 (vfx.* 중 검은 배경은 가산 합성으로 그린다)
  'vfx.muzzle': A + 'vfx/muzzle.webp',
  'vfx.spark': A + 'vfx/spark.webp',
  // 보스·초대형 맞을 때 펑 (2026-12-02 사용자 그림, tools/process_vfx_art.py): 잉크 폭발 · 찢어진 종이 별 · 크레용 충격 별
  'vfx.boss_hit_1': A + 'vfx/boss_hit_1.webp',
  'vfx.boss_hit_2': A + 'vfx/boss_hit_2.webp',
  'vfx.boss_hit_3': A + 'vfx/boss_hit_3.webp',
  'vfx.grenade': A + 'vfx/grenade.webp',
  'vfx.eraser_boom': A + 'vfx/eraser_boom.webp',
  'vfx.summon': A + 'vfx/summon.webp',
  'vfx.summon_boss': A + 'vfx/summon_boss.webp',
  'vfx.proj_black': A + 'vfx/spark.webp',
  'vfx.proj_red': A + 'vfx/proj_red.webp',
  'vfx.proj_blue': A + 'vfx/proj_blue.webp',
  'vfx.proj_yellow': A + 'vfx/proj_yellow.webp',
  'vfx.proj_purple': A + 'vfx/proj_purple.webp',
  // UI
  // 로고 (2026-12-02 사용자: '종이 찢어진 로고 5종' 중 2번 랜섬노트 콜라주. 옛 로고 = ui/logo_v1.webp, 5종 비교 art/ui/title/torn_logos_sheet.png)
  'ui.logo': A + 'ui/logo.webp',
  'ui.title_card': A + 'ui/title_card_frame_b.webp', // 시작 화면 팝업 카드 = 크라프트 스케치북 콜라주 틀 B (같은 묶음)
  'ui.title_bg': A + 'ui/title_bg.webp',
  'ui.paper': A + 'ui/paper.webp',
  'ui.spawn_btn': A + 'ui/spawn_btn.webp',
  'ui.timer_frame': A + 'ui/timer/frame.webp', // 시간 옆 타이머 바 틀 (2026-12-02 사용자, tools/process_timer_art.py)
  'ui.timer_fill': A + 'ui/timer/fill.webp', // 그 채움 막대
  'ui.eraser': A + 'ui/icons/eraser.webp',
  'ui.ring_empty': A + 'ui/erase_ring/empty.webp', // E 길게(잉크병 지우기·부활) 진행 링 — 빈 링 (2026-12-02 사용자, tools/process_ring_art.py)
  'ui.ring_fill': A + 'ui/erase_ring/fill.webp', // 그 채움 (진행만큼 시계 방향으로 드러남)
  // 술래 화면 버튼 판 (2026-12-02 사용자 Gemini, tools/process_button_art.py): 판(늘려 깖) + 왼쪽 문양 칸(원래 비율로 얹음)
  'ui.btn_spawn': A + 'ui/buttons/spawn.webp',
  'ui.btn_spawn_emblem': A + 'ui/buttons/spawn_emblem.webp',
  'ui.btn_boss': A + 'ui/buttons/boss.webp',
  'ui.btn_boss_emblem': A + 'ui/buttons/boss_emblem.webp',
  'ui.btn_allin': A + 'ui/buttons/allin.webp',
  'ui.btn_allin_emblem': A + 'ui/buttons/allin_emblem.webp',
  'ui.btn_inkwell': A + 'ui/buttons/inkwell.webp',
  'ui.btn_inkwell_emblem': A + 'ui/buttons/inkwell_emblem.webp',
  'ui.inkwell': A + 'ui/icons/inkwell.webp', // 잉크병 아이콘 = 게임 속 prop_inkbottle 모델을 찍은 그림 (2026-12-02) // 술래 도화지 지우개 버튼 (2026-12-02 사용자 Gemini, tools/process_preset_art.py)
  // 내 프리셋 (2026-12-02 사용자 Gemini, 원본 art/ui/presets/ref_*.webp → tools/process_preset_art.py)
  'ui.preset_panel': A + 'ui/presets/panel.webp', // 창 틀 (9-slice)
  'ui.preset_card': A + 'ui/presets/card.webp', // 8칸 하나 (테이프 붙은 공책 종이)
  'ui.preset_album': A + 'ui/presets/album.webp', // 대기방 "내 프리셋" 버튼
  'ui.preset_pin': A + 'ui/presets/pin.webp', // "시작할 때" 표시
  'ui.preset_ribbon': A + 'ui/presets/ribbon.webp', // 결과 화면 "+ 프리셋"
  'ui.bar_hp': A + 'ui/bar_hp.webp',
  'ui.bar_boss': A + 'ui/bar_boss.webp',
  'ui.pencil': A + 'ui/pencil_full.webp',
  'ui.crosshair': A + 'ui/crosshair.webp',
  'face.shiba': A + 'ui/faces/shiba.webp',
  'face.bear': A + 'ui/faces/bear.webp',
  'face.rabbit': A + 'ui/faces/rabbit.webp',
  'face.cat': A + 'ui/faces/cat.webp',
  'face.devil': A + 'ui/faces/devil.webp', // 술래 악마 초상화 (없으면 코드 그림으로 대체)
  'icon.black': A + 'ui/icons/elem_black.webp',
  'icon.red': A + 'ui/icons/elem_red.webp',
  'icon.blue': A + 'ui/icons/elem_blue.webp',
  'icon.yellow': A + 'ui/icons/elem_yellow.webp',
  'icon.purple': A + 'ui/icons/elem_purple.webp',
  'icon.fly': A + 'ui/icons/trait_fly.webp',
  'icon.dash': A + 'ui/icons/trait_dash.webp',
  'icon.ranged': A + 'ui/icons/trait_ranged.webp',
  // 상태 이상 (2026-12-01 사용자가 Gemini 로 뽑음 — 둥근 사각 틀로 속성 아이콘과 구분, 워터마크 지움)
  'icon.st_burn': A + 'ui/icons/status_burn.webp',
  'icon.st_slow': A + 'ui/icons/status_slow.webp',
  'icon.st_poison': A + 'ui/icons/status_poison.webp',
  'icon.st_invuln': A + 'ui/icons/status_invuln.webp',
  // 증강 아이콘 20 + 고르는 창·카드 바탕 (2026-12-01 사용자가 Gemini 로 뽑음 — 원본 art/ui/augments/ref_*, 만든 도구 tools/process_augment_art.py)
  'aug.tummy': A + 'ui/augments/tummy.webp',
  'aug.snack': A + 'ui/augments/snack.webp',
  'aug.paws': A + 'ui/augments/paws.webp',
  'aug.pierce': A + 'ui/augments/pierce.webp',
  'aug.eraserShot': A + 'ui/augments/eraserShot.webp',
  'aug.heart': A + 'ui/augments/heart.webp',
  'aug.cheer': A + 'ui/augments/cheer.webp',
  'aug.eraserPro': A + 'ui/augments/eraserPro.webp',
  'aug.swift': A + 'ui/augments/swift.webp',
  'aug.rescue': A + 'ui/augments/rescue.webp',
  'aug.pencil': A + 'ui/augments/pencil.webp',
  'aug.sharpener': A + 'ui/augments/sharpener.webp',
  'aug.twin': A + 'ui/augments/twin.webp',
  'aug.thick': A + 'ui/augments/thick.webp',
  'aug.sharp': A + 'ui/augments/sharp.webp',
  'aug.wind': A + 'ui/augments/wind.webp',
  'aug.recycle': A + 'ui/augments/recycle.webp',
  'aug.bigBrush': A + 'ui/augments/bigBrush.webp',
  'aug.sticky': A + 'ui/augments/sticky.webp',
  'aug.shadow': A + 'ui/augments/shadow.webp',
  'ui.aug_panel_player': A + 'ui/augments/panel_player.webp',
  'ui.aug_panel_tagger': A + 'ui/augments/panel_tagger.webp',
  'ui.aug_card_player': A + 'ui/augments/card_player.webp',
  'ui.aug_card_tagger': A + 'ui/augments/card_tagger.webp',
  // 쓰러진 캐릭터 종이 그림 (2026-12-01 사용자가 Gemini 로 뽑음 — 기절한 전신 + 흰 스티커 테두리). 없으면 3D 몸을 눕힌다
  'ko.shiba': A + 'ui/knockout/shiba.webp',
  'ko.bear': A + 'ui/knockout/bear.webp',
  'ko.rabbit': A + 'ui/knockout/rabbit.webp',
  'ko.cat': A + 'ui/knockout/cat.webp',
  // 공용 UI 키트 (tools/process_ui_kit.py → assets/ui/kit). 모두 불러와지면 body 에 art-kit (style.css)
  'kit.btn_primary': A + 'ui/kit/btn_primary.webp',
  'kit.btn_primary_hover': A + 'ui/kit/btn_primary_hover.webp',
  'kit.btn_primary_down': A + 'ui/kit/btn_primary_down.webp',
  'kit.btn_secondary': A + 'ui/kit/btn_secondary.webp',
  'kit.btn_secondary_hover': A + 'ui/kit/btn_secondary_hover.webp',
  'kit.btn_secondary_down': A + 'ui/kit/btn_secondary_down.webp',
  'kit.btn_danger': A + 'ui/kit/btn_danger.webp',
  'kit.btn_danger_hover': A + 'ui/kit/btn_danger_hover.webp',
  'kit.btn_danger_down': A + 'ui/kit/btn_danger_down.webp',
  'kit.btn_disabled': A + 'ui/kit/btn_disabled.webp',
  'kit.panel_large': A + 'ui/kit/panel_large.webp',
  'kit.card_small': A + 'ui/kit/card_small.webp',
  'kit.input': A + 'ui/kit/input.webp',
  'kit.chip_gray': A + 'ui/kit/chip_gray.webp',
  'kit.chip_yellow': A + 'ui/kit/chip_yellow.webp',
  'kit.popup': A + 'ui/kit/popup.webp',
  'kit.banner_alert': A + 'ui/kit/banner_alert.webp',
  'kit.badge_crown': A + 'ui/kit/badge_crown.webp',
  'kit.badge_check': A + 'ui/kit/badge_check.webp',
  // 게임 중 공지: 띠 4장 + 아이콘 16개 (2026-12-03 사용자 Gemini 한 장 — 원본 art/ui/announce/ref_sheet.webp, 만든 도구 tools/process_announce_art.py)
  ...Object.fromEntries(['info', 'warn', 'good', 'boss'].map((k) => [`ann.band_${k}`, `${A}ui/announce/band_${k}.webp`])),
  ...Object.fromEntries(['start', 'onemin', 'door', 'frenzy', 'down', 'revive', 'respawn', 'escape', 'drop', 'medkit', 'levelup', 'cards', 'boss', 'giant', 'well_erased', 'warn']
    .map((k) => [`ann.${k}`, `${A}ui/announce/${k}.webp`])),
};

// 벽·바닥에 흩뿌릴 낙서 데칼
export const DECALS = {
  chalk: Array.from({ length: 12 }, (_, i) => `${A}decals/chalk_${String(i + 1).padStart(2, '0')}.webp`),
  red: Array.from({ length: 8 }, (_, i) => `${A}decals/red_${String(i + 1).padStart(2, '0')}.webp`),
};
