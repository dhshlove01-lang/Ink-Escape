import { CountdownTick } from './render/CountdownTick.js';
import { GateSounds } from './render/GateSounds.js';
import { applyRules, loadLocalRules } from '../config/balanceStore.js';
import { MSG } from '../shared/protocol.js';
import { MemoryLink } from '../net/Link.js';
import { Connection } from './Connection.js';
import { measureAll, openMigratedRoom } from './HostSwitch.js';
import { GameSession } from './state/GameSession.js';
import { TitleView, LobbyView, ResultView } from './ui/screens.js';
import { MAP_MUSIC, RESULT_MUSIC } from '../config/music.js';
import { PlayerView } from './player/PlayerView.js';
import { TaggerView } from './tagger/TaggerView.js';
import { AugmentPicker } from './ui/AugmentPicker.js';
import { LikeStrip } from './ui/LikeStrip.js';
import { toast, el } from './ui/dom.js';
import { t, tr } from './i18n.js';
import { gfx } from './render/GraphicsSettings.js';

// 화면 흐름: 시작 → 로비 → 경기 → 결과 → 로비.
// 필요한 것은 모두 생성자로 주입받는다 (main.js 가 조립).

export class App {
  constructor({ root, balance, palette, attributes, judge, createMap, createServer, network, sfx, music = null, updates = null, gallery = null, rooms = null }) {
    Object.assign(this, { root, balance, palette, attributes, judge, createMap, createServer, network, sfx, music });
    this.gallery = gallery; // 그림 좋아요 저장소 (src/net/gallery — DrawingGallery 인터페이스)
    this.rooms = rooms; // 방 목록 저장소 (src/net/rooms — RoomDirectory 인터페이스, 2026-12-02)
    this.roomInfo = null; // 내가 연 방의 목록 정보 { code, name, priv } (방장일 때만)
    // 창을 닫으면 내 방을 목록에서 뺀다 (방장이 나가면 방이 없어지므로)
    // 창·탭을 닫으면 방 목록에서 내 방을 지운다. pagehide 때 보내면 서비스 워커(sw.js)가 붙은 페이지에선 지우기 요청
    //  (DELETE + 로그인 헤더 → CORS 사전 요청)이 3번에 2번꼴로 사라져 방이 목록에 남았다 (2026-12-03 사용자 "방 나가면 바로 사라지게").
    //  beforeunload 는 페이지가 아직 살아 있을 때라 끝까지 간다. pagehide 는 예비 (remove 는 한 번만 보낸다)
    //  방장 넘기기(12-03): 서버가 다른 PC 에 있고 남은 사람이 있으면 지우지 않는다 — 다음 방장이 이어 올린다
    const bye = () => {
      if (this.server || (this.lastLobby?.members.length || 0) <= 1) this.rooms?.remove({ keepalive: true });
    };
    window.addEventListener('beforeunload', bye);
    window.addEventListener('pagehide', bye);
    // 새 배포가 나오면: 시작 화면이면 바로 새로고침, 방·경기 중이면 알리고 시작 화면으로 돌아갈 때 새로고침
    this.updatePending = false;
    this.updates = updates;
    updates?.on('update', () => this.onUpdate());
    this.screen = null;
    this.server = null;
    this.hosting = null;
    this.conn = null;
    this.views = null;
    this._raf = 0;
    this._last = 0;
    this.quitting = false;
    this._tab = (e) => this.onTab(e);
    window.addEventListener('keydown', this._tab);
  }

  start() {
    this.showTitle();
    this.loop();
  }

  // 화면 갱신 빈도는 그래픽 설정이 정한다 (최대 60번, 창이 다른 창 뒤면 15번 — 팬이 도는 것 방지)
  loop() {
    const frame = (t) => {
      this._raf = requestAnimationFrame(frame);
      const iv = gfx.frameInterval();
      if (this._last && t - this._last < iv) return;
      if (this.views && this._prevT) gfx.frame(t - this._prevT, t); // 경기 중 프레임 시간 → 자동 해상도·성능 표시
      const dt = Math.min(0.05, (t - (this._prevT || t)) / 1000);
      this._prevT = t;
      // 다음 기준 시각은 간격만큼 "누적" — 그냥 t 로 두면 144Hz 화면에서 60 제한이 3칸마다(48fps)로 떨어져
      // 자동 해상도가 '느리다'고 보고 해상도를 계속 낮췄다 (2026-11-29). 많이 밀렸으면(탭 전환 등) 새로 시작.
      this._last = this._last && t - this._last < iv * 2 ? this._last + iv : t;
      if (!this.views) return;
      const time = t / 1000;
      this.views.player?.update(dt);
      this.views.tagger?.update(dt, time);
    };
    this._raf = requestAnimationFrame(frame);
  }

