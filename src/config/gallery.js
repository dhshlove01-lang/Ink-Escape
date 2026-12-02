// 그림 좋아요(갤러리) 저장소 설정 (2026-11-30).
// provider: 'firestore' = Firebase(무료 Spark 요금제) / 'none' = 끔(오프라인·시험).
// Steam 으로 옮길 때는 provider 만 새 구현(예: 'steam')으로 바꾸고 src/net/gallery/index.js 에 한 줄 (HANDOFF "Steam 이전 체크리스트").
//
// firebase 값은 비밀번호가 아니라 공개 식별자다 (웹 앱이면 누구나 볼 수 있음). 보안은 저장소 루트 firestore.rules 가 맡는다.
// 프로젝트: https://console.firebase.google.com/project/ink-escape (사용자 계정, 2026-11-30 생성)

export const GALLERY = {
  provider: 'firestore',
  firebase: {
    apiKey: 'AIzaSyCfLipJXz0Hib_BR29OFfJ4c10vvWkHOMs',
    authDomain: 'ink-escape.firebaseapp.com',
    projectId: 'ink-escape',
    appId: '1:725676266082:web:25b5323d959046769a373b',
  },
  maxShow: 12,        // 결과 화면에 보여 주는 이번 판 술래 그림 수 (읽기 = 이 수만큼)
  maxChars: 100000,   // 그림 한 장 저장 크기 한도(글자) — firestore.rules 의 값과 같아야 한다
  // 결과 화면이 열려 있는 동안 좋아요 수를 이 간격(초)마다 다시 읽는다 (2026-12-02 사용자: 남이 누른 좋아요가 안 보임).
  //  읽기 비용 = 그림 수 × (결과 화면 시간 / 간격) — 4초·그림 6장·1분이면 사람당 약 90번 (무료 하루 5만 번)
  pollSec: 4,
};
