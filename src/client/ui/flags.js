// 언어 버튼에 쓰는 동그란 국기 (2026-11-30 사용자: 글자 대신 그 나라 국기를 동그랗게).
// Windows 는 국기 이모지를 글자로 보여 줘서 SVG 로 직접 그린다. 정사각형(100×100)으로 그리고 CSS 가 동그랗게 자른다.
// 새 언어 = 여기 한 줄 (없으면 언어 코드 글자를 보여 준다).

const NS = 'http://www.w3.org/2000/svg';

// 태극기: 가운데 태극 + 네 귀퉁이 괘 (동그랗게 자르면 괘는 가장자리에 조금 보인다)
function korea() {
  const bar = (x, y, broken) =>
    broken ? `<rect x="${x}" y="${y}" width="7" height="3"/><rect x="${x + 9}" y="${y}" width="7" height="3"/>` : `<rect x="${x}" y="${y}" width="16" height="3"/>`;
  // 괘 하나: 세 줄 (위→아래), 태극 쪽으로 눕혀 대각선에 놓는다
  const trigram = (deg, lines) =>
    `<g transform="rotate(${deg} 50 50) translate(42 4)">${lines.map((b, i) => bar(0, i * 5, b)).join('')}</g>`;
  return (
    `<rect width="100" height="100" fill="#fff"/>` +
    `<g transform="rotate(33.69 50 50)"><circle cx="50" cy="50" r="24" fill="#0047a0"/>` +
    `<path d="M26 50 A24 24 0 0 1 74 50 A12 12 0 0 0 50 50 A12 12 0 0 1 26 50 Z" fill="#cd2e3a"/></g>` +
    `<g fill="#111">${trigram(-45, [0, 0, 0])}${trigram(45, [1, 0, 1])}${trigram(135, [1, 1, 1])}${trigram(-135, [0, 1, 0])}</g>`
  );
}

// 미국 국기 (영어): 줄 13개 + 왼쪽 위 파란 칸과 별
function usa() {
  const h = 100 / 13;
  let s = `<rect width="100" height="100" fill="#fff"/>`;
  for (let i = 0; i < 13; i += 2) s += `<rect y="${(i * h).toFixed(2)}" width="100" height="${h.toFixed(2)}" fill="#b22234"/>`;
  s += `<rect width="50" height="${(7 * h).toFixed(2)}" fill="#3c3b6e"/>`;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s += `<circle cx="${6 + c * 9.5 + (r % 2) * 4.5}" cy="${6 + r * 10}" r="1.8" fill="#fff"/>`;
  return s;
}

// 중국 국기 (중국어 간체): 빨간 바탕 + 왼쪽 위 큰 별 하나·작은 별 넷
function star(cx, cy, r, rot = 0) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.382 : r;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="#ffde00"/>`;
}
function china() {
  return `<rect width="100" height="100" fill="#de2910"/>` + star(30, 32, 15) + star(52, 14, 5, 0.4) + star(60, 24, 5, 0.9) + star(60, 37, 5, 0) + star(52, 46, 5, 0.6);
}

// 일본 국기: 흰 바탕 + 가운데 빨간 원
function japan() {
  return `<rect width="100" height="100" fill="#fff"/><circle cx="50" cy="50" r="27" fill="#bc002d"/>`;
}

// 스페인 국기: 빨강·노랑(두 배)·빨강 가로 줄 (작게 보여서 문장은 뺌)
function spain() {
  return `<rect width="100" height="100" fill="#aa151b"/><rect y="25" width="100" height="50" fill="#f1bf00"/>`;
}

const FLAGS = { ko: korea, en: usa, zh: china, ja: japan, es: spain };

/** 동그란 국기 요소 (span.flag > svg). 국기가 없으면 언어 코드 글자 */
export function flagIcon(code) {
  const span = document.createElement('span');
  span.className = 'flag';
  const draw = FLAGS[code];
  if (!draw) {
    span.textContent = code.toUpperCase();
    return span;
  }
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = draw();
  span.append(svg);
  return span;
}
