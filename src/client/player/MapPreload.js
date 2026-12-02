import { createMap } from '../../shared/map/maps.js';
import { buildScene } from './SceneBuilder.js';
import { getModelLibrary } from '../render/AnimalModels.js';

// 로비에서 고른 맵의 3D 소품을 미리 받아 둔다 (2026-12-02 사용자: 술래가 그리는 준비 시간에 소품이 늦게 뜸).
// 소품 GLB 는 lazy(필요할 때 받기)라 예전엔 경기가 시작된 뒤에야 받기 시작했다 → 그 사이 빈자리·임시 모양이 보였다.
// 방법: 그 맵 장면을 화면 밖에서 한 번 만들어 본다(그리지 않음) → 장면이 부르는 모델·텍스처가 그대로 받아져 캐시에 남는다.
// 무엇이 필요한지 따로 목록을 두지 않으므로 새 소품을 넣어도 여기는 고칠 게 없다.

const done = new Set();

export function preloadMap(mapId) {
  if (!mapId || done.has(mapId)) return;
  if (!getModelLibrary()) return void setTimeout(() => preloadMap(mapId), 1000); // 모델 표가 아직 없음
  done.add(mapId);
  const run = () => {
    try {
      buildScene(createMap(mapId)); // 만든 장면은 버린다 (GPU 에 올리지 않음)
    } catch (e) {
      console.warn('[preload] 맵 미리 받기 실패', mapId, e);
    }
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1500 });
  else setTimeout(run, 300);
}
