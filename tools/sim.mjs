// 밸런스 모의전 (2026-11-30): 실제 방장 서버 코드(Match·AiTagger·BotPlayers)를 화면 없이 빠르게 돌려 승률을 잰다.
// 사람 대신 봇 플레이어, 술래는 AI 술래. 명중률은 실제로 잰 값(맞은 발 / 쏜 발)이 --acc 가 되게 봇 명중 확률을 맞춘다.
//
// 쓰는 법 (저장소 루트에서):
//   node tools/sim.mjs                                  기본: 1~4인 × 궁전·미로 × 판 수 --runs, 술래 '보통', 명중률 75%
//   node tools/sim.mjs --n 4 --runs 40 --maps palace
//   node tools/sim.mjs --set '{"gun":{"dmg":12},"monster":{"hpPerInk":24}}'   balance.js 값을 잠시 바꿔서
//   node tools/sim.mjs --json                           결과를 JSON 한 줄로 (다른 스크립트가 읽게)
//   node tools/sim.mjs --level hard                     술래 AI 난이도 (봇 움직임은 --bot, 기본 normal 로 고정)
//   node tools/sim.mjs --grant '{"player":["tummy"]}'   증강을 시작부터 준다 (모든 플레이어 / "tagger":[...] 는 술래) — 증강 세기 재기 (2026-12-02)
// 판마다 다른 씨앗(seed)을 써서 같은 명령은 같은 결과가 나온다.

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

const args = parseArgs(process.argv.slice(2));

if (isMainThread) await main();
else await worker();

async function main() {
  const ns = (args.n || '1,2,3,4').split(',').map(Number);
  const maps = (args.maps || 'palace,maze,artroom').split(',');
  const runs = Number(args.runs || 24);
  const jobs = [];
  for (const n of ns) for (const mapId of maps) for (let r = 0; r < runs; r++) jobs.push({ n, mapId, seed: 1000 + r * 7919 + n * 131 });
  const opts = { acc: Number(args.acc || 0.75), level: args.level || 'normal', bot: args.bot || 'normal', set: args.set ? JSON.parse(args.set) : null, attr: args.attr ? JSON.parse(args.attr) : null, grant: args.grant ? JSON.parse(args.grant) : null };

  const results = await pool(jobs, opts, Math.max(1, Math.min(Number(args.threads || availableParallelism() - 1), jobs.length)));
  const out = {};
  for (const n of ns) {
    const rs = results.filter((r) => r.n === n);
    const tw = rs.filter((r) => r.winner === 'tagger');
    out[n] = {
      games: rs.length,
      taggerWin: round(tw.length / rs.length, 3),
      wipeSec: tw.length ? Math.round(avg(tw.map((r) => r.time))) : null,
      firstDownSec: Math.round(avg(rs.map((r) => r.firstDown ?? 600))),
      acc: round(sum(rs.map((r) => r.hits)) / Math.max(1, sum(rs.map((r) => r.shots))), 3),
      kills: round(avg(rs.map((r) => r.kills)), 1),
      spawns: round(avg(rs.map((r) => r.spawns)), 1),
      bosses: round(avg(rs.map((r) => r.bosses)), 2),
      deaths: round(avg(rs.map((r) => r.deaths)), 2),
      monAlive: round(avg(rs.map((r) => r.monAlive)), 2),
      ttkNormal: round(avg(rs.map((r) => r.ttkNormal).filter((v) => v != null)), 1),
      // 레벨 1·2·3: 평균 도달 시각(초) / 도달한 플레이어 비율
      lv: [0, 1, 2].map((i) => { const ts = rs.flatMap((r) => r.lvAt?.[i] || []); return ts.length ? Math.round(avg(ts)) + 's/' + Math.round((ts.length / (rs.length * n)) * 100) + '%' : '-'; }).join(' '),
      dmgTaken: Math.round(avg(rs.map((r) => r.dmgTaken))),
      dmgSrc: srcShare(rs),
      byMap: Object.fromEntries(maps.map((id) => [id, round(rs.filter((r) => r.mapId === id && r.winner === 'tagger').length / Math.max(1, rs.filter((r) => r.mapId === id).length), 2)])),
    };
  }
  if (args.json) console.log(JSON.stringify(out));
  else {
    console.log(`술래 ${opts.level} · 명중률 목표 ${opts.acc} · 판 ${runs}×${maps.join('+')}${opts.set ? ' · 바꾼 값 ' + JSON.stringify(opts.set) : ''}`);
    console.table(Object.fromEntries(Object.entries(out).map(([n, o]) => [n + '인', { ...o, byMap: JSON.stringify(o.byMap), dmgSrc: o.dmgSrc }])));
  }
}

