import { PartDetector } from './parts.js';

// 형태 감지기들. 각자 한 가지만 본다 (SRP).
// 인터페이스: detect(features, traitsSoFar) => 부분 traits. 등록 순서대로 실행된다.
// 2026-12-03: 그림 테두리 모양 대신 부위 판정(PartDetector) 결과로 능력을 정한다 (예전엔 든 팔·귀가 날개, 날개 끝 깃털이 가시, 다리가 촉수로 잡혔다).

// 날개 → 비행
export class WingDetector {
  constructor(cfg) {
    this.cfg = cfg;
  }

  detect(f, t) {
    return { fly: t.parts.wing >= this.cfg.minWings };
  }
}

// 짧고 뾰족한 가시·뿔이 많으면 → 돌진 (날개·팔 끝의 들쭉날쭉함은 그 부위의 일부라 안 셈)
export class SpikeDetector {
  constructor(cfg) {
    this.cfg = cfg;
  }

  detect(f, t) {
    return { spikes: t.parts.spike, dash: t.parts.spike >= this.cfg.spikeCount };
  }
}

// 몸통 두께에 비해 아주 긴 팔·촉수 → 원거리 (땅까지 내려오는 건 다리라서 아님)
export class LimbDetector {
  constructor(cfg) {
    this.cfg = cfg;
  }

  detect(f, t) {
    const long = t.armRatio >= this.cfg.armRanged;
    return { limbs: long ? t.parts.arm : 0, limbRatio: t.armRatio };
  }
}

export function defaultDetectors(judgeCfg) {
  return [new PartDetector(judgeCfg), new WingDetector(judgeCfg), new SpikeDetector(judgeCfg), new LimbDetector(judgeCfg)];
}
