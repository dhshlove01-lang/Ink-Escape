// 배경음악 표 (2026-11-30 사용자: 타이틀 화면 BGM "Notes from the Margin" — 음악 AI 로 만들어 보내 줌).
// 새 곡 = assets/music/<파일> + 여기 한 줄. 곡이 없으면 그 화면은 조용하다.
//   gain  곡 크기 0~1 (효과음보다 작게 깔리게)
//   xfade 반복할 때 끝과 처음을 겹치는 시간(초) — 곡 끝이 조용히 잦아드는 곡은 겹쳐야 이음새가 안 들린다

export const MUSIC_DEFS = {
  menu: { url: 'assets/music/title.mp3', gain: 0.12, xfade: 4 }, // 타이틀·로비 (177초, 마지막 ~5초가 잦아드는 끝)
  // 맵별 경기 곡 (2026-11-30 사용자가 보내 줌: 궁전·미로·미술실 브금). 셋 다 전체 크기가 타이틀 곡과 같고(-14dB),
  // 끝 3~4초가 잦아드는 곡이라 3초 겹쳐 반복
  palace: { url: 'assets/music/palace.mp3', gain: 0.12, xfade: 3 }, // 162초
  maze: { url: 'assets/music/maze.mp3', gain: 0.12, xfade: 3 }, // 159초
  artroom: { url: 'assets/music/artroom.mp3', gain: 0.12, xfade: 3 }, // 143초
  // 결과 화면 (2026-12-01 사용자): 이긴 쪽은 승리 곡, 진 쪽은 패배 곡. 원본 "Resting_The_Blade.mp3" (63초, -14dB, 끝 2초 잦아듦)
  victory: { url: 'assets/music/victory.mp3', gain: 0.12, xfade: 3 },
  // 패배 곡: 원본 "The_Villain_s_Tiptoe.mp3" (47초, -14dB, 놀리듯 살금살금 — 사용자 "약간 놀리는 느낌", 앞 0.9초·끝 2.4초 무음은 Music 이 자름)
  defeat: { url: 'assets/music/defeat.mp3', gain: 0.12, xfade: 2 },
};

// 결과 화면 곡 (이겼나 → 위 표 이름). 표에 없으면 조용하다
export const RESULT_MUSIC = { win: 'victory', lose: 'defeat' };

// 맵별 경기 곡 (맵 id → 위 표 이름). 새 맵 = 곡 파일 + 위 표 한 줄 + 여기 한 줄. 없으면 그 맵은 조용하다
export const MAP_MUSIC = { palace: 'palace', maze: 'maze', artroom: 'artroom' };

export const MUSIC_FADE = 1.2; // 화면이 바뀔 때 줄였다 키우는 시간(초)