function pool(jobs, opts, size) {
  return new Promise((resolve, reject) => {
    const results = [];
    let next = 0, live = 0;
    const file = fileURLToPath(import.meta.url);
    const spawn = () => {
      if (next >= jobs.length) {
        if (!live) resolve(results);
        return;
      }
      const job = jobs[next++];
      live++;
      const w = new Worker(file, { workerData: { job, opts }, argv: [] });
      w.once('message', (r) => results.push(r));
      w.once('error', reject);
      w.once('exit', () => {
        live--;
        spawn();
      });
    };
    for (let i = 0; i < size; i++) spawn();
  });
}

async function worker() {
  const { job, opts } = workerData;
  const [{ Match }, { createMap }, { createJudge }, { BALANCE }, { PALETTE, ATTRIBUTES }, { COMMANDS }, { MSG, PSTATE }] = await Promise.all([
    import('../src/server/Match.js'),
    import('../src/shared/map/maps.js'),
    import('../src/shared/judge/Judge.js'),
    import('../src/config/balance.js'),
    import('../src/shared/attributes.js'),
    import('../src/server/commands.js'),
    import('../src/shared/protocol.js'),
  ]);
  const b = structuredClone(BALANCE);
  if (opts.set) deepMerge(b, opts.set);
  if (opts.attr) deepMerge(ATTRIBUTES, opts.attr); // 속성 표(화상·독 등)도 잠시 바꿔 볼 수 있게 — 이 작업자 안에서만
  // 봇 = "평범한 사람 플레이어" 대역: 움직임(반응·피하기·거리 두기)은 --bot 난이도(기본 normal)로 고정하고 명중 확률만 목표 명중률에.
  //  술래 난이도(--level)를 바꿔도 봇은 그대로 → 술래 AI 난이도만의 차이를 잰다 (2026-11-30 수정: 처음엔 봇도 같이 바뀌었다).
  // 봇은 멀수록 덜 맞히고(BotPlayers near) 연사 한도로 버려지는 명중도 있어, 잰 명중률 ≈ hit × 0.98 (2026-11-30 측정)
  b.ai.bot.sim = { ...b.ai.bot[opts.bot], hit: Math.min(1, opts.acc / 0.98) };

  let seed = job.seed;
  const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const realRandom = Math.random;
  Math.random = rng; // 쌍둥이 붓 등 Math.random 을 쓰는 곳도 같은 씨앗으로

  let shots = 0, hits = 0, firstDown = null, dmgTaken = 0;
  const lvAt = [[], [], []]; // 레벨 1·2·3 이 된 시각 (경험치 레벨업, 2026-11-30)
  const ttk = [];
  const shot = COMMANDS[MSG.SHOT], hit = COMMANDS[MSG.HIT];
  COMMANDS[MSG.SHOT] = (m, p, msg) => (shots++, shot(m, p, msg));
  COMMANDS[MSG.HIT] = (m, p, msg) => (hits++, hit(m, p, msg));

  const judge = createJudge({ balance: b, palette: PALETTE, attributes: ATTRIBUTES });
  const players = Array.from({ length: job.n }, (_, i) => ({ id: 'bot' + (i + 1), name: 'BOT', animal: 'shiba', bot: true }));
  const m = new Match({
    balance: b, map: createMap(job.mapId), judge, paletteLength: PALETTE.length,
    roster: { taggerId: 'ai', taggerName: 'AI', ai: { level: opts.level }, botLevel: 'sim', players }, solo: false,
    settings: { matchSeconds: b.match.seconds, prepSeconds: 0 }, // 준비 시간 없이 — 처음 잉크병은 바로 자동 배치 rng,
    out: {
      emit(e) {
        if (e.e === 'pdeath' && firstDown == null) firstDown = m.time;
        if (e.e === 'level' && lvAt[e.level - 1]) lvAt[e.level - 1].push(m.time);
        if (e.e === 'mspawn') born.set(e.id, { t: m.time, kind: e.st.kind });
        if (e.e === 'mdie') {
          const x = born.get(e.id);
          if (x && x.kind === 'normal') ttk.push(m.time - x.t);
        }
      },
      sendTo() {},
    },
  });
  const born = new Map();
  // 시작부터 증강 주기 (--grant)
  for (const k of opts.grant?.player || []) for (const p of m.players.values()) m.supply.choose(m, 'player', p.id, k, 'grant');
  for (const k of opts.grant?.tagger || []) m.supply.choose(m, 'tagger', m.tagger.id, k, 'grant');
  // 플레이어가 받은 피해를 어디서 왔는지(근접·돌진 = MonsterSystem, 탄 = ProjectileSystem, 화상·독 = StatusSystem)
  let cur = '';
  const src = {};
  for (const s of m.systems) {
    const up = s.update.bind(s);
    s.update = (mm, d) => ((cur = s.constructor.name), up(mm, d));
  }
  const dp = m.damagePlayer.bind(m);
  m.damagePlayer = (p, amount, o) => {
    if (p.state === PSTATE.ALIVE && !p.afk && m.time >= p.invulnUntil && amount > 0) {
      dmgTaken += amount;
      src[cur] = (src[cur] || 0) + amount;
    }
    return dp(p, amount, o);
  };
  let monSum = 0, ticks = 0;
  const dt = 1 / 30;
  while (!m.result && m.time < b.match.seconds + 120) {
    m.tick(dt);
    monSum += m.monsters.size;
    ticks++;
  }
  Math.random = realRandom;
  const ps = [...m.players.values()];
  parentPort.postMessage({
    n: job.n, mapId: job.mapId,
    winner: m.result?.winner || 'players', time: m.time, firstDown, lvAt,
    shots, hits,
    kills: sum(ps.map((p) => p.kills)), deaths: sum(ps.map((p) => p.deaths)),
    spawns: m.tagger.spawned, bosses: m.tagger.bosses,
    monAlive: monSum / Math.max(1, ticks),
    ttkNormal: ttk.length ? avg(ttk) : null,
    dmgTaken: dmgTaken / job.n,
    src,
  });
}

