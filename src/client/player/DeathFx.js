// 내가 쓰러질 때 1인칭 연출 (2026-12-01 사용자): 화면이 흑백 낙서체(공책 줄·크레용 테두리)로 바뀌며
// 카메라가 옆으로 기울어 바닥으로 쓰러진다 → 잠깐 뒤 원래 색으로 돌아오며 팀원 관전으로 넘어간다.
// 살아날 때는 연출 없이 바로 (stop). 화면 연출만 맡는다 — 게임 상태·소리는 모른다 (SRP).
// 숫자는 연출 모양이라 여기 둔다 (밸런스 값 아님).

const FALL_SEC = 0.9;   // 쓰러지는 시간 (이 동안은 관전 대신 내 자리 카메라)
const HOLD_SEC = 0.35;  // 쓰러진 채 잠깐 멈춤
const FADE_SEC = 0.6;   // 낙서체가 걷히는 시간 (그동안 관전 화면)
const DROP = 1.05;      // 눈높이에서 이만큼 내려감 (m)
const ROLL = 1.25;      // 옆으로 기우는 각 (라디안, 약 70°)
const PITCH = -0.25;    // 살짝 아래를 보며 넘어짐

export class DeathFx {
  /** @param root 화면 겉 요소(캔버스와 HUD 를 담은) · canvas 3D 캔버스 */
  constructor({ root, canvas }) {
    this.canvas = canvas;
    this.overlay = document.createElement('div');
    this.overlay.className = 'death-doodle';
    this.overlay.hidden = true;
    root.append(this.overlay);
    this.t = -1; // 연출 시작 뒤 지난 시간 (-1 = 꺼짐)
  }

  start(camera) {
    this.t = 0;
    this.from = { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: camera.rotation.y, pitch: camera.rotation.x };
    this.canvas.classList.add('doodle-dead');
    this.overlay.hidden = false;
    this.overlay.style.opacity = '1';
  }

  stop() {
    if (this.t < 0) return;
    this.t = -1;
    this.canvas.classList.remove('doodle-dead');
    this.overlay.hidden = true;
  }

  /** 카메라를 쓰러뜨리는 중이면 true (그동안은 관전 카메라를 쓰지 않는다) */
  get falling() {
    return this.t >= 0 && this.t < FALL_SEC + HOLD_SEC;
  }

  update(dt, camera) {
    if (this.t < 0) return;
    this.t += dt;
    if (this.falling) {
      const k = Math.min(1, this.t / FALL_SEC);
      const e = k * k * (3 - 2 * k); // 부드럽게 시작·멈춤
      const bounce = k >= 1 ? 0 : Math.sin(k * Math.PI) * 0.04; // 넘어지며 살짝 들썩
      const f = this.from;
      camera.position.set(f.x, f.y - DROP * e + bounce, f.z);
      camera.rotation.set(f.pitch + (PITCH - f.pitch) * e, f.yaw, ROLL * e, 'YXZ');
      return;
    }
    // 관전으로 넘어간 뒤 낙서체를 걷는다
    const fade = (this.t - FALL_SEC - HOLD_SEC) / FADE_SEC;
    this.canvas.classList.remove('doodle-dead');
    if (fade >= 1) {
      this.overlay.hidden = true;
      this.t = -1;
      return;
    }
    this.overlay.style.opacity = String(1 - fade);
  }
}
