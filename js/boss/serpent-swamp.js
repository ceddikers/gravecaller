'use strict';
// The drowned grove the serpent lives in: black mud, moss, still pools, reeds and the stumps of dead
// trees, under a sick green-gold light. A concept stage only: painted once, nothing on it changes.

const SP_ART = {
  floor: ['#100f0c', '#181812', '#211f18', '#2c2a20', '#38362a', '#4a4634'], wall: ['#10140f', '#1a2018', '#283024', '#3a4434', '#56604a', '#7e8668'],
  light: [180, 196, 150], rim: '#d8e8a0', empty: true, flame: ['#4a6a14', '#a8d030', '#f4ffc8'], shaft: '#d8e6b0', mist: '#3a4a36',
  moss: ['#1a2416', '#2a3822', '#3e4e30'], cloth: ['#0c100a', '#1a2016', '#2c3424'], amb: [0.8, 0.86, 0.78],
};

const SpSwamp = {
  W: 2600, H: 2020, sky: 150, ox: Math.round(500 * ART_S), oy: Math.round(280 * TILT * ART_S),

  plant(room) {
    if (!this.c) this.paint();
    room.art = { ...SP_ART, flame: [...SP_ART.flame], amb: [...SP_ART.amb] };
    room.set = { K: { c: this.c, ox: -this.ox, oy: -this.sky - this.oy, w: this.w, h: this.h }, props: [] };
    room.goal = { ground: g => SpBody.now && SpBody.now.drawFloor(g) };
    room.cages = []; room.torches = [];
    return room;
  },
  room() { return this.plant({ i: 1, W: 1600, H: 1500, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: { torches: [] }, things: [] }); },

  paint() {
    const w = (this.w = Math.ceil(this.W * ART_S)), gh = Math.ceil(this.H * TILT * ART_S), sky = this.sky, h = (this.h = gh + sky);
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; const g = this.c.getContext('2d');
    const img = g.createImageData(w, h), px = new Uint32Array(img.data.buffer);
    const noise = (x, y, s, k) => { const X = Math.floor(x / s), Y = Math.floor(y / s), u = smooth(x / s - X), v = smooth(y / s - Y); return lerp(lerp(hash2(X, Y, k), hash2(X + 1, Y, k), u), lerp(hash2(X, Y + 1, k), hash2(X + 1, Y + 1, k), u), v); };
    const ramp = a => a.map(PK);
    const MUD = ramp(SP_ART.floor), MOSS = ramp(['#161e12', '#1e2a16', '#28361c', '#344424', '#44522c']), WAT = ramp(['#06090a', '#0a1012', '#101a18', '#1a2a22', '#2c4232', '#4e6a48']);
    const SK = ramp(['#141c1a', '#1c2a24', '#28382a', '#3a4a30', '#56603a', '#7a7a46', '#a09a5c']), FAR = ramp(['#0e1412', '#141c18', '#1a241e']);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, di = hash2(x, y, 2) - 0.5;
      if (y < sky) {
        const t = y / sky, k = clamp(Math.floor((1 - t) * 6.4 + di * 0.9 + (noise(x, y * 4, 60, 8) - 0.5) * 1.4), 0, 6);
        px[i] = SK[6 - k];
        // far trees, three rows of dark trunks in the fog
        for (let l = 0; l < 3; l++) {
          const tr = noise(x, l * 70, 9 + l * 5, 20 + l), top = sky - 40 + l * 12 - noise(x, l * 90, 80 - l * 18, 12 + l) * 30;
          if (y > top || (tr > 0.78 - l * 0.04 && y > 10 + l * 20)) px[i] = FAR[l];
        }
      } else {
        const gy = y - sky, n = noise(x, gy * 1.6, 70, 3) * 0.5 + noise(x, gy * 1.6, 17, 4) * 0.3 + hash2(x, gy >> 1, 5) * 0.2;
        const wet = noise(x, gy * 1.6, 120, 6) * 0.7 + noise(x, gy * 1.6, 30, 7) * 0.3, moss = noise(x, gy * 1.6, 44, 9);
        // the arena itself stays mostly mud and moss, so warnings read on it
        const gx = (x - this.ox) / ART_S, gyy = gy / TILT / ART_S - this.oy / TILT / ART_S, mid = Math.hypot((gx - PIT.cx) / 1.25, gyy - PIT.cy) < 560;
        if (wet > (mid ? 0.74 : 0.6)) {
          const d = clamp(Math.floor((wet - 0.6) * 18 + di), 0, 5); px[i] = WAT[d < 2 ? 1 + (y % 7 === 0 && hash2(x >> 2, y, 4) > 0.7 ? 3 : 0) : Math.min(2, d)];
          if (wet < (mid ? 0.755 : 0.615)) px[i] = MUD[0];
        } else if (moss > 0.63) px[i] = MOSS[clamp(Math.floor((moss - 0.63) * 8 + n * 2.2 - 0.6), 0, 3)];
        else px[i] = MUD[clamp(Math.floor(n * 5.6 - 0.4), 0, 5)];
      }
    }
    const put = (x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < h) px[y * w + x] = c; };
    // reeds and grass in tufts, thicker away from the middle
    const REED = ramp(['#1e2a14', '#33461c', '#4e6626', '#768c34', '#a4ae4c']);
    for (let n = 0; n < w * gh / 30; n++) {
      const x = Math.floor(hash2(n, 61) * w), y = sky + Math.floor(hash2(n, 62) * gh), gx = (x - this.ox) / ART_S, gyy = (y - sky - this.oy) / TILT / ART_S;
      const far = Math.hypot((gx - PIT.cx) / 1.25, gyy - PIT.cy);
      if (hash2(n, 63) > clamp((far - 640) / 500, 0.03, 0.9)) continue;
      const tuft = 2 + Math.floor(hash2(n, 64) * 4);
      for (let k = 0; k < tuft; k++) {
        const l = 3 + Math.floor(hash2(n, k, 65) * (far > 700 ? 11 : 6)), lean = (hash2(n, k, 66) - 0.5) * 0.7, X = x + k - (tuft >> 1);
        for (let j = 0; j < l; j++) put(X + Math.round(lean * j), y - j, REED[clamp(Math.floor(j / l * 4 + hash2(n, k) * 0.9), 0, 4)]);
      }
    }
    // stumps of drowned trees round the edge
    const BARK = ramp(['#0a0c0a', '#141812', '#20261c', '#323a2a', '#4c5440']);
    for (let n = 0; n < 26; n++) {
      const a = n / 26 * TAU + hash2(n, 71) * 0.2, R = 640 + hash2(n, 72) * 260, gx = PIT.cx + Math.cos(a) * R * 1.3, gyy = PIT.cy + Math.sin(a) * R;
      const x = Math.round(gx * ART_S + this.ox), y = Math.round(sky + this.oy + gyy * TILT * ART_S), tw = 5 + Math.floor(hash2(n, 73) * 6), th = 14 + Math.floor(hash2(n, 74) * 34);
      for (let j = 0; j < th; j++) {
        const ww = tw + (j < 4 ? 4 - j : 0) - (j > th - 4 ? hash2(n, j) * 3 : 0);
        for (let i = -Math.floor(ww / 2); i <= Math.floor(ww / 2); i++) put(x + i, y - j, BARK[clamp(Math.floor((i + ww / 2) / ww * 4.2 + (hash2(i + x, j, 75) - 0.5) * 0.9), 0, 4)]);
      }
      // roots in the mud
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) put(x + s * (Math.floor(tw / 2) + k), y + (k > 2 ? 1 : 0), BARK[k % 2 ? 1 : 2]);
    }
    g.putImageData(img, 0, 0);
  },
};
