'use strict';
// The dash charge dial, by the hunter's head (the user's sketch, 2026-12-06: "i want it to be obvious where they are").
// A ring (open in the middle, the user's second picture) cut into one slice per charge, so the cuts change when he holds more; full slices are lit, and the one
// coming back fills round like a clock hand. Hidden while every charge is there. The count is under it. Drawn in UI pixels, like the rest of the HUD.

const DIAL = { r: 8, hole: 3.6, off: [40, -34], lit: '#8fd2ff', hi: '#e6f6ff', shade: '#62acef', fill: '#2b4c86', edge: '#a8dcff', empty: '#141a38', line: '#04050f', flash: 0.35, no: '#9a2632', deny: 0.3 };

// where it sits on screen (logical pixels): up and right of his head, following him
function dashDialAt(p = G.player) {
  const sx = scrX(p.x, p.y), sy = scrY(p.x, p.y, (p.z || 0) + 62);
  return { x: VW / 2 + Cam.ox + (sx - Cam.x) * Cam.zoom + DIAL.off[0], y: VH / 2 + Cam.oy + (sy - Cam.y) * Cam.zoom + DIAL.off[1] };
}

function drawDashDial(p) {
  if (!p || p.dead || G.watch) return;
  const n = dashMax(), have = Math.min(p.dashN, n), k = have < n ? clamp(1 - p.dashCd / p.dashCdMax, 0, 0.999) : 0;
  // a slice that has just come back flashes white for a moment
  if (p.dialWas === undefined) p.dialWas = have;
  if (have > p.dialWas) p.dialFlash = { i: have - 1, t: G.time };
  p.dialWas = have;
  const fl = p.dialFlash && G.time - p.dialFlash.t < DIAL.flash ? p.dialFlash : null;
  // only there while a charge is missing (the user, 2026-12-07): once full it shows the last slice flash, then fades away
  if (have < n) p.dialFullAt = null; else if (p.dialFullAt == null) p.dialFullAt = G.time - (p.dialSeen ? 0 : 9);
  const fade = have < n ? 1 : clamp(1 - (G.time - p.dialFullAt - DIAL.flash) / 0.3, 0, 1);
  p.dialSeen = true;
  if (fade <= 0) return;
  // a dash pressed with none left (player.js: deny): the empty slices go red and the dial shakes side to side
  const dn = p.denied && p.denied.i === 2 ? G.time - p.denied.t : 9, no = dn < DIAL.deny;
  const at = dashDialAt(p), x = at.x + (no ? Math.round(Math.sin(dn * 70) * 3 * (1 - dn / DIAL.deny)) : 0), y = at.y;
  ctx.globalAlpha = fade;
  inPixels(M => {
    const X = Math.round(M.a * x + M.e), Y = Math.round(M.d * y + M.f), R = DIAL.r, slice = Math.PI * 2 / n;
    for (let j = -R - 1; j <= R + 1; j++) for (let i = -R - 1; i <= R + 1; i++) {
      const d = Math.hypot(i, j);
      if (d > R + 1.2 || d < DIAL.hole - 1) continue;           // (nothing in the middle)
      let col;
      if (d > R - 0.3 || d < DIAL.hole) col = DIAL.line;        // the rims, outside and in
      else {
        const a = (Math.atan2(i, -j) + Math.PI * 2) % (Math.PI * 2), s = Math.floor(a / slice), within = a - s * slice;
        // the cuts between slices, a pixel wide all the way out
        if (Math.min(within, slice - within) * d < 0.75) col = DIAL.line;
        else {
          const on = s < have || (s === have && within / slice <= k);
          if (!on) col = no && dn < DIAL.deny * 0.7 ? DIAL.no : DIAL.empty;
          else if (fl && fl.i === s) col = DIAL.hi;
          // the one coming back: dim, with a bright hand at its leading edge
          else if (s === have) col = (k * slice - within) * d < 1.1 ? DIAL.edge : DIAL.fill;
          else col = i + j < -R * 0.5 ? DIAL.hi : i + j > R * 0.6 ? DIAL.shade : DIAL.lit;
        }
      }
      ctx.fillStyle = col; ctx.fillRect(X + i, Y + j, 1, 1);
    }
  });
  txt(`${have}/${n}`, x, y + DIAL.r * 2 + 13, 10, have ? '#e6f6ff' : '#ff8a7a', 'center', 800, 2, 'line');
  ctx.globalAlpha = 1;
}
