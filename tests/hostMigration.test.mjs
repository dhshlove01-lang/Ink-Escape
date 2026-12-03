// 계산 PC(호스트) 자동 선택 — 경기 시작 때 (2026-11-30). 가짜 네트워크로 전체 흐름을 돌린다:
// 방장 서버가 핑을 재게 하고 → 가장 나쁜 핑이 가장 작은 손님으로 옮기고 → 모두 다시 접속 → 새 호스트에서 경기 시작.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameServer } from '../src/server/GameServer.js';
import { MemoryLink } from '../src/net/Link.js';
import { Connection } from '../src/client/Connection.js';
import { measureAll, openMigratedRoom } from '../src/client/HostSwitch.js';
import { pickHost } from '../src/shared/hostElection.js';
import { createJudge } from '../src/shared/judge/Judge.js';
import { BALANCE } from '../src/config/balance.js';
import { PALETTE, ATTRIBUTES } from '../src/shared/attributes.js';
import { createMap } from '../src/shared/map/maps.js';
import { MSG } from '../src/shared/protocol.js';

const judge = createJudge({ balance: BALANCE, palette: PALETTE, attributes: ATTRIBUTES });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const createServer = ({ solo = false, restore = null } = {}) => new GameServer({ balance: BALANCE, judge, paletteLength: PALETTE.length, createMap, solo, restore });

test('선출: 가장 나쁜 핑이 가장 작은 사람, 차이가 작으면 그대로', () => {
  // h(호스트)는 b 까지 200ms. a 는 모두에게 30ms 안쪽
  const m = { h: { a: 40, b: 200 }, a: { h: 40, b: 30 }, b: { h: 200, a: 30 } };
  const rtt = (x, y) => m[x]?.[y] ?? null;
  assert.deepEqual(pickHost(['h', 'a', 'b'], rtt, 'h', 30).id, 'a');
  assert.equal(pickHost(['h', 'a', 'b'], rtt, 'h', 500).move, false); // 이득이 기준보다 작음
  assert.equal(pickHost(['h', 'a', 'b'], () => null, 'h', 0).move, false); // 못 쟀으면 그대로
});

// 가짜 네트워크: 방 코드 → 서버, 사람마다 주소와 핑 표
function fakeNet(world, me) {
  return {
    randomRoomCode: () => 'R' + ++world.seq,
    hostRoom: async (code, onLink) => {
      world.rooms.set(code, onLink);
      return { code, close: () => world.rooms.delete(code) };
    },
    joinRoom: async (code) => {
      const onLink = world.rooms.get(code);
      if (!onLink) throw new Error('net.peerUnavailable');
      const [a, b] = MemoryLink.pair();
      onLink(a);
      b.addr = me;
      return b;
    },
    measure: async (addr) => world.ping[me]?.[addr] ?? null,
  };
}

// App 의 계산 PC 옮기기 부분만 흉내 낸 손님 (화면 없음 — HostSwitch 함수는 진짜)
function client(world, name, link, net) {
  const c = { name, net, log: [], server: null, nextHost: null };
  const connect = (lnk, resume) => {
    const conn = new Connection(lnk);
    c.conn = conn;
    conn.on(MSG.WELCOME, (m) => (c.me = m.id));
    conn.on(MSG.MATCH_START, (m) => c.log.push(m));
    conn.on(MSG.PROBE, async (m) => conn.send({ t: MSG.PROBE_RESULT, rtt: await measureAll(net, m.targets) }));
    conn.on(MSG.MIGRATE, async (m) => {
      c.nextHost = await openMigratedRoom({ createServer, network: net, snapshot: m.snapshot });
      conn.send({ t: MSG.MIGRATE_READY, addr: c.nextHost.addr });
    });
    conn.on(MSG.MIGRATE_GO, async (m) => {
      const resume = c.me;
      let next;
      if (c.nextHost && m.host === c.me) {
        c.server = c.nextHost.server;
        const [a, b] = MemoryLink.pair();
        c.server.attach(a, { local: true });
        next = b;
      } else next = await net.joinRoom(m.addr);
      const old = conn;
      c.conn = null;
      old.close();
      connect(next, resume);
    });
    conn.on(MSG.REDIRECT, async (m) => connect(await net.joinRoom(m.addr), null));
    conn.send({ t: MSG.HELLO, name, addr: lnk.addr || null, resume });
  };
  connect(link, null);
  return c;
}

