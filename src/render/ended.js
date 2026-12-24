import { linkFor } from '../config.js';
import { asset, esc, escNb } from './util.js';

// Final page, from 4 January 2027 (owner 2026-12-24, variant B): replaces intro + route + how it works. Santa rides off on the golden
// route. The button uses the logo link, no promo code.
// Santa's board touches the path at one of its anchors (desktop 1085,512; mobile 208,192), where the line has the board's own slope
// (17.67deg, BOARD_ANGLE in route.js). layout.css (.ended__santa) places him on that same point: change them together.
const ROUTE = {
  desktop: { box: '0 0 1440 760', d: 'M-10 640C220 700 420 690 640 610C800 552 895 451.5 1085 512C1225 556.6 1330 585 1450 565', width: 6, dash: '2 15' },
  mobile: { box: '0 0 390 270', d: 'M-5 77C55 62 78 150.6 208 192C278 214.3 330 249 400 253', width: 6, dash: '2 13' },
};

/** "JACKPOT CHRISTMAS" -> the first word white, the rest gold. */
function title(text) {
  const [first, ...rest] = String(text).split(' ');
  return `${esc(first)} <span class="ended__gold">${esc(rest.join(' '))}</span>`;
}

export function renderEnded({ ui, marketId, layout }) {
  const r = ROUTE[layout];
  return `
  <section class="ended">
    <div class="ended__text">
      <h1 class="ended__campaign">${title(ui.campaign_title)}</h1>
      <h2 class="ended__title">${escNb(ui.ended_title)}</h2>
      <p class="ended__thanks">${escNb(ui.ended_text)}</p>
      <a class="btn-primary ended__cta" href="${esc(linkFor('logo', marketId))}" data-track="ended_cta_click">${escNb(ui.ended_cta)}</a>
    </div>
    <div class="ended__ride" aria-hidden="true">
      <svg viewBox="${r.box}" focusable="false"><path d="${r.d}" fill="none" stroke="#FFD14D" stroke-width="${r.width}" stroke-linecap="round" stroke-dasharray="${r.dash}"/></svg>
      <img class="ended__santa" src="${asset('hero-santa-desktop@2x.webp')}" width="440" height="327" alt="">
    </div>
  </section>`;
}
