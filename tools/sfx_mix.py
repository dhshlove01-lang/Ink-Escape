#!/usr/bin/env python3
"""임시 효과음 만들기 (2026-12-03): 이미 있는 assets/sfx 소리를 자르고·높낮이 바꾸고·겹쳐서 새 소리를 만든다.
진짜 소리 파일을 받으면 같은 이름으로 덮어쓰면 끝 (config/sfx.js 는 그대로). 다시 만들기:  python3 tools/sfx_mix.py
필요: numpy. 결과는 모노 44100Hz 16비트, 최대 -1dB, 앞뒤 짧은 페이드.
"""
import os
import wave

import numpy as np

SR = 44100
DIR = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sfx')
rng = np.random.default_rng(7)  # 같은 결과가 나오게


def load(name):
    with wave.open(os.path.join(DIR, name + '.wav')) as w:
        assert w.getframerate() == SR and w.getsampwidth() == 2
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        if w.getnchannels() > 1:
            x = x.reshape(-1, w.getnchannels()).mean(axis=1)
    return x


def save(name, x, peak_db=-1.0):
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak_db / 20)
    with wave.open(os.path.join(DIR, name + '.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    print(f'{name}.wav  {len(x) / SR:.2f}s')


def cut(x, start=0.0, dur=None):
    a = int(start * SR)
    return x[a:] if dur is None else x[a:a + int(dur * SR)]


def pitch(x, rate):
    """재생 속도로 높낮이 바꾸기 (rate>1 = 높고 짧게)"""
    idx = np.arange(0, len(x) - 1, rate)
    return np.interp(idx, np.arange(len(x)), x)


def lowpass(x, hz):
    a = np.exp(-2 * np.pi * hz / SR)
    y = np.empty_like(x)
    s = 0.0
    for i, v in enumerate(x):
        s = (1 - a) * v + a * s
        y[i] = s
    return y


def highpass(x, hz):
    return x - lowpass(x, hz)


def fade(x, fin=0.004, fout=0.05):
    x = x.copy()
    n1, n2 = int(fin * SR), min(len(x), int(fout * SR))
    if n1:
        x[:n1] *= np.linspace(0, 1, n1)
    if n2:
        x[-n2:] *= np.linspace(1, 0, n2) ** 2
    return x


def env(x, curve):
    """curve: [(초, 크기), …] 사이를 직선으로"""
    t = np.arange(len(x)) / SR
    ts, vs = zip(*curve)
    return x * np.interp(t, ts, vs)


def mix(dur, *layers):
    """layers: (소리, 시작 초, 크기)"""
    out = np.zeros(int(dur * SR))
    for x, at, g in layers:
        a = int(at * SR)
        n = min(len(x), len(out) - a)
        if n > 0:
            out[a:a + n] += x[:n] * g
    return out


def norm(x):
    return x / (np.max(np.abs(x)) + 1e-9)


def build():
    step = [norm(load(f'step_{i}')) for i in range(1, 8)]
    click, draw, pickup = norm(load('click')), norm(load('draw')), norm(load('pickup'))
    spawn, poof, poison = norm(load('spawn')), norm(load('poof')), norm(load('poison'))
    revive, heart, boss = norm(load('revive')), norm(load('heart')), norm(load('boss'))
    reload1, boom = norm(load('reload_1')), norm(load('boom'))
    pending, death = norm(load('pending')), norm(load('death'))

    # 점프: 발 디딤(발소리 높게·짧게) + 옷 스침(연필 소리 고역 조금)
    j = mix(0.2, (pitch(step[2], 1.25), 0, 1.0), (highpass(cut(draw, 0.2, 0.15), 2500), 0.01, 0.35))
    save('jump', fade(env(j, [(0, 1), (0.12, 0.6), (0.2, 0)])))

    # 착지: 발소리 둘을 낮게 겹친 '쿵'
    land = mix(0.22, (lowpass(pitch(step[4], 0.75), 900), 0, 1.0), (pitch(step[0], 0.85), 0.006, 0.6))
    save('land', fade(land, fout=0.08))

    # 잉크병 놓기: 금속 딸깍(줍기 소리 앞) + 낮은 꿀렁(독 소리 낮게)
    wp = mix(0.6, (cut(pickup, 0, 0.18), 0, 0.8), (lowpass(pitch(poison, 0.7), 1200), 0.08, 0.9), (pitch(click, 0.8), 0, 0.5))
    save('well_place', fade(env(wp, [(0, 1), (0.4, 0.8), (0.6, 0)])))

    # 잉크병 다 자람: 소환 소리를 낮게 늘이고 서서히 부풀게
    wg = lowpass(pitch(spawn, 0.8), 2500)
    wg = env(cut(wg, 0, 0.85), [(0, 0.2), (0.35, 1), (0.85, 0)])
    save('well_grown', fade(wg, fin=0.02))

    # 잉크병 지우는 중 (반복): 연필 긁는 소리 가운데 1초를 낮게, 끝을 앞과 겹쳐(크로스페이드) 이음매 없이
    seg = highpass(lowpass(pitch(cut(draw, 0.0), 0.8), 4000), 300)
    L, X = int(1.0 * SR), int(0.12 * SR)
    seg = seg[:L + X]
    if len(seg) < L + X:
        seg = np.concatenate([seg, seg])[:L + X]
    loop = seg[:L].copy()
    w = np.linspace(0, 1, X)
    loop[:X] = seg[L:L + X] * (1 - w) + seg[:X] * w
    save('well_erase', loop, peak_db=-3)

    # 잉크병 지움: '펑' 앞부분을 높게 짧게 + 지우개 가루(연필 고역)
    wgone = mix(0.6, (pitch(cut(poof, 0, 0.6), 1.5), 0, 1.0), (highpass(cut(draw, 0.3, 0.3), 2000), 0.05, 0.4))
    save('well_gone', fade(env(wgone, [(0, 1), (0.25, 0.6), (0.6, 0)])))

    # 레벨업: 부활 소리 조금 높게 + 보스 등장 앞부분 아주 낮게 깔기 (묵직한 '두웅')
    lv = mix(0.85, (pitch(revive, 1.12), 0, 1.0), (lowpass(cut(boss, 0, 0.8), 500), 0, 0.5))
    save('levelup', fade(env(lv, [(0, 1), (0.6, 0.8), (0.85, 0)])))

    # 회복: 심장 소리 부드럽게(고역 깎음) + 부활 소리 높게 작게
    hl = mix(0.6, (lowpass(heart, 1500), 0, 0.9), (pitch(cut(revive, 0.1), 1.3), 0.05, 0.5))
    save('heal', fade(env(hl, [(0, 1), (0.45, 0.7), (0.6, 0)])))

    # 수류탄 충전 끝: 재장전 '철컥' 낮게 + 딸깍
    gr = mix(0.3, (pitch(reload1, 0.85), 0, 1.0), (click, 0.02, 0.6))
    save('gren_ready', fade(gr))

    # 보스 쿨 끝 (술래): 폭발 앞부분 낮게(북) + 보스 으르렁 조각
    br = mix(0.8, (lowpass(pitch(cut(boom, 0, 0.5), 0.7), 700), 0, 1.0), (cut(boss, 0.3, 0.6), 0.1, 0.55))
    save('boss_ready', fade(env(br, [(0, 1), (0.5, 0.6), (0.8, 0)])))

    # 올인 (술래): 폭발 낮게 + 소환 + 대기음 웅웅 — 큰 파도처럼
    al = mix(1.5, (lowpass(pitch(boom, 0.6), 900), 0, 1.0), (pitch(spawn, 0.7), 0.05, 0.7), (cut(pending, 0, 1.5), 0, 0.35),
             (lowpass(pitch(death, 0.8), 1500), 0.2, 0.4))
    save('allin', fade(env(al, [(0, 0.8), (0.15, 1), (1.0, 0.6), (1.5, 0)]), fout=0.2))



if __name__ == '__main__':
    build()
