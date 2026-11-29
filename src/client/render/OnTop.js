import { WALL_H } from '../../shared/map/GameMap.js';

// 빛무리·몬스터 체력바·속성 아이콘처럼 "물체에 박혀 반쯤 잘리면 안 되는" 것 (2026-11-29 사용자).
//  · 깊이 검사 없이 맨 위에 그린다 → 문살·몬스터 종이·벽 모서리에 박혀 잘리지 않는다
//  · 대신 카메라에서 그 자리까지 벽이 막고 있으면 통째로 숨긴다 → 벽 너머로는 보이지 않는다 (사용자 결정)

export function drawOnTop(obj, order = 30) {
  obj.traverse((o) => {
    if (!o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.depthTest = false;
    o.renderOrder = order;
  });
  return obj;
}

// 카메라에서 (x, z) 가 벽에 가리지 않는가. 벽보다 높이 뜬 카메라(술래 탑뷰)는 다 보인다
export function seenFrom(map, camera, x, z) {
  const c = camera.position;
  if (c.y > WALL_H) return true;
  return map.lineOfSight(c.x, c.z, x, z);
}
