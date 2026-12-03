# 부위 판정 시범 (게임엔 안 넣음): 실루엣 → 열림(opening)으로 몸통·머리, 남은 가지마다 방향·길이·두께로 부위
import json, numpy as np
from collections import deque

def dist_to(mask_from, targets):
    """mask_from 의 각 칸에서 targets(True) 까지 가장 가까운 거리"""
    ty, tx = np.nonzero(targets)
    fy, fx = np.nonzero(mask_from)
    D = np.zeros(mask_from.shape)
    if len(ty) == 0: D[mask_from] = 1e9; return D
    T = np.stack([ty, tx], 1).astype(float)
    for i in range(0, len(fy), 2000):
        P = np.stack([fy[i:i+2000], fx[i:i+2000]], 1).astype(float)
        d = np.sqrt(((P[:, None, :] - T[None]) ** 2).sum(-1)).min(1)
        D[fy[i:i+2000], fx[i:i+2000]] = d
    return D

def comps(mask):
    lab = np.zeros(mask.shape, int); n = 0; H, W = mask.shape
    for y, x in zip(*np.nonzero(mask)):
        if lab[y, x]: continue
        n += 1; q = deque([(y, x)]); lab[y, x] = n
        while q:
            cy, cx = q.popleft()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < H and 0 <= nx < W and mask[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n; q.append((ny, nx))
    return lab, n

def analyze(sil):
    D = dist_to(sil, ~sil)                     # 가장자리까지 거리 = 두께의 반
    R = D.max()
    r = 0.7 * R
    core = D >= r
    clab, cn = comps(core)                     # 가장 두꺼운 덩어리 하나만 = 몸통 씨앗
    cy0, cx0 = np.unravel_index(np.argmax(D), D.shape)
    core = clab == clab[cy0, cx0]
    body = sil & (dist_to(sil, core) <= r)     # 몸통 = 큰 원으로 채울 수 있는 곳
    parts = np.zeros(sil.shape, int)           # 0 없음 1 몸통 2 머리 3 팔 4 다리 5 날개 6 가시 7 귀·뿔
    parts[body] = 1
    by, bx = np.nonzero(body)
    bcx, btop = bx.mean(), by.min()
    bottom = np.nonzero(sil)[0].max()
    branch = sil & ~body
    blab, bn = comps(branch)
    near_body = dist_to(sil, body) <= 1.5
    out = []
    for i in range(1, bn + 1):
        m = blab == i
        area = m.sum()
        att = m & near_body
        if area < 10 or not att.any(): parts[m] = 1; continue
        ay, ax = [v.mean() for v in np.nonzero(att)]
        yy, xx = np.nonzero(m)
        d = np.hypot(yy - ay, xx - ax)
        L = max(1.0, d.max())
        tl, tips = comps(np.zeros_like(m)); tips = 0
        # 끝이 몇 갈래인가 (붙어 그린 다리 여러 개): 둘레 5칸 안에서 가장 먼 점 = 끝, 가까운 끝끼리는 하나로
        far = np.zeros_like(m)
        for j in np.nonzero(d > 0.3 * L)[0]:
            nb = (np.abs(yy - yy[j]) <= 5) & (np.abs(xx - xx[j]) <= 5)
            if d[j] >= d[nb].max() - 1e-9: far[yy[j], xx[j]] = True
        fy, fx = np.nonzero(far)
        keep = fy > ay + 0.3 * L * max(0.0, (yy.max() - ay) / L)  # 다리 끝은 뿌리보다 아래 (무릎은 빼고)
        if keep.any() and (yy.max() - ay) > 0.5 * L: fy, fx = fy[keep], fx[keep]
        grow = np.zeros_like(m)
        for y0, x0 in zip(fy, fx): grow[max(0, y0 - 2):y0 + 3, max(0, x0 - 2):x0 + 3] = True
        _, tips = comps(grow)
        k = int(d.argmax()); ty, tx = yy[k], xx[k]
        Dm = D[m].max()                        # 가지의 가장 두꺼운 곳 (반폭)
        dy = (ty - ay) / L
        if L < 0.45 * R: parts[m] = 1; continue                          # 작은 혹 → 몸통
        if abs(xx.mean() - bcx) < 0.35 * R and yy.mean() < btop + 0.2 * R and Dm > 0.45 * R: kind = 2  # 가운데 위 둥근 덩어리 → 머리
        elif ty >= bottom - 0.3 * (bottom - np.nonzero(sil)[0].min()) and dy > 0.2: kind = 4  # 아래쪽까지 → 다리
        elif L < 1.3 * R and L >= 3 * Dm: kind = 6                       # 짧고 뾰족 → 가시
        elif Dm > 0.4 * R and abs(xx.mean() - bcx) > 0.6 * R: kind = 5    # 옆에 넓적 → 날개
        elif L < 1.3 * R: parts[m] = 1; continue                          # 짧고 뭉툭 → 몸통 일부
        elif dy < -0.75 and abs(ax - bcx) < 0.55 * (bx.max() - bx.min()) / 2: kind = 7  # 몸 가운데 위로 곧게 → 귀·뿔
        else: kind = 3                                                    # 나머지 → 팔
        parts[m] = kind
        out.append(dict(kind=kind, n=max(1, tips) if kind in (3, 4, 6) else 1, L=round(L / R, 2), w=round(Dm / R, 2), dy=round(dy, 2)))
    return parts, out, R

NAMES = {1: '몸통', 2: '머리', 3: '팔', 4: '다리', 5: '날개', 6: '가시', 7: '귀·뿔'}
data = json.load(open('samples.json'))
res = {}
for k, v in data.items():
    N = v['N']; sil = np.array(v['sil'], bool).reshape(N, N)
    parts, br, r = analyze(sil)
    cnt = {}
    for b in br: cnt[NAMES[b['kind']]] = cnt.get(NAMES[b['kind']], 0) + b['n']
    long_arm = any(b['kind'] == 3 and b['L'] >= 2.5 for b in br)
    print(k, cnt, [(NAMES[b['kind']], b['n'], float(b['L']), float(b['w']), float(b['dy'])) for b in br])
    res[k] = dict(parts=parts.tolist(), counts=cnt, long_arm=long_arm, head=bool((parts == 2).any()))
json.dump(res, open('parts.json', 'w'))