test('경기 시작: 핑 좋은 손님으로 계산 PC 를 옮기고, 역할·동물 그대로 새 호스트에서 시작', async () => {
  const world = { seq: 0, rooms: new Map(), ping: { A: { B: 30 }, B: { A: 30 } } };
  // 예전 호스트 H: 자기 서버 + 메모리 연결. H↔A 40ms, H↔B 200ms (PONG 값을 직접 넣는다)
  const old = createServer();
  old.lobby.settings.prepSeconds = 0;
  world.rooms.set('ROOM1', (l) => old.attach(l));
  const [ha, hb] = MemoryLink.pair();
  old.attach(ha, { local: true });
  const H = client(world, 'H', hb, fakeNet(world, 'H'));
  const A = client(world, 'A', await fakeNet(world, 'A').joinRoom('ROOM1'), fakeNet(world, 'A'));
  const B = client(world, 'B', await fakeNet(world, 'B').joinRoom('ROOM1'), fakeNet(world, 'B'));
  await sleep(20);
  const ids = [...old.lobby.members.keys()];
  old.lobby.members.get(ids[1]).ping = 40; // A
  old.lobby.members.get(ids[2]).ping = 200; // B
  B.conn.send({ t: MSG.PICK_ROLE, role: 'tagger' });
  const aAnimal = old.lobby.members.get(ids[1]).animal; // 들어올 때 무작위로 받은 토끼 색 (2026-12-01)
  await sleep(10);
  // 모두 READY 전엔 시작 안 됨 (2026-12-03)
  H.conn.send({ t: MSG.START });
  await sleep(40);
  assert.equal(old.match, null, 'READY 전에는 시작 못 함');
  assert.equal(old.movedTo, null);
  for (const c of [A, B]) c.conn.send({ t: MSG.READY, ready: true });
  await sleep(10);
  H.conn.send({ t: MSG.START });
  await sleep(150);

  assert.ok(A.server, 'A 가 새 호스트');
  assert.equal(old.movedTo, A.nextHost.addr);
  const starts = [H, A, B].map((c) => c.log.at(-1));
  assert.ok(starts.every(Boolean), '셋 다 새 호스트에서 경기 시작 메시지를 받음');
  assert.equal(starts[0].roster.taggerName, 'B'); // 술래 그대로
  assert.equal(starts[0].roster.players.find((p) => p.name === 'A').animal, aAnimal); // 토끼 색 그대로
  assert.equal(A.server.lobby.members.get(A.server.lobby.ownerId).name, 'H'); // 방 주인(설정·시작 권한)은 그대로 H
  assert.ok(A.server.match, '경기는 새 호스트 서버에서');
  assert.equal(old.match, null);

  // 예전 방 코드로 새로 온 사람은 새 주소로 넘겨진다
  const D = client(world, 'D', await fakeNet(world, 'D').joinRoom('ROOM1'), fakeNet(world, 'D'));
  await sleep(30);
  assert.ok(A.server.links.size >= 4, 'D 가 새 호스트에 붙음');
  for (const s of [old, A.server]) s.close();
  void D;
});