  setScreen(s) {
    this.screen?.dispose();
    this.screen = s;
    // 타이틀·로비는 메뉴 곡, 결과 화면은 조용히 (경기 곡은 startMatch)
    if (s) this.music?.setTrack(s instanceof TitleView || s instanceof LobbyView ? 'menu' : null);
  }

  onUpdate() {
    this.updatePending = true;
    if (this.screen instanceof TitleView) this.reloadForUpdate();
    else toast(t('common.updateReady'), 'warn');
  }

  // 새 버전으로 새로고침. 방금 같은 이유로 새로고침했는데도 옛 화면이면(CDN 지연) 반복하지 않고 그대로 쓴다.
  reloadForUpdate() {
    this.reloading = !!this.updates?.reload();
    if (!this.reloading) this.updatePending = false;
    return this.reloading;
  }

  // 방에 들어가기 직전에 한 번 더 확인: 새 버전이 있으면 들어가지 않고 새로고침 (옛 코드로 방에 들어가는 일 방지)
  async ensureLatest() {
    await this.updates?.check();
    if (this.reloading) await new Promise(() => {}); // 새로고침 중 — 더 진행하지 않음
  }

  showTitle() {
    if (this.updatePending) {
      this.teardownNet();
      if (this.reloadForUpdate()) return;
    }
    this.teardownNet();
    // 로비 3D 화면(WebGL)까지 정리한 뒤 시작 화면으로
    this.lobby?.destroy();
    this.lobby = null;
    this.lastLobby = null;
    applyRules(loadLocalRules()); // 방을 나오면 다시 내 규칙 (남의 방 규칙을 지움)
    this.setScreen(
      new TitleView(this.root, {
        onCreate: (name, opts) => this.createRoom(name, opts),
        onJoin: (code, name) => this.joinRoom(code, name),
        onSolo: (name) => this.startSolo(name),
        rooms: this.rooms,
      }),
    );
  }

  // 방장: 서버를 내 PC 에 만들고, 내 클라이언트는 메모리 연결로 붙인다.
  // opts: { roomName, priv } — 방 목록에 보일 이름(비우면 '○○의 방'), 비공개방 (2026-12-02)
  async createRoom(name, { roomName = '', priv = false } = {}) {
    await this.ensureLatest();
    const server = this.createServer({ solo: false });
    let code, hosting;
    for (let i = 0; i < 4 && !hosting; i++) {
      code = this.network.randomRoomCode();
      try {
        hosting = await this.network.hostRoom(code, (link) => server.attach(link));
      } catch (e) {
        if (i === 3 || e.message !== 'net.unavailableId') {
          server.close();
          throw e;
        }
      }
    }
    this.server = server;
    this.hosting = hosting;
    const defaultName = t('room.defaultName', { name });
    this.roomInfo = { code, name: roomName.trim() || defaultName, defaultName, priv };
    this._roomKey = '';
    const [a, b] = MemoryLink.pair();
    this.localId = server.attach(a, { local: true });
    this.connect(b, name, code, false);
  }

  // 로비 위 방 이름·비공개를 바꿈. 공개↔비공개는 목록 문서 id 가 달라서(공개 = 방 코드, 비공개 = 무작위) 지우고 새로 올린다
  setRoom(patch) {
    if (!this.roomInfo) return;
    if (patch.priv !== undefined && patch.priv !== this.roomInfo.priv) {
      this.roomInfo.priv = patch.priv;
      this._roomKey = '';
      this.rooms?.remove().catch(() => {}).finally(() => this.syncRoom({}));
      return;
    }
    this.syncRoom(patch);
  }

