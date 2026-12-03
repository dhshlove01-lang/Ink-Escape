// 벽 텍스처를 "칸마다 한 장" 대신 실제 위치(월드 좌표) 기준으로 입힌다 (2026-11-30, 미로 벽돌 크게).
// 벽은 칸마다 같은 상자(InstancedMesh)라 UV 로는 한 칸(2m)보다 큰 무늬를 이어 붙일 수 없다 →
// 셰이더에서 세로 면의 (가로 위치, 높이) / tile, 가로 면은 (x, z) / tile 을 텍스처 좌표로 쓴다(면 방향은 월드 기준). 칸 경계에서도 무늬가 이어진다.
// tile = 텍스처 한 장의 실제 크기(m). 테마 값: themes.js wallWorldTile.

export function applyWorldUv(material, tile) {
  if (!material || !(tile > 0) || material.userData.worldUv) return material;
  material.userData.worldUv = tile;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.worldUvTile = { value: tile };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float worldUvTile;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        {
          vec4 wuvPos = vec4(position, 1.0);
          vec3 wuvN = normal;
          #ifdef USE_INSTANCING
            wuvPos = instanceMatrix * wuvPos;
            wuvN = mat3(instanceMatrix) * wuvN;
          #endif
          wuvPos = modelMatrix * wuvPos;
          wuvN = abs(mat3(modelMatrix) * wuvN);
          // 세로 면: (가로 위치, 높이) · 가로 면(문 위 벽 밑면 등): (x, z) — 예전엔 가로 면도 (x, 높이)라 높이가 일정해 줄무늬로 늘어났다 (12-03 사용자)
          vec2 wuv = (wuvN.y > 0.5 ? wuvPos.xz : wuvN.x > wuvN.z ? vec2(wuvPos.z, wuvPos.y) : vec2(wuvPos.x, wuvPos.y)) / worldUvTile;
          #ifdef USE_MAP
            vMapUv = wuv;
          #endif
          #ifdef USE_NORMALMAP
            vNormalMapUv = wuv;
          #endif
        }`,
      );
  };
  material.customProgramCacheKey = () => 'worldUv' + tile;
  material.needsUpdate = true;
  return material;
}