// 받은 피해 출처 비율 "근접 60 / 탄 25 / 상태 15"
function srcShare(rs) {
  const t = { MonsterSystem: 0, ProjectileSystem: 0, StatusSystem: 0 };
  for (const r of rs) for (const [k, v] of Object.entries(r.src)) t[k] = (t[k] || 0) + v;
  const all = sum(Object.values(t)) || 1;
  return `근접 ${Math.round((t.MonsterSystem / all) * 100)} / 탄 ${Math.round((t.ProjectileSystem / all) * 100)} / 상태 ${Math.round((t.StatusSystem / all) * 100)}`;
}

function deepMerge(a, b) {
  for (const [k, v] of Object.entries(b)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && a[k] && typeof a[k] === 'object') deepMerge(a[k], v);
    else a[k] = v;
  }
}
function parseArgs(list) {
  const o = {};
  for (let i = 0; i < list.length; i++) {
    if (!list[i].startsWith('--')) continue;
    const k = list[i].slice(2);
    o[k] = list[i + 1] && !list[i + 1].startsWith('--') ? list[++i] : true;
  }
  return o;
}
function sum(a) {
  return a.reduce((x, y) => x + y, 0);
}
function avg(a) {
  return a.length ? sum(a) / a.length : 0;
}
function round(v, d) {
  return Math.round(v * 10 ** d) / 10 ** d;
}