  // 내 방을 방 목록에 올리거나 고친다 — 바뀐 게 있을 때만 (사용자 12-02: 주기적 갱신 없이). 한 번에 하나씩 보낸다
  syncRoom(patch) {
    if (!this.roomInfo || !this.rooms?.available) return;
    Object.assign(this.roomInfo, patch);
    const r = this.roomInfo;
    const key = JSON.stringify([r.name, r.priv, r.map, r.count, r.playing]);
    if (key === this._roomKey) return;
    this._roomKey = key;
    if (this._roomBusy) return void (this._roomAgain = true);
    this._roomBusy = true;
    Promise.resolve(this._roomAdopt)
      .then(() => this.rooms.publish({ code: r.code, name: r.name, priv: r.priv, host: this.myName, map: r.map, count: r.count, max: 5, playing: !!r.playing }))
      // 서버(로비)도 들고 있게 → 방장이 나가면 다음 방장이 이 정보로 이어 올린다 (2026-12-03)
      .then((listId) => this.conn?.send({ t: MSG.ROOM_INFO, name: r.name, priv: r.priv, code: r.code, listId }))
      .catch((e) => console.warn('[rooms] 방 목록에 못 올림', e))
      .finally(() => {
        this._roomBusy = false;
        if (this._roomAgain) {
          this._roomAgain = false;
          this._roomKey = '';
          this.syncRoom({});
        }
      });
  }

  // 방장이 나가 내가 방장이 됨 (2026-12-03 사용자): 예전 방장이 올린 목록을 지우고 내 이름으로 다시 올린다.
  //  내가 새 서버(PC)면 예전 방 코드를 되찾는 중일 수 있어서(reclaimCode) 그게 끝난 뒤 코드가 정해진다
  adoptRoom(room) {
    this.roomInfo = { code: room.code, name: room.name, defaultName: room.name, priv: room.priv };
    this._roomKey = '';
    this._roomAdopt = Promise.resolve(this._reclaim)
      .then(() => {
        if (this.roomInfo) this.roomInfo.code = this.roomCode;
        this.lobby?.setRoom(this.roomInfo, this.roomCode);
        return room.listId && this.rooms?.forget(room.listId);
      })
      .catch(() => {});
  }

  // 새 방장 PC: 예전 방장이 쓰던 방 코드를 되찾아 같은 코드로 계속 들어올 수 있게 (사용자 답 "같은 코드 유지 시도").
  //  예전 방장이 닫을 때까지 잠깐 걸린다 — balance.net.host.reclaimTries 번 reclaimMs 간격. 못 잡으면 새 주소가 방 코드
  reclaimCode(code, fallback) {
    const cfg = this.balance?.net?.host || {};
    const server = this.server;
    this._reclaim = (async () => {
      for (let i = 0; i < (cfg.reclaimTries ?? 10) && this.server === server; i++) {
        await new Promise((r) => setTimeout(r, cfg.reclaimMs ?? 1000));
        try {
          this.codeAlias = await this.network.hostRoom(code, (link) => server.attach(link));
          return;
        } catch (e) {
          console.info('[host] 예전 방 코드 되찾기 재시도', i + 1, e.message);
        }
      }
      if (this.server === server) {
        // 못 되찾음 → 새 주소가 방 코드. 목록·서버 로비(ROOM_INFO)는 다음 syncRoom 이, 손님 화면은 LOBBY 의 room.code 로 따라온다
        this.roomCode = fallback;
        if (this.roomInfo) this.roomInfo.code = fallback;
        this.lobby?.setRoom(this.roomInfo, fallback);
      }
    })();
    return this._reclaim;
  }

  async joinRoom(code, name) {
    if (!/^[A-Z0-9]{5}$/.test(code)) throw new Error('title.codeInvalid');
    await this.ensureLatest();
    const link = await this.network.joinRoom(code);
    this.connect(link, name, code, false);
  }

  async startSolo(name) {
    await this.ensureLatest();
    const server = this.createServer({ solo: true });
    this.server = server;
    const [a, b] = MemoryLink.pair();
    this.localId = server.attach(a);
    this.connect(b, name, '', true);
  }