test('핑 차이가 작으면 옮기지 않고 바로 시작', async () => {
  const world = { seq: 0, rooms: new Map(), ping: { A: { B: 50 }, B: { A: 50 } } };
  const old = createServer();
  old.lobby.settings.prepSeconds = 0;
  world.rooms.set('ROOM2', (l) => old.attach(l));
  const [ha, hb] = MemoryLink.pair();
  old.attach(ha, { local: true });
  const H = client(world, 'H', hb, fakeNet(world, 'H'));
  const A = client(world, 'A', await fakeNet(world, 'A').joinRoom('ROOM2'), fakeNet(world, 'A'));
  const B = client(world, 'B', await fakeNet(world, 'B').joinRoom('ROOM2'), fakeNet(world, 'B'));
  await sleep(20);
  for (const id of [...old.lobby.members.keys()].slice(1)) old.lobby.members.get(id).ping = 45;
  for (const c of [A, B]) c.conn.send({ t: MSG.READY, ready: true });
  await sleep(10);
  H.conn.send({ t: MSG.START });
  await sleep(80);
  assert.ok(old.match, '예전 호스트가 그대로 시작');
  assert.equal(old.movedTo, null);
  assert.ok([H, A, B].every((c) => c.log.length === 1));
  old.close();
});

// 2026-12-03 사용자: "방장이 나가면 그 다음으로 들어온 사람이 방장". 게임 중이면 판을 끝내고 새 방장 로비로.
test('방장이 나감: 다음에 들어온 사람의 PC 로 방을 넘기고, 남은 사람은 그 로비로 (게임 중이면 판 끝냄)', async () => {
  for (const inMatch of [false, true]) {
    const world = { seq: 0, rooms: new Map(), ping: {} };
    const old = createServer();
    old.lobby.settings.prepSeconds = 0;
    world.rooms.set('ROOM3', (l) => old.attach(l));
    const [ha, hb] = MemoryLink.pair();
    old.attach(ha, { local: true });
    const H = client(world, 'H', hb, fakeNet(world, 'H'));
    const A = client(world, 'A', await fakeNet(world, 'A').joinRoom('ROOM3'), fakeNet(world, 'A'));
    const B = client(world, 'B', await fakeNet(world, 'B').joinRoom('ROOM3'), fakeNet(world, 'B'));
    await sleep(20);
    H.conn.send({ t: MSG.ROOM_INFO, name: '테스트 방', priv: true, code: 'ROOM3', listId: 'pabc' });
    await sleep(10);
    const over = [];
    for (const c of [A, B]) c.conn.on(MSG.GAME_OVER, (r) => over.push(r));
    if (inMatch) {
      for (const c of [A, B]) c.conn.send({ t: MSG.READY, ready: true });
      await sleep(10);
      H.conn.send({ t: MSG.START });
      await sleep(40);
      assert.ok(old.match, '경기 중');
    }
    const ok = await old.handOff();
    await sleep(60);
    assert.equal(ok, true, '넘김 성공');
    assert.ok(A.server, 'A(다음에 들어온 사람)가 새 호스트');
    const lob = A.server.lobby;
    assert.equal(lob.members.get(lob.ownerId).name, 'A', 'A 가 방장');
    assert.deepEqual([...lob.members.values()].map((m) => m.name).sort(), ['A', 'B'], 'B 도 옮겨 옴, H 는 없음');
    assert.equal(lob.room?.name, '테스트 방', '방 목록 정보도 넘어감 (새 방장이 이어 올림)');
    assert.equal(A.server.match, null, '새 방은 로비');
    if (inMatch) assert.equal(over.length, 2, '경기 중이었으면 둘 다 결과를 받음');
    old.close();
    A.server.close();
    void H; void B;
  }
});

test('방장이 나감: 남은 사람이 없으면 넘기지 않는다 (방은 바로 닫힘)', async () => {
  const old = createServer();
  const [ha, hb] = MemoryLink.pair();
  old.attach(ha, { local: true });
  client({ seq: 0, rooms: new Map(), ping: {} }, 'H', hb, fakeNet({ seq: 0, rooms: new Map(), ping: {} }, 'H'));
  await sleep(10);
  assert.equal(await old.handOff(), false);
  old.close();
});
