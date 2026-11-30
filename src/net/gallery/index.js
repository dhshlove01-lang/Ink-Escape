// 그림 갤러리(좋아요) 저장소 — 통신의 Link 처럼 인터페이스 뒤에 둔다 (Firebase → 나중에 Steam 으로 바꿔 끼우기).
//
// DrawingGallery 인터페이스 (새 구현은 이 모양만 맞추면 된다):
//   available            boolean — 쓸 수 있나 (false 면 결과 화면에 좋아요 칸을 안 그린다)
//   counts(ids)          Promise<Map<id, number>> — 그림별 좋아요 수 (없는 그림 = 0)
//   like(id, strokes, { known })  Promise<{ likes: number | null, already: boolean }>
//                        좋아요 1 올리기. 처음 받는 그림이면 그림도 같이 저장. 이미 누른 사람이면 already = true.
//                        known = 지금 아는 좋아요 수 (0 이면 새 그림으로 보고 저장부터 시도)
//   likedHere(id)        boolean — 이 PC 에서 이미 누른 그림인가 (버튼 표시용)
//   warmup()             (선택) 로그인 등 미리 준비 — 결과 화면이 뜰 때 불러 첫 좋아요를 빠르게
// 실패하면 GalleryError 를 던진다 (code: 'tooBig' | 'network' | 'denied' | 'unknown').

import { FirestoreGallery } from './FirestoreGallery.js';

export { GalleryError } from './GalleryError.js';

// 아무것도 안 하는 구현 (오프라인·시험·설정 없음)
export class NullGallery {
  get available() {
    return false;
  }
  async counts(ids) {
    return new Map(ids.map((id) => [id, 0]));
  }
  warmup() {}
  async like() {
    return { likes: null, already: false };
  }
  likedHere() {
    return false;
  }
}

const PROVIDERS = {
  none: () => new NullGallery(),
  firestore: (cfg) => new FirestoreGallery({ config: cfg }),
  // steam: (cfg) => new SteamGallery(cfg),  ← Steam 이전 때 한 줄 (HANDOFF "Steam 이전 체크리스트")
};

export function createGallery(cfg) {
  try {
    return (PROVIDERS[cfg?.provider] || PROVIDERS.none)(cfg);
  } catch {
    return new NullGallery();
  }
}