  // resume: 계산 PC 를 옮겨 다시 접속할 때 예전 id (새 호스트가 같은 자리·역할·동물로 받는다)
  connect(link, name, code, solo, resume = null) {
    const conn = new Connection(link);
    this.disconnected = false;
    this.quitting = false;
    this.conn = conn;
    this.roomCode = code; // 화면에 보이는 방 코드는 처음 코드 그대로 (옮겨 가도 예전 호스트가 새 주소로 넘겨 준다)
    this.solo = solo;
    this.myName = name;
    conn.on(MSG.WELCOME, (m) => {
      this.me = m.id;
      if (this.lobby) {
        // 계산 PC 를 옮겨 다시 들어옴 → 새 연결로 로비 화면을 새로
        if (this.screen === this.lobby) this.screen = null;
        this.lobby.destroy();
      }
      this.lobby = new LobbyView(this.root, { conn, me: m.id, code, solo, palette: this.palette, onLeave: () => this.showTitle(), room: this.roomInfo, onRoom: (p) => this.setRoom(p) });
      this.setScreen(this.lobby);
    });
    // 계산 PC 자동 선택 (2026-11-30, server/HostMigration.js · client/HostSwitch.js)
    conn.on(MSG.PROBE, async (m) => conn.send({ t: MSG.PROBE_RESULT, rtt: await measureAll(this.network, m.targets) }));
    conn.on(MSG.MIGRATE, async (m) => {
      try {
        this.nextHost = await openMigratedRoom({ createServer: this.createServer, network: this.network, snapshot: m.snapshot });
        if (this.conn === conn) conn.send({ t: MSG.MIGRATE_READY, addr: this.nextHost.addr });
      } catch (e) {
        console.warn('[host] 새 방 열기 실패 — 예전 호스트가 그대로 시작', e);
      }
    });
    conn.on(MSG.MIGRATE_GO, (m) => this.switchHost(conn, m));
    conn.on(MSG.REDIRECT, (m) => this.rejoin(conn, m.addr, null));
    conn.on(MSG.LOBBY, (st) => {
      if (this.conn !== conn || this.moving === conn) return; // 옮기는 중엔 예전 방 소식을 무시
      applyRules(st.rules); // 이 방의 밸런스 = 방장 규칙 (내가 방장이면 내 규칙 그대로)
      this.lastLobby = st;
      if (st.ownerId === this.me && !this.roomInfo && st.room && !this.solo) this.adoptRoom(st.room); // 방장을 넘겨받음
      if (!this.server && st.room?.code && st.room.code !== this.roomCode) {
        // 새 방장이 예전 코드를 못 되찾아 방 코드가 바뀜 → 손님 화면의 코드도 (2026-12-03)
        this.roomCode = st.room.code;
        this.lobby?.setRoom(this.lobby.room, st.room.code);
      }
      if (st.ownerId === this.me) this.syncRoom({ map: st.settings?.mapId || 'palace', count: st.members.length, playing: false });
      if (this.screen === this.lobby) this.lobby.render(st);
    });
    conn.on(MSG.MATCH_START, (m) => this.startMatch(m));
    conn.on(MSG.GAME_OVER, (r) => {
      if (this.quitting) return; // 방을 나가는 중에 도착한 결과는 버린다 (시작 화면으로 가는 중)
      this.endMatch(r);
    });
    conn.on(MSG.ERROR, (e) => toast(tr(e.message), 'warn'));
    conn.on('close', () => {
      if (this.conn !== conn || this.moving === conn) return; // 새 방장에게 옮기는 중 예전 방이 닫힘 → rejoin 이 정한다
      toast(t('common.disconnected'), 'warn');
      // 결과 화면은 남겨 두고, '로비로' 를 누르면 시작 화면으로
      if (this.screen instanceof ResultView) this.disconnected = true;
      else this.showTitle();
    });
    conn.send({ t: MSG.HELLO, name, addr: link.addr || null, resume });
  }

