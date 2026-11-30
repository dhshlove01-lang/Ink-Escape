// 계산 PC(호스트) 옮기기 — 클라이언트 쪽 일 (2026-11-30, 서버 쪽은 server/HostMigration.js).
// 화면(DOM)을 모르는 함수만 둔다 → App 이 부르고, Node 시험(tests/hostMigration.test.mjs)도 그대로 쓴다.
// network: main.js 의 network 객체 (hostRoom·joinRoom·randomRoomCode·measure). measure 가 없으면 핑을 못 잰다(null).

// 다른 손님들까지 핑 재기 → { 상대 id: ms | null }
export async function measureAll(network, targets) {
  const rtt = {};
  await Promise.all(
    (targets || []).map(async (t) => {
      try {
        rtt[t.id] = network.measure ? await network.measure(t.addr) : null;
      } catch {
        rtt[t.id] = null;
      }
    }),
  );
  return rtt;
}

// 내가 새 호스트: 넘겨받은 로비 상태로 서버를 만들고 새 주소로 방을 연다 → { server, hosting, addr }
export async function openMigratedRoom({ createServer, network, snapshot }) {
  const server = createServer({ solo: false, restore: snapshot });
  for (let i = 0; i < 4; i++) {
    const code = network.randomRoomCode();
    try {
      const hosting = await network.hostRoom(code, (link) => server.attach(link));
      return { server, hosting, addr: code };
    } catch (e) {
      if (i === 3 || e.message !== 'net.unavailableId') {
        server.close();
        throw e;
      }
    }
  }
  server.close();
  throw new Error('net.unavailableId');
}
