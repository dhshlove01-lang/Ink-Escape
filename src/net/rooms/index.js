// 방 목록 저장소 — 통신의 Link·좋아요 갤러리처럼 인터페이스 뒤에 둔다 (지금 Firebase → Steam 때 Steam 로비 목록으로 바꿔 끼우기).
//
// RoomDirectory 인터페이스 (새 구현은 이 모양만 맞추면 된다):
//   available                 boolean — 쓸 수 있나 (false 면 참가하기는 코드 입력만)
//   publish(room)             Promise<id> — 내 방 올리기·고치기. room = { code, name, priv, host, map, count, max, playing }
//   remove({ keepalive })     Promise — 내 방 빼기 (keepalive: 창이 닫히는 중)
//   release()                 내 방을 목록에 둔 채 손 떼기 (방장이 바뀌어 새 방장이 이어 올림 — 2026-12-03)
//   forget(id)                Promise — 안 열리는 방 지우기 (방장 PC 가 꺼진 방)
//   list()                    Promise<[{ id, name, code|null, priv, host, map, count, max, playing, at, u }]> — 대기 중 최신순 → 게임 중
// 실패하면 GalleryError(code) 를 던진다.

import { FirestoreRooms } from './FirestoreRooms.js';

export class NullRooms {
  get available() {
    return false;
  }
  async publish() {
    return null;
  }
  async remove() {}
  release() {}
  async forget() {}
  async list() {
    return [];
  }
}

const PROVIDERS = {
  none: () => new NullRooms(),
  firestore: (cfg) => new FirestoreRooms({ config: cfg }),
  // steam: (cfg) => new SteamRooms(cfg),  ← Steam 이전 때 한 줄 (HANDOFF "Steam 이전 체크리스트")
};

export function createRooms(cfg) {
  try {
    return (PROVIDERS[cfg?.provider] || PROVIDERS.none)(cfg);
  } catch {
    return new NullRooms();
  }
}