  // 계산 PC 가 옮겨 감: 내가 새 호스트면 내 새 서버에 메모리 연결, 아니면 새 주소로 접속.
  // 예전 호스트(나)는 서버·방 코드를 그대로 열어 두고(relay) 새로 오는 사람을 새 주소로 넘긴다.
  async switchHost(oldConn, m) {
    if (this.conn !== oldConn) return;
    this.moving = oldConn;
    toast(t(m.handoff ? 'net.hostHandoff' : 'net.hostMoved', { name: m.name }), 'info');
    const next = this.nextHost;
    this.nextHost = null;
    if (next && m.host === this.me) {
      if (this.server) this.relay = { server: this.server, hosting: this.hosting };
      this.server = next.server;
      this.hosting = next.hosting;
      const [a, b] = MemoryLink.pair();
      this.localId = next.server.attach(a, { local: true });
      this.conn = null;
      oldConn.close();
      if (m.handoff && this.roomCode) this.reclaimCode(this.roomCode, next.addr); // 방장이 나가 넘겨받음
      return this.connect(b, this.myName, this.roomCode, false, this.me);
    }
    next?.server.close();
    next?.hosting.close();
    if (this.server) {
      this.relay = { server: this.server, hosting: this.hosting };
      this.server = null;
      this.hosting = null;
    }
    return this.rejoin(oldConn, m.addr, this.me, m.handoff ? this.roomCode : null);
  }

