/* The picture of a QR code (js/lib/qr.js) for a page: black on white, also where the page around it is dark. */
import { qrPath } from './qr.js';

const NS = 'http://www.w3.org/2000/svg';
export function codePicture(code, name, words) {
  const { size, path } = qrPath(code), svg = document.createElementNS(NS, 'svg');
  for (const [key, value] of Object.entries({ class: name, viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': words, 'shape-rendering': 'crispEdges' })) svg.setAttribute(key, value);
  for (const [d, fill] of [[`M0 0h${size}v${size}H0z`, '#fff'], [path, '#000']]) {
    const part = document.createElementNS(NS, 'path');
    part.setAttribute('d', d); part.setAttribute('fill', fill);
    svg.append(part);
  }
  return svg;
}
