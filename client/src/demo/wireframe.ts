export interface WireSpec {
  lines?: string[];
  button?: string;
}

const W = 160;
const H = 240;
const FONT = "-apple-system,'PingFang SC','Microsoft YaHei',sans-serif";

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function text(x: number, y: number, s: string, size: number, fill: string, anchor = 'start', weight = 400) {
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" font-family="${FONT}">${esc(s)}</text>`;
}

function rows(lines: string[], top: number, x = 12, w = W - 24) {
  return lines
    .map((l, i) => {
      const y = top + i * 32;
      return `<rect x="${x}" y="${y}" width="${w}" height="24" rx="5" fill="#f1f5f9"/>` + text(x + 8, y + 16, l, 9, '#475569');
    })
    .join('');
}

function button(label: string, y: number, x = 12, w = W - 24) {
  return `<rect x="${x}" y="${y}" width="${w}" height="24" rx="12" fill="#1677ff"/>` + text(x + w / 2, y + 16, label, 10, '#fff', 'middle', 600);
}

function page(title: string, spec: WireSpec) {
  const lines = spec.lines?.length ? spec.lines : ['', '', ''];
  return (
    `<rect x="0" y="0" width="${W}" height="30" fill="#f8fafc"/>` +
    `<line x1="0" y1="30" x2="${W}" y2="30" stroke="#e5e7eb"/>` +
    text(W / 2, 20, title, 11, '#1f2937', 'middle', 600) +
    rows(lines.slice(0, 5), 42) +
    (spec.button ? button(spec.button, H - 36) : '')
  );
}

function overlay() {
  return `<rect x="0" y="0" width="${W}" height="${H}" fill="#0f172a" opacity="0.35"/>`;
}

export function wireframe(title: string, uiType: string | undefined, spec: WireSpec = {}): string | undefined {
  if (!uiType || uiType === '后台逻辑') return undefined;
  let body = '';
  switch (uiType) {
    case '底部弹窗': {
      const lines = (spec.lines || []).slice(0, 3);
      const sheetTop = H - 52 - lines.length * 32 - 28;
      body =
        page('', { lines: ['', '', ''] }) +
        overlay() +
        `<rect x="0" y="${sheetTop}" width="${W}" height="${H - sheetTop + 12}" rx="12" fill="#fff"/>` +
        text(W / 2, sheetTop + 20, title, 11, '#1f2937', 'middle', 600) +
        rows(lines, sheetTop + 30) +
        (spec.button ? button(spec.button, H - 36) : '');
      break;
    }
    case '居中弹窗': {
      const lines = (spec.lines || []).slice(0, 2);
      const h = 54 + lines.length * 32 + (spec.button ? 32 : 0);
      const top = (H - h) / 2;
      body =
        page('', { lines: ['', '', ''] }) +
        overlay() +
        `<rect x="16" y="${top}" width="${W - 32}" height="${h}" rx="10" fill="#fff"/>` +
        text(W / 2, top + 22, title, 11, '#1f2937', 'middle', 600) +
        rows(lines, top + 34, 26, W - 52) +
        (spec.button ? button(spec.button, top + h - 32, 26, W - 52) : '');
      break;
    }
    case 'Toast提示': {
      const msg = spec.lines?.[0] || title;
      const w = Math.min(W - 24, msg.length * 9 + 24);
      body =
        page(spec.lines?.[1] || '', { lines: ['', '', ''] }) +
        `<rect x="${(W - w) / 2}" y="${H / 2 - 14}" width="${w}" height="28" rx="14" fill="#111827" opacity="0.88"/>` +
        text(W / 2, H / 2 + 4, msg, 9, '#fff', 'middle');
      break;
    }
    case '悬浮入口':
      body =
        page(title, { lines: spec.lines }) +
        `<circle cx="${W - 26}" cy="${H - 60}" r="16" fill="#1677ff"/>` +
        text(W - 26, H - 56, spec.button || '入口', 9, '#fff', 'middle', 600);
      break;
    default:
      body = page(title, spec);
  }
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}">` +
    `<clipPath id="c"><rect width="${W}" height="${H}" rx="10"/></clipPath>` +
    `<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="#fff"/>${body}</g>` +
    `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="10" fill="none" stroke="#d9dee7"/>` +
    `</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