  // 새 주소로 다시 접속 (계산 PC 옮김 · 옮겨 간 방의 예전 코드로 들어온 경우)
  //  backup: 방장 넘기기면 예전 방 코드 — 새 주소로 못 붙으면 새 방장이 되찾은(reclaimCode) 그 코드로 몇 번 더 (2026-12-03)
  async rejoin(oldConn, addr, resume, backup = null) {
    if (this.conn !== oldConn) return;
    const cfg = this.balance?.net?.host || {};
    let link, err;
    for (let i = 0; !link && i <= (backup ? cfg.reclaimTries ?? 10 : 0) && this.conn === oldConn; i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, cfg.reclaimMs ?? 1000));
      try {
        link = await this.network.joinRoom(i === 0 ? addr : backup);
      } catch (e) {
        err = e;
      }
    }
    if (!link) {
      if (this.conn !== oldConn) return;
      toast(tr(err?.message || 'net.timeout'), 'warn');
      return this.showTitle();
    }
    if (this.conn !== oldConn) return link.close();
    this.conn = null;
    oldConn.close();
    this.connect(link, this.myName, this.roomCode, false, resume);
  }

  startMatch(m) {
    this.syncRoom({ playing: true }); // 방 목록: 게임 중(회색·맨 아래)
    applyRules(m.rules);
    this.setScreen(null);
    this.music?.setTrack(MAP_MUSIC[m.mapId]);
    this.sfx?.pickShot?.(); // 판마다 총소리 둘 중 하나 (2026-12-01 사용자)
    const map = this.createMap(m.mapId);
    const session = new GameSession({ start: m, map, conn: this.conn });
    this.session = session;
    const holder = el('div', { class: 'game' });
    this.root.append(holder);
    const common = { parent: holder, session, balance: this.balance, palette: this.palette, attributes: this.attributes, sfx: this.sfx };
    this.views = { holder };
    gfx.resetScale(); // 판마다 자동 해상도를 처음(1배)부터 — 지난 판·로딩 때 낮아진 값을 끌고 오지 않게
    if (session.isTagger) this.views.tagger = new TaggerView({ ...common, judge: this.judge });
    if (session.isPlayer) this.views.player = new PlayerView(common);
    new CountdownTick({ session, sfx: this.sfx }); // 마지막 몇 초 똑딱
    if (session.map.gates.length) new GateSounds({ session, sfx: this.sfx }); // 레버 문 쿵·딸깍
    if (session.role !== 'spectator') this.views.picker = new AugmentPicker({ parent: holder, session, balance: this.balance, sfx: this.sfx });
    if (session.role === 'both') {
      this.views.tagger.setActive(false);
      this.views.player.setActive(true);
    }
  }

  onTab(e) {
    if (e.code !== 'Tab' || !this.views?.player || !this.views?.tagger) return;
    e.preventDefault();
    const toTagger = this.views.player.active;
    this.views.player.setActive(!toTagger);
    this.views.tagger.setActive(toTagger);
    this.conn.send({ t: MSG.VIEW, tagger: toTagger });
  }

  disposeMatch() {
    if (!this.views) return;
    this.views.player?.dispose();
    this.views.tagger?.dispose();
    this.views.picker?.dispose();
    this.views.holder.remove();
    this.views = null;
    this.session?.dispose();
    this.session = null;
  }

  // 결과 화면 좋아요 칸: 사람 술래의 그림만 (AI 술래·혼자 테스트는 없음). 술래 본인은 받은 수만 본다.
  // 술래 본인(혼자 테스트 포함)은 그림마다 "+ 프리셋" 저장 버튼 (2026-12-02 사용자) — 좋아요 저장소가 없어도 뜬다
  likeStrip(session) {
    if (!session || session.roster?.ai || !session.drawings.length) return null;
    const mine = session.role === 'tagger' || session.solo;
    const gallery = this.gallery?.available && !session.solo ? this.gallery : null;
    if (!gallery && !mine) return null;
    return new LikeStrip({ gallery, drawings: session.drawings, palette: this.palette, canLike: !!gallery && session.role !== 'tagger', canSave: mine }).root;
  }

  endMatch(result) {
    // 이겼으면 짧은 승리 소리, 졌으면 패배 소리 (중간에 끊긴 판은 없음)
    let won = null;
    if (result?.winner) {
      const youTagger = result.tagger?.id === this.me;
      won = (result.winner === 'tagger') === youTagger;
      this.sfx?.play(won ? 'escape' : 'lose');
    }
    const likes = this.likeStrip(this.session);
    const mapId = this.session?.map?.id;
    this.disposeMatch();
    this.setScreen(
      new ResultView(this.root, {
        result,
        me: this.me,
        likes,
        mapId,
        disconnected: this.disconnected,
        onBack: () => {
          if (this.disconnected || !this.lobby) return this.showTitle();
          this.setScreen(this.lobby);
          this.root.append(this.lobby.root);
          if (this.lastLobby) this.lobby.render(this.lastLobby);
          this.lobby.resume();
        },
      }),
    );
    // 결과 화면 곡: 이긴 쪽은 승리 곡, 진 쪽은 패배 곡 (곡이 없으면 조용 — setScreen 이 먼저 끈 뒤)
    if (won !== null) this.music?.setTrack(RESULT_MUSIC[won ? 'win' : 'lose']);
    // 로비 화면 객체는 살려 둔다
    this.lobby?.root.remove();
  }

  teardownNet() {
    this.quitting = true;
    // 방에 나 말고 남은 사람이 있으면 방은 계속된다 (2026-12-03 사용자 "다음에 들어온 사람이 방장") → 목록은 새 방장이 이어 올림.
    //  나 혼자였으면 방이 없어진다 → 목록에서도 바로 지운다
    const others = !this.solo && (this.lastLobby?.members.length || 0) > 1;
    const listId = this.rooms?.mine?.id;
    if (this.roomInfo) others ? this.rooms?.release?.() : this.rooms?.remove().catch(() => {});
    this.roomInfo = null;
    this._roomAdopt = this._reclaim = null;
    this.disposeMatch();
    const conn = this.conn;
    const server = this.server;
    const hosting = this.hosting;
    const alias = this.codeAlias;
    this.conn = null;
    this.server = null;
    this.hosting = null;
    this.codeAlias = null;
    // 계산 PC 를 넘겨준 예전 서버(새 주소 안내만 하던 것)·열다 만 새 방도 닫는다
    for (const r of [this.relay, this.nextHost]) {
      r?.server.close();
      r?.hosting?.close();
    }
    this.relay = null;
    this.nextHost = null;
    if (server) {
      // 내 PC 가 서버: 남은 사람이 있으면 다음에 들어온 사람에게 방을 넘긴 뒤 닫는다. 못 넘기면 결과를 먼저 보내고 닫는다
      const localId = this.localId;
      (others ? server.handOff() : Promise.resolve(false))
        .then((ok) => {
          if (ok) return new Promise((r) => setTimeout(r, 1500)); // 모두 새 방장에게 옮겨 갈 시간
          if (others && listId) this.rooms?.forget(listId).catch(() => {}); // 못 넘김 → 방이 없어짐
          return server.shutdown(localId);
        })
        .then(() => {
          server.close();
          conn?.close();
          hosting?.close();
          alias?.close();
        });
    } else conn?.close();
  }
}
