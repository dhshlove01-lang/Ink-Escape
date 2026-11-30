// 네트워크 메시지 이름. 모든 메시지는 { t: MSG.X, ...payload } 모양의 평범한 객체다.
// 통신 수단(PeerJS, 메모리, 나중에 Steam)이 바뀌어도 이 규칙은 그대로다.

export const MSG = {
  // client → host
  HELLO: 'hello',          // { name }
  PICK_ROLE: 'role',       // { role: 'tagger' | 'player' | 'random' }
  PICK_ANIMAL: 'animal',   // { animal }
  READY: 'ready',          // { ready: bool }
  SETTINGS: 'settings',    // { matchSeconds }   (방 만든 사람만)
  START: 'start',          // {}                 (방 만든 사람만)
  PSTATE: 'ps',            // { x, y, z, yaw, moving }
  HIT: 'hit',              // { id, d }
  SHOT: 'shot',            // { a:[x,y,z], b:[x,y,z] }  연출용
  GRENADE: 'gren',         // { x, z }
  REVIVE: 'rev',           // { target | null }
  SPAWN: 'spawn',          // { strokes, x, z, boss, allIn }
  VIEW: 'view',            // { tagger: bool }  (혼자 테스트에서 화면 전환)
  PONG: 'pong',            // { at }
  AUG_PICK: 'augpick',     // { side: 'player'|'tagger', key }  보급 증강 고르기
  WELL: 'well',            // { x, z }  술래: 잉크병 놓기 (2026-11-30)
  ERASE: 'erase',          // { id | null }  플레이어: 잉크병 지우기 시작·그만 (E 길게)
  // 계산 PC(호스트) 옮기기 — 경기 시작 때 핑 좋은 사람으로 (2026-11-30, server/HostMigration.js)
  PROBE_RESULT: 'proberes',  // { rtt: { 상대 id: ms } }  다른 손님까지 잰 핑
  MIGRATE_READY: 'migready', // { addr }  새 호스트: 새 주소로 방을 열었음

  // host → client
  WELCOME: 'welcome',      // { id, host: bool }
  LOBBY: 'lobby',          // { members, settings, ownerId }
  MATCH_START: 'mstart',   // { you, roster, settings, mapId, doorCount, solo }
  SNAP: 'snap',            // 상태 스냅샷
  EVENT: 'ev',             // { e: 이벤트 이름, ... }
  SPAWN_RESULT: 'spres',   // { ok, reason }
  GAME_OVER: 'over',       // { winner: 'players'|'tagger', reason, stats }
  PING: 'ping',            // { at }
  ERROR: 'err',            // { message }
  OFFER: 'offer',          // { side, cards:[key], sec }  나에게 온 증강 카드 3장
  WELL_RESULT: 'wellres',  // { ok, reason }  잉크병 놓기 결과 (술래에게)
  PROBE: 'probe',          // { targets: [{ id, addr }] }  이 사람들까지 핑을 재서 알려 줘
  MIGRATE: 'migrate',      // { snapshot }  네가 새 호스트 — 이 로비 상태로 새 방을 열어 줘
  MIGRATE_GO: 'miggo',     // { addr, host, name }  모두 새 주소로 다시 접속 (HELLO 에 resume = 예전 id)
  REDIRECT: 'redirect',    // { addr }  이 방은 옮겨 갔다 — 새 주소로
};

export const EV = {
  PENDING: 'pending',      // { id, x, z, r, kind, at, icons }
  MSPAWN: 'mspawn',        // { id, x, z, strokes, st }
  MDIE: 'mdie',            // { id, by }
  MHIT: 'mhit',            // { id }
  SHOT: 'shot',            // { from, a, b }
  GREN_THROW: 'gthrow',    // { from, x, z, fuse }
  GREN_BOOM: 'gboom',      // { x, z, r }
  PDAMAGE: 'pdmg',         // { id, amount }
  PDEATH: 'pdeath',        // { id }
  PREVIVE: 'previve',      // { id, by, x, z }
  PRESPAWN: 'prespawn',    // { id, x, z }
  PESCAPE: 'pescape',      // { id }
  BOSS: 'boss',            // { id, kind, icons }
  ONE_MIN: 'onemin',
  DOOR_REVEAL: 'doorrev',  // { door }
  DOOR_OPEN: 'dooropen',   // { door }
  PROJ: 'proj',            // { id, x, y, z, vx, vz, color }
  PROJ_END: 'projend',     // { id }
  NOTICE: 'notice',        // { text }
  SUPPLY: 'supply',        // { id, x, z }      보급 상자 떨어짐
  SUPPLY_TAKE: 'supplytake', // { id, by }      누가 상자를 열었나
  SUPPLY_GONE: 'supplygone', // { id }
  AUG: 'aug',              // { id, side, key, n }  누가 어떤 증강을 얻었나 (n = 지금 개수)
  SPLASH: 'splash',        // { x, z, r }       지우개 탄 작은 폭발
  PUDDLE: 'puddle',        // { x, z, r, sec }  끈적 잉크 웅덩이
  HEART: 'heart',          // { id }            두 번째 심장 발동
  LEVEL: 'level',          // { id, level }     경험치로 레벨업 (증강 카드가 따라온다)
  WELL_ADD: 'welladd',     // { id, x, z, grownAt }  잉크병 놓임 (준비 시간엔 술래에게만)
  WELL_GONE: 'wellgone',   // { id, by }        잉크병 지워짐
  WELL_SYNC: 'wellsync',   // { list:[{id,x,z,grownAt}], max }  준비가 끝날 때 모두에게 병 목록
  PREP_END: 'prepend',     // { pos: { id: [x, z] } }  준비 시간 끝 — 플레이어는 가운데로 모여 시작
};

export const ROLE = { TAGGER: 'tagger', PLAYER: 'player', RANDOM: 'random', NONE: 'none' };
export const ANIMALS = ['shiba', 'bear', 'rabbit', 'cat', 'devil'];
// 2026-11-30 사용자: 악마는 술래 전용. 플레이어는 악마를 못 고르고, 술래는 악마만 (로비 단상·결과 화면에만 나온다)
export const TAGGER_ANIMAL = 'devil';
export const PLAYER_ANIMALS = ANIMALS.filter((a) => a !== TAGGER_ANIMAL);
export const AI_LEVELS = ['easy', 'normal', 'hard']; // AI 술래 난이도 (로비에서 방장이 고름)
// 캐릭터 이름은 번역 사전의 animal.키 (client/i18n.js 의 t('animal.' + 키))

export const PSTATE = { ALIVE: 0, DEAD: 1, ESCAPED: 2, OUT: 3 };
export const STATUS_BIT = { BURN: 1, SLOW: 2, POISON: 4, INVULN: 8, AFK: 16 };
