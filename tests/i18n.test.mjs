// 번역 사전: 모든 언어가 en 과 같은 키를 갖고, {값} 자리도 같다 (2026-12-03 중·일·스 추가)
import test from 'node:test';
import assert from 'node:assert/strict';
import { STRINGS, LANGS } from '../src/shared/i18n/strings.js';

const params = (s) => [...new Set(s.match(/\{\w+\}/g) || [])].sort().join(',');

test('모든 언어가 en 과 같은 키·같은 {값}', () => {
  const en = STRINGS.en;
  for (const { code } of LANGS) {
    const d = STRINGS[code];
    assert.ok(d, `${code} 사전 없음`);
    const missing = Object.keys(en).filter((k) => !(k in d));
    const extra = Object.keys(d).filter((k) => !(k in en));
    assert.deepEqual(missing, [], `${code} 빠진 키`);
    assert.deepEqual(extra, [], `${code} 남는 키`);
    const bad = Object.keys(en).filter((k) => params(en[k]) !== params(d[k]));
    assert.deepEqual(bad, [], `${code} {값} 다름`);
  }
});
