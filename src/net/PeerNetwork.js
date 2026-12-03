import { BaseLink } from './Link.js';
import { splitMessage, Reassembler } from './chunks.js';

// PeerJS(WebRTC) 구현. 서버 없이 PC끼리 직접 연결한다.
// 방 코드 → PeerJS 아이디 "adfps1-<코드>". 방장 PC가 그 아이디로 기다린다.
// PeerJS 는 vendor/peerjs.min.js 가 window.Peer 로 올려 둔다.

const ID_PREFIX = 'adfps1-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function randomRoomCode() {
  let s = '';
  for (let i = 0; i < 5; i++) s += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return s;
}

// 테스트용: ?peerHost=localhost&peerPort=9000&peerPath=/ 로 로컬 PeerJS 서버를 쓸 수 있다.
function peerOptions() {
  const q = new URLSearchParams(location.search);
  const opt = { debug: 1 };
  if (q.get('peerHost')) {
    opt.host = q.get('peerHost');
    opt.port = Number(q.get('peerPort') || 9000);
    opt.path = q.get('peerPath') || '/';
    opt.secure = q.get('peerSecure') === '1';
  }
  return opt;
}

class PeerLink extends BaseLink {
  constructor(conn) {
    super();
    this.conn = conn;
    // 16KB 넘는 메시지는 조각으로 오고 가고, 여기서 합친다 (net/chunks.js — 큰 그림을 보내면 끊기던 것)
    this.joiner = new Reassembler();
    conn.on('data', (d) => {
      const msg = this.joiner.push(d);
      if (msg !== null) this._emitMessage(msg);
    });
    conn.on('close', () => this._emitClose());
    conn.on('error', () => this._emitClose());
  }

  send(msg) {
    if (this.closed || !this.conn.open) return;
    for (const part of splitMessage(msg)) this.conn.send(part);
  }

  close() {
    try {
      this.conn.close();
    } catch {}
    this._emitClose();
  }
}

function PeerCtor() {
  if (!window.Peer) throw new Error('net.noPeerjs');
  return window.Peer;
}

const ERR_KO = {
  'unavailable-id': 'net.unavailableId',
  'peer-unavailable': 'net.peerUnavailable',
  network: 'net.network',
  'server-error': 'net.serverError',
  'browser-incompatible': 'net.browser',
};
const errText = (e) => ERR_KO[e?.type] || e?.message || String(e);

/** 방장: 방 코드로 기다린다. onLink(link) 가 새 손님마다 불린다. */
export function hostRoom(code, onLink) {
  return new Promise((resolve, reject) => {
    const Peer = PeerCtor();
    const peer = new Peer(ID_PREFIX + code, peerOptions());
    let opened = false;
    let closed = false; // PeerJS destroy() 는 'disconnected' 를 destroyed 표시 전에 알린다 → 아래 재연결이 닫는 방을 되살려
    //  방 코드가 계속 잡혀 있었다 (2026-12-03 방장 넘기기에서 새 방장이 같은 코드를 못 받음)
    const close = () => {
      closed = true;
      peer.destroy();
    };
    peer.on('open', () => {
      opened = true;
      resolve({ code, close });
    });
    peer.on('connection', (conn) => {
      conn.on('open', () => onLink(new PeerLink(conn)));
    });
    peer.on('error', (e) => {
      if (!opened) {
        close();
        reject(new Error(errText(e)));
      } else console.warn('[peer]', e);
    });
    peer.on('disconnected', () => {
      // 시그널링 서버와 끊겨도 이미 연결된 손님은 유지된다. 새 손님을 받으려면 재연결.
      if (!closed && !peer.destroyed) peer.reconnect();
    });
  });
}

// ── 손님끼리 핑 재기 (계산 PC 자동 선택, 2026-11-30) ──
// 손님 Peer 는 핑 연결을 받아 바로 답한다. link.addr = 내 Peer id (방장 서버가 다른 손님에게 알려 줌).
const PROBE = 'adfps-probe';
const livePeers = new Set(); // 지금 열려 있는 손님 Peer (핑을 잴 때 이걸로 연결)
function answerProbes(peer) {
  peer.on('connection', (conn) => {
    conn.on('data', (d) => {
      if (d?.t === PROBE) conn.send({ t: PROBE, at: d.at, ack: true });
    });
  });
}

/** 다른 손님 Peer 까지 왕복 시간(ms). 3번 재서 가운데 값, 못 재면 null */
export function measure(addr, { tries = 3, timeoutMs = 2000 } = {}) {
  const peer = [...livePeers].find((p) => !p.destroyed && p.open);
  if (!peer || !addr) return Promise.resolve(null);
  return new Promise((resolve) => {
    const times = [];
    let conn = null;
    const finish = () => {
      clearTimeout(timer);
      try {
        conn?.close();
      } catch {}
      times.sort((a, b) => a - b);
      resolve(times.length ? Math.round(times[Math.floor(times.length / 2)]) : null);
    };
    const timer = setTimeout(finish, timeoutMs);
    conn = peer.connect(addr, { reliable: true, serialization: 'json' });
    const ping = () => conn.send({ t: PROBE, at: performance.now() });
    conn.on('open', ping);
    conn.on('data', (d) => {
      if (d?.t !== PROBE || !d.ack) return;
      times.push(performance.now() - d.at);
      if (times.length >= tries) finish();
      else ping();
    });
    conn.on('error', finish);
  });
}

/** 손님: 방 코드로 접속해서 Link 하나를 받는다. */
export function joinRoom(code) {
  return new Promise((resolve, reject) => {
    const Peer = PeerCtor();
    const peer = new Peer(undefined, peerOptions());
    answerProbes(peer);
    let done = false;
    const fail = (e) => {
      if (done) return;
      done = true;
      peer.destroy();
      reject(new Error(errText(e)));
    };
    const timer = setTimeout(() => fail({ message: 'net.timeout' }), 15000);
    peer.on('open', () => {
      const conn = peer.connect(ID_PREFIX + code.toUpperCase(), { reliable: true, serialization: 'json' });
      conn.on('open', () => {
        done = true;
        clearTimeout(timer);
        const link = new PeerLink(conn);
        link.addr = peer.id;
        livePeers.add(peer);
        link.onClose(() => {
          livePeers.delete(peer);
          peer.destroy();
        });
        resolve(link);
      });
      conn.on('error', fail);
    });
    peer.on('error', fail);
  });
}
