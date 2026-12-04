'use strict';
// The people at home (docs/plan/09, Part D), drawn the way the hunter is, each with their own body.
//
// Each person is a look in HUNTER_PAL ('npc:quill') drawn by pixBiped in any of the eight facings, standing or running,
// on the hunter's rig. What is theirs: a head and a body drawn as shapes in five views (E, SE, S, NE, N; the other three
// are mirrors), their own leg length and width, their own arms, stance and what they carry. The shapes are drawn by
// material ('#' hair, 'J' leather, 'F' fur...), and paintShape lights each material the hunter's way: from the upper
// left, a dark lower edge, and a texture of its own (strands, fur, mail, folds, a braid). Faces, buttons, buckles and
// glints are placed by hand as fixed colours. The references the user made for each are described in
// docs/plan/home-people-prompts.md; nothing is traced from them.

// ---------------------------------------------------------------- painting a shape
// legend: char -> { ramp: [dark .. light], tex, base, group } or { fix: colour }
function paintShape(rows, legend) {
  const H = rows.length, W = Math.max(...rows.map(r => r.length)), out = [];
  const grp = c => (c && c !== '.' && legend[c] ? legend[c].group || c : null);
  const same = (x, y, g) => y >= 0 && y < H && x >= 0 && x < W && grp(rows[y][x]) === g;
  for (let y = 0; y < H; y++) {
    const line = [];
    for (let x = 0; x < W; x++) {
      const ch = rows[y][x], m = legend[ch];
      if (!m) { line.push(0); continue; }
      if (m.fix) { line.push(PK(m.fix)); continue; }
      const g = grp(ch), R = m.ramp, top = R.length - 1;
      let t = m.base !== undefined ? m.base : top / 2;
      if (!same(x - 1, y, g)) t += 1;                      // lit from the left
      if (!same(x + 1, y, g)) t -= 1;
      if (!same(x, y - 1, g)) t += 0.8;                    // and from above
      if (!same(x, y + 1, g)) t -= 1;
      const tx = m.tex;
      if (tx === 'strand') {
        const sh = m.sheen || [2, 4], s = (x * 2 + (y >> 1)) % 5 === 0;
        t += s ? -1 : y >= sh[0] && y <= sh[1] ? ((x + y) % 4 < 2 ? 1.2 : 0.6) : 0;
        if ((x * 7 + y * 3) % 11 === 0) t -= 1;
      } else if (tx === 'fur') { const k = (x * 5 + (y >> 1) * 3) % 7; t += k === 0 ? -1.2 : k === 3 ? 0.8 : 0; }        // tufts
      else if (tx === 'mail') { if ((x + (y >> 1)) % 2 === 0) t -= 0.8; if (y % 2 === 0 && x % 2) t += 0.5; }
      else if (tx === 'fold') { if (x % 4 === (m.fold || 1)) t -= 0.8; }
      else if (tx === 'braid') { const k = (x + y) % 3; t += k === 0 ? 0.9 : k === 2 ? -0.9 : 0; }               // a twist
      line.push(PK(R[clamp(Math.round(t), 0, top)]));
    }
    out.push(line);
  }
  return out;
}
// Puts a painted grid into the sprite being built (art pixels, its top left at x, y)
function prGrid(grid, x, y, drop = 0, rows = 0) {
  x = Math.round(x) - PR.ox; y = Math.round(y) - PR.oy;
  prPart();
  for (let jj = grid.length - 1; jj >= 0; jj--) {                     // (bottom up, so a moved row lies over the one below it)
    const j = jj, line = grid[j], py = y + j + (j < rows ? drop : 0);
    if (py < 0 || py >= PR.h) continue;
    line.forEach((c, i) => { const px = x + i; if (c && px >= 0 && px < PR.w) { PR.col[py * PR.SW + px] = c; PR.id[py * PR.SW + px] = PR.cur; } });
  }
}
const mirrorRows = rows => rows.map(r => [...r].reverse().join(''));
// a row repeated n times (a coat made longer without drawing it again)
const longer = (rows, at, n) => [...rows.slice(0, at + 1), ...Array(n).fill(rows[at]), ...rows.slice(at + 1)];
// a shape in a view, and the mirrored views for the other side (painted after mirroring, so the light stays on the left)
function viewOf(maps, dir, legend, key, kept) {
  const [v, flip] = VIEW8[dir], id = key + v + flip;
  return kept[id] || (kept[id] = paintShape(flip ? mirrorRows(maps[v]) : maps[v], legend));
}

// Face letters every person shares (their skin tones are their own)
const FACE = (skin, more = {}) => ({ a: { fix: skin[0] }, s: { fix: skin[1] }, S: { fix: skin[2] }, e: { fix: '#120e16' }, ...more });

// ================================================================= QUILL
// Another hunter, the same week as him. Slim, arms folded. Black hair to the jaw with a fringe over her left eye and a
// teal streak on the right; a sleeveless jerkin with a high collar, wraps on her forearms, a short cape on her right
// shoulder, a teal sash with long tails, knee boots, and a spear across her back with a teal ribbon at its head.
const QUILL = {
  name: 'Quill',
  build: { leg: 15, thigh: 2.1, shin: 1.7, hipW: 1.9, shoulder: 4, arm: 1.3, neck: 1 },
  head: {
    S: [
      '................',
      '......#.##......',
      '....#########...',
      '...###########..',
      '..#############.',
      '..X#############',
      '.XX#SSSS########',
      '.XX#SSSSSS######',
      '.XX#aSSSSSS#####',
      '.X##aeSSSS######',
      '.X##aiSSSS#####.',
      '.X##asSSSSS####.',
      '..##.asSSSSa###.',
      '..#...asmSa..##.',
      '..#....aSa....#.',
    ],
    SE: [
      '................',
      '......#.##......',
      '....########....',
      '...##########...',
      '..############..',
      '.X#############.',
      'XX###SSSS#######',
      'XX##SSSSSSS#####',
      'X###aSSSSSSS####',
      'X####aSeSSSS####',
      'X####aSiSSSS###.',
      '.###.asSSSSS##..',
      '.##...asSSSa#...',
      '.#.....asmSa....',
      '........aSa.....',
    ],
    E: [
      '................',
      '.....#.##.......',
      '...#######......',
      '..##########....',
      '.############...',
      'X#############..',
      'XX############..',
      'XX##########SS..',
      'X##########SSS..',
      'X#########aSeSS.',
      '.#########aSiSS.',
      '.########asSSSSS',
      '..######.asSSS..',
      '...###....asmS..',
      '...#.......aS...',
    ],
    NE: [
      '................',
      '......#.##......',
      '....########....',
      '...##########...',
      '..############..',
      '.##############.',
      '.#############X.',
      '##############X#',
      '#############XX#',
      '#############XXs',
      '.############X#S',
      '.############aS.',
      '..##########aS..',
      '..#.#####.#.a...',
      '...#..#..#......',
    ],
    N: [
      '................',
      '......#.##......',
      '....########....',
      '...##########...',
      '..############..',
      '.##############.',
      '.#############X.',
      '##############X#',
      '#############XX#',
      '#############XX#',
      '.############X#.',
      '.##############.',
      '..############..',
      '..#.#######.#...',
      '...#..#..#......',
    ],
  },
  // body: row `hip` is the sash, at hip height. J jerkin, K bare skin, C her cape, T the sash
  body: {
    hip: 8,
    S: [
      '.....JKJ......',
      '..CCJJJJJJK...',
      '.CCCCJJJJJKK..',
      '.CCCCJJJJJJK..',
      '..CCCJJJJJJ...',
      '...CCJJJJJJ...',
      '....JJJJJJ....',
      '....JJJJJJ....',
      '...TTTTTTTT...',
      '...TTTTTTTT...',
      '....TT........',
      '....TT........',
      '.....T........',
    ],
    SE: [
      '.....JKJ......',
      '...CCJJJJJK...',
      '..CCCCJJJJKK..',
      '..CCCCJJJJJK..',
      '...CCCJJJJJ...',
      '....CCJJJJJ...',
      '.....JJJJJ....',
      '.....JJJJJ....',
      '....TTTTTTT...',
      '....TTTTTTT...',
      '.....TT.......',
      '.....TT.......',
      '......T.......',
    ],
    E: [
      '......JKJ.....',
      '.....CJJJJ....',
      '....CCJJJJ....',
      '....CCJJJJ....',
      '....CCJJJJ....',
      '.....CJJJJ....',
      '......JJJJ....',
      '......JJJJ....',
      '.....TTTTT....',
      '.....TTTTT....',
      '.....TT.......',
      '.....TT.......',
      '......T.......',
    ],
    NE: [
      '......JJ......',
      '...KJJJJJCC...',
      '..KKJJJJJCCC..',
      '..KJJJJJJCCC..',
      '...JJJJJJCC...',
      '...JJJJJJC....',
      '....JJJJJJ....',
      '....JJJJJJ....',
      '...TTTTTTTT...',
      '...TTTTTTTT...',
      '..........TT..',
      '..........TT..',
      '...........T..',
    ],
    N: [
      '.....JJJ......',
      '...KJJJJJCC...',
      '..KKJJJJJCCC..',
      '..KJJJJJJCCC..',
      '...JJJJJJCC...',
      '...JJJJJJC....',
      '....JJJJJJ....',
      '....JJJJJJ....',
      '...TTTTTTTT...',
      '...TTTTTTTT...',
      '........TT....',
      '........TT....',
      '.........T....',
    ],
  },
  legend: skin => ({
    '#': { ramp: ['#06060c', '#10121e', '#1e2236', '#343c5c', '#5e6c98'], tex: 'strand', sheen: [2, 4] },
    X: { ramp: ['#0c3c3c', '#1a7472', '#3cb0a8', '#86e8dc'], tex: 'strand', sheen: [2, 6], base: 1.5 },
    J: { ramp: ['#120c0a', '#251a14', '#3a2a1e', '#56402c', '#7a5c3e'], tex: 'fold', fold: 2 },
    K: { ramp: [skin[0], skin[1], skin[2], '#f6dcc2'], base: 1.5 },
    C: { ramp: ['#08080c', '#12121a', '#202230', '#363a4e'], tex: 'fold', fold: 3 },
    T: { ramp: ['#08302e', '#105c58', '#1e8a82', '#3cbcb0'], tex: 'fold', fold: 1 },
    ...FACE(skin, { i: { fix: '#3c8a80' }, m: { fix: '#a85a5c' } }),
  }),
  skin: ['#8a5a4a', '#c8927a', '#ecc6a8'],
  cols: { legs: ['#08080e', '#14151e', '#242634'], boots: ['#140c08', '#2e2018', '#4e3a2a', '#6e5440'], bootTop: 0.62, sleeve: 'K', wrap: ['#3a2e26', '#6a5848', '#9a8670'] },
  stand: 'fold',
  gear: 'spear',
};

// ================================================================= BRANNOCH
// The yard master. Short and enormously broad, top-heavy: a barrel chest, steel pauldrons, a great grey wolf-fur mantle
// that rides up over his back like a hump. Bald and weathered, a patch over his right eye, a grey beard in two plaits with
// iron rings. Brown mail to the thigh over a leather tunic, two belts. He stands square on short legs and leans on a tall
// staff, a band of faded red cloth tied below its top.
const BRANNOCH = {
  name: 'Brannoch',
  build: { leg: 12, thigh: 2.9, shin: 2.5, hipW: 2.9, shoulder: 6.6, arm: 2, neck: 0 },
  head: {
    S: [
      '................',
      '................',
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '...KKKKKKKKKK...',
      '...KKKKKKKKKK...',
      '...KbbKKKKbbK...',
      '...KePPKKKeK....',
      '..aKPPPKKKiKa...',
      '..aKKPKKKKKKa...',
      '..aKgggKKggga...',
      '...gggggggggg...',
      '...gggggmgggg...',
      '...gggggggggg...',
      '....gggggggg....',
      '....gg.gg.gg....',
      '....gr..g..rg...',
      '....g...g...g...',
    ],
    SE: [
      '................',
      '................',
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '...KKKKKKKKKK...',
      '...KKKKKKKKKK...',
      '...KKKbbKKKbb...',
      '...KKKePPKKKe...',
      '..aKKKPPPKKKiK..',
      '..aKKKKPKKKKKa..',
      '..aKKgggKKgggg..',
      '...Kgggggggggg..',
      '....ggggggmggg..',
      '....gggggggggg..',
      '.....gggggggg...',
      '.....gg.gg.gg...',
      '.....rg..g..rg..',
      '......g..g...g..',
    ],
    E: [
      '................',
      '................',
      '.....KKKKKK.....',
      '....KKKKKKKKK...',
      '...KKKKKKKKKKK..',
      '...KKKKKKKKKKK..',
      '...KKKKKKKKbbK..',
      '...KKPKKKKKKeK..',
      '..aKKKPKKKKKiKK.',
      '..aKKKKPKKKKKKKK',
      '..aKKKKKKKKgggg.',
      '...KKKKKggggggg.',
      '....KKKgggggmg..',
      '.....gggggggg...',
      '......gggggg....',
      '......gg..gg....',
      '......rg...rg...',
      '.......g....g...',
    ],
    NE: [
      '................',
      '................',
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '...KKKKKKKKKK...',
      '...KKKKKKKKKK...',
      '...KKKKKKKKKK...',
      '...KPKKKKKKKKK..',
      '..aKKPKKKKKKKKK.',
      '..aKKKPKKKKKKKa.',
      '..aKKKKKKKKKKga.',
      '...KKKKKKKKKgg..',
      '....KKKKKKKgg...',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
    N: [
      '................',
      '................',
      '.....KKKKKK.....',
      '....KKKKKKKK....',
      '...KKKKKKKKKK...',
      '...KKKKKKKKKK...',
      '...KKKKKKKKKK...',
      '...KPKKKKKKPK...',
      '..aKKPPPPPPKKa..',
      '..aKKKKKKKKKKa..',
      '..aKKKKKKKKKKa..',
      '...KKKKKKKKKK...',
      '....KKKKKKKK....',
      '.....KKKKKK.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
  // F fur, M mail, L leather, B belt (y buckle)
  body: {
    hip: 11,
    S: [
      '..FFF.....FFF...',
      '.FFFFF...FFFFF..',
      'FFFFFFLLLLFFFFF.',
      'FFFFMMMMMMMMFFFF',
      'FFFMMMMMMMMMMFFF',
      '.FFMMMMMMMMMMFF.',
      '.FFMMMMMMMMMMFF.',
      '..FMMMMMMMMMMF..',
      '...BBBBByBBBB...',
      '...MMMMMMMMMM...',
      '...BBBByBBBBB...',
      '...MMMMMMMMMM...',
      '...LLLL..LLLL...',
      '...LLL....LLL...',
    ],
    SE: [
      '..FFF.....FFFF..',
      '.FFFFF...FFFFFF.',
      'FFFFFFLLLLLFFFF.',
      'FFFFMMMMMMMMFFF.',
      'FFFMMMMMMMMMMFF.',
      'FFFMMMMMMMMMMF..',
      '.FFMMMMMMMMMMF..',
      '..FMMMMMMMMMM...',
      '...BBBBBByBBB...',
      '...MMMMMMMMMM...',
      '...BBBBByBBBB...',
      '...MMMMMMMMMM...',
      '....LLL..LLLL...',
      '....LL....LLL...',
    ],
    E: [
      '.FFFFFF.........',
      'FFFFFFFF........',
      'FFFFFFFFLL......',
      'FFFFFFFMMMM.....',
      'FFFFFFMMMMMM....',
      'FFFFFFMMMMMM....',
      '.FFFFFMMMMMM....',
      '..FFFFMMMMM.....',
      '....BBBBByB.....',
      '....MMMMMMM.....',
      '....BBBByBB.....',
      '....MMMMMMM.....',
      '.....LLLLL......',
      '.....LLL........',
    ],
    NE: [
      '...FFFFFFFFFF...',
      '..FFFFFFFFFFFF..',
      '.FFFFFFFFFFFFFF.',
      'FFFFFFFFFFFFFFF.',
      'FFFFFFFFFFFFFFF.',
      'FFFFFFFFFFFFFF..',
      '.FFFFFFFFFFFFF..',
      '..FFFFFFFFFFF...',
      '...FFFFFFFFFF...',
      '....FFFFFFFF....',
      '...BMFFFFFFMB...',
      '...MMMMMMMMMM...',
      '...LLLL..LLLL...',
      '...LLL....LLL...',
    ],
    N: [
      '...FFFFFFFFFF...',
      '..FFFFFFFFFFFF..',
      '.FFFFFFFFFFFFFF.',
      'FFFFFFFFFFFFFFFF',
      'FFFFFFFFFFFFFFFF',
      'FFFFFFFFFFFFFFFF',
      '.FFFFFFFFFFFFFF.',
      '..FFFFFFFFFFFF..',
      '...FFFFFFFFFF...',
      '....FFFFFFFF....',
      '...BMMFFFFMMB...',
      '...MMMMMMMMMM...',
      '...LLLL..LLLL...',
      '...LLL....LLL...',
    ],
  },
  legend: skin => ({
    K: { ramp: [skin[0], skin[1], skin[2], '#e8b89a'], base: 1.6 },
    g: { ramp: ['#3a3836', '#5e5c58', '#8a8782', '#b6b2aa', '#d8d4cc'], tex: 'strand', sheen: [10, 12] },
    b: { fix: '#6a5e56' }, P: { fix: '#2a1a12' }, r: { fix: '#7a8090' }, i: { fix: '#4a3a30' }, m: { fix: '#7a3a34' },
    F: { ramp: ['#2a2a2c', '#46464a', '#66666a', '#8e8e90', '#b8b8b4'], tex: 'fur' },
    M: { ramp: ['#1e1712', '#3a2c22', '#5a4636', '#7a634c'], tex: 'mail' },
    L: { ramp: ['#1e1410', '#3a281c', '#56402c', '#74583e'], tex: 'fold', fold: 2 },
    B: { ramp: ['#120c08', '#2a1c12', '#46301e'], base: 1 }, y: { fix: '#b8964a' },
    ...FACE(skin),
  }),
  skin: ['#7a4a3a', '#b07a62', '#d49c80'],
  cols: { legs: ['#14100c', '#2a2218', '#40362a'], boots: ['#140c08', '#2c1e14', '#4a3524', '#6a5038'], bootTop: 0.5, sleeve: 'M' },
  stand: 'staff',
  gear: 'staff',
  pauldrons: true,
};

// ================================================================= PELL
// The registrar. Very tall and thin, stooped: a long ink-blue coat to his ankles, buttoned to a high collar with brass,
// its pockets full of rolled papers. Grey hair combed back into a ponytail tied with black ribbon, round spectacles low on
// a long nose, two quills behind his ear. He holds a roll open against his chest; a ledger hangs at his hip on a chain.
const PELL = {
  name: 'Pell',
  build: { leg: 19, thigh: 1.6, shin: 1.4, hipW: 1.7, shoulder: 3.8, arm: 1.15, neck: 1, stoop: 1 },
  head: {
    S: [
      '................',
      '.....qq.........',
      '....qqq#####....',
      '....q#########..',
      '....##########..',
      '...###SSSSS###..',
      '...##SSSSSSS##..',
      '...##aSSSSSa##..',
      '....aoeSSeoSa...',
      '....aSoSSoSSa...',
      '....asSSaSSsa...',
      '.....asSSSSa....',
      '.....asmmSsa....',
      '......asSsa.....',
      '.......aSa......',
    ],
    SE: [
      '................',
      '...qq...........',
      '...qqq#####.....',
      '....##########..',
      '...###########..',
      '...####SSSSS##..',
      '..R###SSSSSSS#..',
      '..RR##aSSSSSSS..',
      '...R#aSoeSSoeS..',
      '.....aSSoSSSoS..',
      '.....asSSSSaSS..',
      '......asSSSSS...',
      '......asSmmSa...',
      '.......asSSa....',
      '........aSa.....',
    ],
    E: [
      '................',
      '..qq............',
      '..qqq#####......',
      '...#########....',
      '..###########...',
      '..#########SS...',
      '.R########SSSS..',
      'RRR######aSSSS..',
      '.RR#####aSoeoS..',
      '..R####aSSSSSSS.',
      '...R###asSSSSaS.',
      '....##.aasSSSS..',
      '........asSSm...',
      '.........asSa...',
      '..........aa....',
    ],
    NE: [
      '................',
      '..........qq....',
      '......#####qqq..',
      '....#########q..',
      '...###########..',
      '...###########..',
      '...###########..',
      '...######RR###a.',
      '...######RR###S.',
      '....#####RR##aS.',
      '.........R##aS..',
      '.........R.aS...',
      '.........R..a...',
      '................',
      '................',
    ],
    N: [
      '................',
      '................',
      '.....######.....',
      '....########qq..',
      '...##########qq.',
      '...##########q..',
      '...##########...',
      '...####RR####...',
      '...####RR####...',
      '....###RR###....',
      '.......RR.......',
      '.......#R.......',
      '.......##.......',
      '.......#........',
      '................',
    ],
  },
  // C coat, U its brass buttons, p a pocket with a roll in it, n the collar's shirt
  body: {
    hip: 9,
    S: [
      '....CCnCC.....',
      '...CCCnCCC....',
      '..CCCCUCCCC...',
      '..CCCCCCCCC...',
      '..CCCCUCCCC...',
      '..CCCCCCCCC...',
      '..CppCUCppC...',
      '..CppCCCppC...',
      '..CCCCUCCCC...',
      '..CCCCCCCCC...',
      '..CCCCUCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCC.CCCC...',
      '..CCCC.CCCC...',
      '..CCC...CCC...',
      '..CCC...CCC...',
      '..CC.....CC...',
    ],
    SE: [
      '.....CCnC.....',
      '....CCCCnC....',
      '...CCCCCUCC...',
      '...CCCCCCCC...',
      '...CCCCCUCC...',
      '...CCCCCCCC...',
      '...CpCCCUpp...',
      '...CpCCCCpp...',
      '...CCCCCUCC...',
      '...CCCCCCCC...',
      '...CCCCCUCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCC.CC...',
      '...CCCCC.CC...',
      '...CCCC...C...',
      '...CCCC...C...',
      '...CCC........',
    ],
    E: [
      '......CCn.....',
      '.....CCCC.....',
      '.....CCCCU....',
      '.....CCCCC....',
      '.....CCCCU....',
      '.....CCCCC....',
      '.....CCCpp....',
      '.....CCCpp....',
      '.....CCCCU....',
      '.....CCCCC....',
      '....CCCCCC....',
      '....CCCCCC....',
      '....CCCCCC....',
      '....CCCCCC....',
      '...CCCCCCC....',
      '...CCCCC.C....',
      '...CCCC.......',
      '...CCC........',
    ],
    NE: [
      '.....CCCC.....',
      '....CCCCCC....',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCCCCCC...',
      '...CCCC.CCCC..',
      '...CCCC.CCCC..',
      '...CCC...CCC..',
      '...CCC...CCC..',
      '...CC.....CC..',
    ],
    N: [
      '....CCCCC.....',
      '...CCCCCCC....',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCCCCCCC...',
      '..CCCC.CCCC...',
      '..CCCC.CCCC...',
      '..CCC...CCC...',
      '..CCC...CCC...',
      '..CC.....CC...',
    ],
  },
  legend: skin => ({
    '#': { ramp: ['#46464e', '#6e6e78', '#9a9aa4', '#c4c4cc', '#e8e8ee'], tex: 'strand', sheen: [2, 4] },
    R: { ramp: ['#08080c', '#18181e', '#2a2a32'], base: 1 }, q: { ramp: ['#5a4a3a', '#a89478', '#e0d4bc'], tex: 'strand' },
    o: { fix: '#c8ccd4' },
    C: { ramp: ['#0a1020', '#14203c', '#203258', '#30487a', '#4a669c'], tex: 'fold', fold: 3 },
    U: { fix: '#c8a050' }, p: { ramp: ['#8a7a5a', '#c8b890', '#eee2c2'], base: 1.4 }, n: { fix: '#d8d0c0' },
    ...FACE(skin, { m: { fix: '#8a5a54' } }),
  }),
  skin: ['#7a5a4e', '#b8967e', '#dcc0a6'],
  cols: { legs: ['#0e0e14', '#1c1c24', '#2c2c36'], boots: ['#0c0808', '#201816', '#3a2c26', '#5a4638'], bootTop: 0.3, sleeve: 'C' },
  stand: 'scroll',
  gear: 'ledger',
};
for (const v of ['S', 'SE', 'E', 'NE', 'N']) PELL.body[v] = longer(PELL.body[v], 12, 6);     // the coat to his ankles

// ================================================================= DAGNY
// The smith. Short and broad as an anvil, low and square. A thick copper braid wound round her head like a crown, smoked
// goggles pushed up on it. A rust-red shirt with the sleeves rolled past the elbow, a heavy scorched apron with pockets,
// its straps crossed on her back, olive trousers and heavy boots. She carries her long-handled hammer across her shoulders.
const DAGNY = {
  name: 'Dagny',
  build: { leg: 11, thigh: 2.5, shin: 2.2, hipW: 2.5, shoulder: 5.4, arm: 1.85, neck: 0 },
  head: {
    S: [
      '................',
      '.....#####......',
      '...#########....',
      '..###########...',
      '..#GGGGGGGGG#...',
      '..GgGGgGGgGGG...',
      '..#GGGGGGGGG#...',
      '..##SSSSSSS##...',
      '..#aSeSSSeSa#...',
      '...asiSSSiSa....',
      '...asSSaSSSa....',
      '...aSSSSSSSa....',
      '...aSSmmmSSa....',
      '....asSSSsa.....',
      '.....aaaaa......',
    ],
    SE: [
      '................',
      '.....#####......',
      '...#########....',
      '..###########...',
      '..##GGGGGGGGG...',
      '..##GgGGgGGgG...',
      '..##GGGGGGGGG...',
      '..##aSSSSSSSS...',
      '..##aSSeSSSeS...',
      '...#asSiSSSiS...',
      '....asSSSSaSS...',
      '....aSSSSSSSa...',
      '....aSSSmmSSa...',
      '.....asSSSSa....',
      '......aaaaa.....',
    ],
    E: [
      '................',
      '....#####.......',
      '..#########.....',
      '.###########....',
      '.#####GGGGGG....',
      '.#####GgGGgG....',
      '.######GGGGG....',
      '.######aSSSSS...',
      '.######aSSSeS...',
      '..#####asSSiSS..',
      '...####asSSSSSS.',
      '....###aSSSSSa..',
      '.....##aSSSmm...',
      '.......asSSa....',
      '........aaa.....',
    ],
    NE: [
      '................',
      '.....#####......',
      '...#########....',
      '..###########...',
      '..###########...',
      '..#######GGGGG..',
      '..########GGGG..',
      '..###########a..',
      '..##########aS..',
      '...#########aS..',
      '....#######as...',
      '.....#####a.....',
      '......aaaa......',
      '................',
      '................',
    ],
    N: [
      '................',
      '.....#####......',
      '...#########....',
      '..###########...',
      '..###########...',
      '..###########...',
      '..###########...',
      '..###########...',
      '..###########...',
      '...#########....',
      '....#######.....',
      '.....#####......',
      '......aaa.......',
      '................',
      '................',
    ],
  },
  // H shirt, A apron (o a pocket), Y apron straps on her back, B belt, y buckle, w the gloves tucked in her belt
  body: {
    hip: 9,
    S: [
      '.....HHHH.......',
      '..HHHAHHAHHH....',
      '.HHHHAHHAHHHH...',
      '.HHHHAAAAHHHH...',
      '.HHHAAAAAAHHH...',
      '..HHAAAAAAHH....',
      '..HHAAAAAAHH....',
      '...HAoAAoAH.....',
      '...BAAAAAABy....',
      '...BAAAAAAB.....',
      '...wAoAAoAw.....',
      '....AAAAAA......',
      '....AAAAAA......',
      '....A.AA.A......',
    ],
    SE: [
      '.....HHHH.......',
      '...HHHHAHHA.....',
      '..HHHHHAHHAHH...',
      '..HHHHHAAAAHH...',
      '..HHHHAAAAAAH...',
      '...HHHAAAAAAH...',
      '...HHHAAAAAA....',
      '....HHAoAAoA....',
      '....BBAAAAAAy...',
      '....BBAAAAAA....',
      '....w.AoAAoA....',
      '......AAAAAA....',
      '......AAAAAA....',
      '......A.AA.A....',
    ],
    E: [
      '......HHH.......',
      '.....HHHHA......',
      '....HHHHHAA.....',
      '....HHHHHAA.....',
      '....HHHHHAA.....',
      '....HHHHAAA.....',
      '....HHHHAAA.....',
      '.....HHHAoA.....',
      '.....BBBAAAy....',
      '.....BBBAAA.....',
      '.....w.AAoA.....',
      '.......AAAA.....',
      '.......AAAA.....',
      '........AAA.....',
    ],
    NE: [
      '.....HHHH.......',
      '...HHHHHHHH.....',
      '..HHYHHHHYHH....',
      '..HHHYHHYHHH....',
      '..HHHHYYHHHH....',
      '...HHHYYHHH.....',
      '...HHYHHYHH.....',
      '....YHHHHY......',
      '...BBBBBBBBy....',
      '...BBBBBBBB.....',
      '...w.......w....',
      '................',
      '................',
      '................',
    ],
    N: [
      '.....HHHH.......',
      '...HHHHHHHH.....',
      '..HHYHHHHYHH....',
      '..HHHYHHYHHH....',
      '..HHHHYYHHHH....',
      '...HHHYYHHH.....',
      '...HHYHHYHH.....',
      '....YHHHHY......',
      '...BBBBBBBB.....',
      '...BBBBBBBB.....',
      '...w......w.....',
      '................',
      '................',
      '................',
    ],
  },
  legend: skin => ({
    '#': { ramp: ['#3a1408', '#6e2a12', '#a4481e', '#d0723a', '#f0a468'], tex: 'braid' },
    G: { ramp: ['#1a1a20', '#34343e', '#56586a', '#8a90a8'], base: 1.6 }, g: { fix: '#c8d4e8' },
    H: { ramp: ['#3a0e0a', '#6a1e14', '#943222', '#b84a32'], tex: 'fold', fold: 2 },
    A: { ramp: ['#1c120c', '#34221a', '#4e3626', '#6a4c34', '#86643e'], tex: 'fold', fold: 0 },
    o: { ramp: ['#24160e', '#3c2a1c', '#56402c'], base: 1 },
    Y: { ramp: ['#1c120c', '#34221a', '#4e3626'], base: 1.4 },
    B: { ramp: ['#100a06', '#24180e', '#3a2818'], base: 1 }, y: { fix: '#a88a4a' }, w: { fix: '#5a4430' },
    ...FACE(skin, { i: { fix: '#4a6a88' }, m: { fix: '#9a5a50' } }),
  }),
  skin: ['#8a5442', '#c4886a', '#e6b08e'],
  cols: { legs: ['#1a1a0e', '#33331c', '#4e4c2c'], boots: ['#120c08', '#2a1c12', '#46301e', '#644630'], bootTop: 0.45, sleeve: 'H', forearm: true },
  stand: 'hammer',
  gear: 'hammer',
};

// ================================================================= the hand-toned people (chosen 2026-12-04)
// The user compared these with the versions above and chose them ("detailed is better"): each view is toned by hand,
// pixel by pixel, the way the hunter's torso and head are, rather than lit by paintShape. Standing, the arms and hands
// are part of the drawing (letters of their own, `arms`), so shoulders, elbows, hands, belts and hems all read.
// Running, those letters are taken out of the drawing (runTorso fills what they covered from the body around them)
// and the arms swing in code. Legs keep their code, with knees, boot cuffs and soles. What a hand holds (a staff, a
// hammer) is placed by `prop` in the drawing's own pixels, so it mirrors with it. Brannoch is stern: no smile.
const fixedLegend = cols => Object.fromEntries(Object.entries(cols).map(([k, v]) => [k, { fix: v }]));
const shiftR = (rows, n) => rows.map(r => ('.'.repeat(n) + r).slice(0, r.length));
// A drawing with its arms taken out: arm pixels inside the body's outline take the nearest body pixel above or below
function runTorso(rows, arms) {
  const H = rows.length, isArm = ch => arms.includes(ch), isBody = ch => ch && ch !== '.' && !isArm(ch);
  const span = rows.map(r => { let lo = 99, hi = -1; [...r].forEach((ch, x) => { if (isBody(ch)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }); return [lo, hi]; });
  return rows.map((r, y) => {
    let lo = 99, hi = -1;
    for (let k = Math.max(0, y - 2); k <= Math.min(H - 1, y + 2); k++) { lo = Math.min(lo, span[k][0]); hi = Math.max(hi, span[k][1]); }
    return [...r].map((ch, x) => {
      if (!isArm(ch)) return ch;
      if (x < lo || x > hi) return '.';
      for (let d = 1; d < H; d++) for (const yy of [y - d, y + d]) if (yy >= 0 && yy < H && isBody(rows[yy][x])) return rows[yy][x];
      return '.';
    }).join('');
  });
}

// ---------------------------------------------------------------- Quill
const QUILL_HAND = {
  hip: 9,
  arms: 'oOWABH',
  cols: {
    1: '#0a0b14', 2: '#181b2c', 3: '#2a3050', 4: '#4a5888', x: '#14605c', X: '#3cb0a8',
    a: '#8a5a4a', s: '#c8927a', S: '#ecc6a8', b: '#1a1622', w: '#3c8a80', e: '#120e16', n: '#b07c68', m: '#a85a5c',
    A: '#8a5a4a', B: '#c8927a', H: '#ecc6a8',
    q: '#1a120c', r: '#2e2016', t: '#46321f', v: '#644a30', y: '#a08060',
    c: '#0a0a10', C: '#181a26', D: '#2c3044', o: '#3a2e26', O: '#6a5848', W: '#9a8670',
    g: '#0c3c3a', G: '#1a7472', Y: '#3cb0a8',
  },
  views: {
    S: {
      head: [
        '................',
        '......1121......',
        '....11233211....',
        '...1233444321...',
        '..123344444321..',
        '..x123344443321.',
        '.xX1SSS234433211',
        '.xX1bbSS2343321.',
        '.xX1weSSS233321.',
        '.xX1sSSnS23321..',
        '.xX1asSSSs2321..',
        '..X1asSmmSa21...',
        '..x1.asSSa.21...',
        '..x...aSSa..1...',
        '......aSa.......',
      ],
      body: [
        '......qtasSatq....',
        '...cCDCqrvvvrqBHB.',
        '..cCDCCqrtvvtrqBHA',
        '..cCCDCqrtvtrqABHA',
        '..cooOWOWOWOWOBHBA',
        '..cCoooOoooOooABHA',
        '..cBHWOWOWOWOWOOo.',
        '...ABooooOoooooo..',
        '....qrtvyvtrq.....',
        '..gYYgGGGGGGGGg...',
        '..gYgqrtv.vtrq....',
        '..gG.qrt...trq....',
        '..Yg..qr....rq....',
        '...g..............',
      ],
    },
    SE: {
      head: [
        '................',
        '.....11221......',
        '...112333211....',
        '..12334443321...',
        '.x1233444443321.',
        'xX12334444433321',
        'xX123SSSS2344321',
        'xX12bbSSS23443 2.'.replace(' ', ''),
        'xX1aSweSSSS2332.',
        'xX1asSSSSnSS232.',
        '.X1asSSSSnnSS21.',
        '.x1.asSSSmmSa1..',
        '.x1..asSSSSa....',
        '..1...aasSa.....',
        '.......aSa......',
      ],
      body: [
        '.......qtSsatq....',
        '...cCDCCqrvvrqBH..',
        '..cCDDCCqrtvtrqBA.',
        '..cCCDCCqrtvtrqBA.',
        '..ccoOWOWOWOWOBHA.',
        '..cCooooOoooooAB..',
        '..cBHWOWOWOWOOo...',
        '...ABoooooOooo....',
        '.....qrtvyvtrq....',
        '...gYYgGGGGGGGg...',
        '...gYgqrtv.vtrq...',
        '...gG.qrt..trq....',
        '...Yg..qr...rq....',
        '....g.............',
      ],
    },
    E: {
      head: [
        '................',
        '.....11221......',
        '...1123333211...',
        '..123344443321..',
        '.12334444443321.',
        '.123344444xX32..',
        '.1233444xXX33SS.',
        '.123344xXX32bSS.',
        '.12334xXX2asSeS.',
        '.1233xXX12asSSSS',
        '.123xXX1.asSSnS.',
        '..12xX1..asSm...',
        '..12x1...aasS...',
        '...1x.....aS....',
        '..........a.....',
      ],
      body: [
        '......qtSa......',
        '.....cCDCqrv....',
        '....cCDDCCrtv...',
        '....cCDCCCqrtv..',
        '....cCCDCCqrtv..',
        '....qcCCAoOWOWH.',
        '....qrcABooooOB.',
        '.....qrABtvtq...',
        '.....qrtvyvq....',
        '.....gGGGGYg....',
        '....gYgrtvtq....',
        '....gGqrt.tq....',
        '....Yg.qr..q....',
        '.....g..........',
      ],
    },
    NE: {
      head: [
        '................',
        '......11211.....',
        '....11233211....',
        '...1233443321...',
        '..123444443321..',
        '.12344444433321.',
        '.12344444333xX1.',
        '1233444433332xX1',
        '1233343333322xXs',
        '123333333322xXaS',
        '.12333332222xXa.',
        '.1222222221xXa..',
        '..1112221111x...',
        '...1.11.1.1.....',
        '................',
      ],
      body: [
        '......qrqq......',
        '....BAqrtvrqcC..',
        '...BHAqrtvtrqcCD',
        '...BHAqrtvvtrcCD',
        '...BAqrtvvtrqcCD',
        '...AOqrtvvtrqcC.',
        '...oOqrtvtrrqc..',
        '....qrtvvtrq....',
        '....qrtvtrrq....',
        '...gGGGGGGGYg...',
        '....qrtv.trqgY..',
        '....qrt..trqGg..',
        '.....qr...rqgY..',
        '.............g..',
      ],
    },
    N: {
      head: [
        '................',
        '......11211.....',
        '....11233211....',
        '...1234443321...',
        '..123444443321..',
        '.12344444433221.',
        '.1234444433322xX',
        '1233444433332xX1',
        '1233343333322xX1',
        '123333333322xXX1',
        '.12333332222xX1.',
        '.122222222211x1.',
        '..1112221111x1..',
        '...1.1aa.11.....',
        '......aa........',
      ],
      body: [
        '......qrrq......',
        '...BAqrtvvrqcCD.',
        '..BHAqrtvvtrqcCD',
        '..BHAqrtvvtrqcCD',
        '..BAqrtvvvtrqcCD',
        '..AOqrtvvtrrqcC.',
        '..oOqrtvtrrqqc..',
        '....qrtvvtrq....',
        '....qrtvtrrq....',
        '...gGGGGGGGYg...',
        '...qrtv..trqgY..',
        '...qrt....rqGg..',
        '....qr....rqgY..',
        '.............g..',
      ],
    },
  },
};

// ---------------------------------------------------------------- Brannoch
const BRANNOCH_HEAD_S = [
  '................',
  '................',
  '.....sSSShps....',
  '....sShhSpSs....',
  '...sShSSpSSsa...',
  '...sSSSpSSSsa...',
  '..asSSpSSSSsaa..',
  '..asPPPSSSbbsa..',
  '.aasPPPSSSewsaa.',
  '.asSPPPSnSSSsSa.',
  '..a3344554433a..',
  '.23445mmm544432.',
  '.23444554544432.',
  '..234434434432..',
  '..234332233432..',
  '...343.22.343...',
  '...rr.....rr....',
  '...32.....23....',
];
const BRANNOCH_HAND = {
  hip: 11,
  arms: 'jkKWlfgG',
  cols: {
    a: '#7a4a3a', s: '#b07a62', S: '#d49c80', h: '#ecc0a0', n: '#8a5644', e: '#1a1214', w: '#c8b8a8',
    1: '#3a3836', 2: '#5e5c58', 3: '#8a8782', 4: '#b6b2aa', 5: '#d8d4cc', m: '#4a3430', b: '#8a8782',
    P: '#2a1a12', p: '#3a2618', r: '#8a90a0',
    u: '#2a2a2c', U: '#46464a', V: '#66666a', X: '#8e8e90', Z: '#b8b8b4', i: '#2a2e38', I: '#5a606e',
    M: '#3a2c22', N: '#5a4636', O: '#7a634c', Q: '#56402c', L: '#3a281c', R: '#1e1410', B: '#2a1c12', y: '#b8964a',
    j: '#3a2c22', k: '#5a4636', K: '#7a634c', W: '#56402c', l: '#3a281c', f: '#7a4a3a', g: '#b07a62', G: '#d49c80',
  },
  views: {
    S: {
      prop: { grip: [1, 6] },
      head: BRANNOCH_HEAD_S,
      body: [
        '...UVXVU....UVXVU...',
        '.uUVXZXVU..UVXZXVUu.',
        'uUVXZXVUVNNVUVXZXVUu',
        'iUVXXVUUNONMUUVXXVUi',
        'IiUVVUuMNONMNuUVVUiI',
        'kjiuUMNONMNONMNUuijk',
        'fGgRNONMNONMNONMRkjk',
        'gGfRMNONMNONMNONRkjk',
        '.jRBBBBBBByBBBBBRWlj',
        '..RMNONMNONMNONMRWlj',
        '...BBByBBBBBBBBB.Wlj',
        '...MNONMNONMNONM.gGf',
        '...QLLQLLR.RLLQLLQ..',
        '...QLLQLR...RLQLLQ..',
      ],
    },
    SE: {
      prop: { grip: [1, 6] },
      head: [
        '................',
        '................',
        '......sSShps....',
        '.....sShhSpSs...',
        '....sShSSpSSsa..',
        '....sSSSpSSSSa..',
        '...asSSpSSSSSa..',
        '...asPPPSSSbba..',
        '..aasPPPSSSews..',
        '..asSPPPSSnSSs..',
        '...a3344554433..',
        '..23445mmm5443..',
        '..2344455454432.',
        '...23443443432..',
        '...234332233432.',
        '....343.22.343..',
        '....rr.....rr...',
        '....32.....23...',
      ],
      body: [
        '..UVXVU.....UVXU....',
        '.uUVXZXVU..UVXZVU...',
        'uUVXZXVUVNNVUVXZXU..',
        'iUVXXVUUNONMUUVXVUi.',
        'IiUVVUuMNONMNuUVUiI.',
        'kjiuUMNONMNONMNUijk.',
        'fGgRNONMNONMNONRkjk.',
        'gGfRMNONMNONMNORkjk.',
        '.jRBBBBBBByBBBBRWlj.',
        '..RMNONMNONMNONRWlj.',
        '...BBBByBBBBBBB.Wlj.',
        '...MNONMNONMNOM.gGf.',
        '...QLLQLR.RLLQLQ....',
        '...QLLQR...RLQLQ....',
      ],
    },
    E: {
      prop: { grip: [16, 6] },
      head: [
        '................',
        '................',
        '.....sSShSs.....',
        '....sShhSSSs....',
        '...sShSSSSSSs...',
        '..asSSSSSSSSSs..',
        '..asSSSSSSSSSSS.',
        '..apppppppPPPS..',
        '..asSaasSSPPPSS.',
        '..asSaasSSSSPSSS',
        '..asSSsS3344nSS.',
        '...asS2344555m..',
        '....a2344555443.',
        '.....234454432..',
        '......2343432...',
        '......343.343...',
        '......rr..rr....',
        '......32..32....',
      ],
      body: shiftR([
        '...UVXXVU...........',
        '..uUVXZXVU..........',
        '.uUVXZXXVUVN........',
        '.uUVXXXVUUNON.......',
        'uUVXXVVUiINOMN......',
        'uUVVVUUiIkjNOMN.....',
        '.uUUUUuMkjkWlfGg....',
        '..uUUuMNjkWlWgGf....',
        '....RBBBBByBB.......',
        '....RMNONMNONR......',
        '....BBBByBBBB.......',
        '....MNONMNONM.......',
        '....QLLQLLQL........',
        '.....QLLQLR.........',
      ], 2),
    },
    NE: {
      prop: { grip: [18, 6] },
      head: [
        '................',
        '................',
        '.....sSShSs.....',
        '....sShhSSSs....',
        '...sShSSSSSSs...',
        '..asSSSSSSSSSs..',
        '..asSSSSSSSSSsa.',
        '..asSSSSSSSSSpa.',
        '..asSSSSSSSSaasa',
        '..asSSSSSSSSaas3',
        '..asSSSSSSSSs343',
        '...asSSSSSSs343.',
        '....aasSSsa343..',
        '......aaaa..32..',
        '................',
        '................',
        '................',
        '................',
      ],
      body: shiftR([
        '....UVXXXVU.........',
        '..uUVXZZXXVUu.......',
        '.uUVXZXXXXVVUu......',
        'uUVXZXXXXXVVUUu.....',
        'uUVXXXXXXVVUUUUI....',
        'iUVVXXXXVVUUUUuIk...',
        'IuUVVVVVVUUUUuujkgG.',
        'jkuUUUUUUUUUuuRjfGg.',
        'jk.uUUUUUUUUu.RBk...',
        'gG..RMNONMNOMRB.....',
        'fg..BBBBBBBBBB......',
        '....MNONMNONMN......',
        '....QLLQLLQLLQ......',
        '....QLLQR..RLQ......',
      ], 1),
    },
    N: {
      prop: { grip: [19, 6] },
      head: [
        '................',
        '................',
        '.....sSShSs.....',
        '....sShhSSSs....',
        '...sShSSSSSSs...',
        '..asSSSSSSSSSs..',
        '..asSSSSSSSSSsa.',
        '..asSSSSSSSSSsa.',
        '.aasSSSSSSSSsaa.',
        '.asSSSSSSSSSSsa.',
        '..asSSSSSSSSsa..',
        '...asSSSSSSsa...',
        '....aasSSsaa....',
        '.3....aaaa....3.',
        '................',
        '................',
        '................',
        '................',
      ],
      body: shiftR([
        '...UVXXXXXVU........',
        '.uUVXZZZXXXVUu......',
        'uUVXZXXXXXXVVUu.....',
        'uUVXZXXXXXXXVUUu....',
        'iuUVXXXXXXXVVUUui...',
        'IiUVVXXXXXVVUUUuiI..',
        'kjuUVVVVVVVUUUuujk..',
        'kjuuUUUUUUUUUuuujk..',
        'jk.uuUUUUUUUuu..kj..',
        'Wl..RMNONMNONR......',
        'gG..BBBBBBBBBB......',
        'fg..MNONMNONMN......',
        '....QLLQLLQLLQ......',
        '....QLLQR..RLQ......',
      ], 1),
    },
  },
};

// ---------------------------------------------------------------- Pell
const PELL_HAND = {
  hip: 9,
  arms: 'GHINfgjpPk',
  cols: {
    1: '#5a5a64', 2: '#8a8a94', 3: '#b4b4be', 4: '#dcdce4', q: '#e0d4bc', Q: '#a89478', R: '#18181e',
    a: '#7a5a4e', s: '#b8967e', S: '#dcc0a6', h: '#f0dcc8', n: '#9a7a66', m: '#8a5a54', b: '#9a9aa4', e: '#1a1418', o: '#c8a050',
    c: '#0a1020', C: '#14203c', D: '#203258', E: '#30487a', u: '#8a6828', U: '#c8a050', w: '#d8d0c0',
    G: '#14203c', H: '#30487a', I: '#203258', N: '#a8a090', f: '#7a5a4e', g: '#b8967e', j: '#dcc0a6',
    p: '#a89470', P: '#eee2c2', k: '#5a4a3a', x: '#a89470', X: '#eee2c2',
  },
  views: {
    S: {
      head: [
        '................',
        '...q............',
        '...qQ.12221.....',
        '...Qq1233321....',
        '...Q123444321...',
        '...12SShSSS21...',
        '...1sSSSSSSs1...',
        '...1bbSSSbbs1...',
        '..asoeoSoeosa...',
        '..asSoSnSoSsa...',
        '...asSSnSSsa....',
        '...asSSnnSsa....',
        '....asmmmsa.....',
        '....asSSSsa.....',
        '.....asSsa......',
      ],
      body: longer([
        '.....CDwwDC.....',
        '...CDEDwwDEDC...',
        '..HCDEDCuDEDCI..',
        '.HIGcPPPPPPcGIG.',
        '.HIgjPkkkkPjgIG.',
        '.HIfjpPPPPpjfIG.',
        '.HINcpkkkkpcNIG.',
        '.GHCDEDCCDEDCHG.',
        '..GCDEDUUDEDCG..',
        '..CDEDUDDUDEDC..',
        '..CxXEDCCDEXxC..',
        '..CxXEDUUDEXxC..',
        '..CDEDDCCDDEDC..',
        '..CDEDc..cDEDC..',
        '..CDEc....cEDC..',
        '..CDc......cDC..',
      ], 12, 6),
    },
    SE: {
      head: [
        '................',
        '..q.............',
        '..qQ.12221......',
        '..Qq12333321....',
        '..Q1234444321...',
        '..123SSShSS21...',
        '.R12sSSSSSSSs1..',
        '.R1asbbSSSbbS1..',
        '..1asoeoSoeoS...',
        '..1asSoSSnoSS...',
        '...asSSSSnnS....',
        '...asSSSSnSS....',
        '....asSmmmsa....',
        '.....asSSSsa....',
        '......asSsa.....',
      ],
      body: longer([
        '......CDwwC.....',
        '....CDEDwwDEC...',
        '...HCDEDCuDECI..',
        '..HIGcPPPPPPcI..',
        '..HIgjPkkkkPjI..',
        '..HIfjpPPPPpjI..',
        '..HINcpkkkkpcN..',
        '..GHCDEDCCDEDCI.',
        '...GCDEDUUDEDC..',
        '...CDEDUDDUDEC..',
        '...CxXEDCCDExC..',
        '...CxXEDUUDExC..',
        '...CDEDDCCDDEC..',
        '...CDEDc..cDEC..',
        '...CDEc...cEC...',
        '...CDc.....cC...',
      ], 12, 6),
    },
    E: {
      head: [
        '................',
        '.....qq.........',
        '.....qQ12221....',
        '....1Qq2333 21..'.replace(' ', '').padEnd(16, '.'),
        '...123Q4443321..',
        '..1233444433SS..',
        '.R12333333SSSS..',
        'RRR1223333bSS...',
        '.RR12aasSaoeS...',
        '..R12asSSSoSSSS.',
        '...R1asSSSSSSnS.'.slice(0, 16),
        '...R..asSSSSn...',
        '...R...asSmm....',
        '........asSS....',
        '.........aS.....',
      ],
      body: longer([
        '......CCw.......',
        '.....CDEw.......',
        '.....CDHIDU.....',
        '.....CDHIDcPP...',
        '.....CDHIgjkP...',
        '.....CDHNfjPP...',
        '.....CDGHDUpP...',
        '.....CDDEDCC....',
        '.....CDEDDU.....',
        '.....CDEDDC.....',
        '....CDEDxX......',
        '....CDEDxX......',
        '....CDEDDC......',
        '...CDEDDCC......',
        '...CDEDC.C......',
        '..CDEc..........',
      ], 12, 6),
    },
    NE: {
      head: [
        '................',
        '...........q....',
        '......12221Qq...',
        '....1233332qQ...',
        '...12344443321..',
        '..1234444433321.',
        '..1234444333321.',
        '..123444333332a.',
        '..123333R33321sa',
        '...12333R3221aS.',
        '....12R2211.aS..',
        '......R....aS...',
        '......2.....a...',
        '......1.........',
        '................',
      ],
      body: shiftR(longer([
        '.....CDDC.......',
        '....CDEEDC......',
        '...HCDEEDCI.....',
        '..HICDEEDCCI....',
        '..HICDEEDCCIG...',
        '..HICDEEDCCIG...',
        '..GHCDEEDCCI....',
        '...CDEEDCCC.....',
        '...CDEEDCCC.....',
        '...CDEEDDCC.....',
        '...CDEEDDCC.....',
        '...CDEEDDCC.....',
        '...CDEEDDCC.....',
        '...CDEE.DCC.....',
        '...CDE...CC.....',
        '...CD.....C.....',
      ], 12, 6), 1),
    },
    N: {
      head: [
        '................',
        '................',
        '.....122221.....',
        '....12333321qQ..',
        '...1234444321Qq.',
        '..123444444321q.',
        '..12344444433321',
        '..1233444433321.',
        '..a123333R3321a.',
        '..as12333R3221sa',
        '...a.122R221.a..',
        '.......R2.......',
        '.......21.......',
        '.......1........',
        '................',
      ],
      body: longer([
        '.....CDDDC......',
        '...CDEEEEDC.....',
        '..HCDEEEEDCI....',
        '.HICDEEEEDCCIG..',
        '.HICDEEEEDCCIG..',
        '.HICDEEEEDCCIG..',
        '.GHCDEEEEDCCIG..',
        '...CDEEEEDCC....',
        '...CDEEEEDCC....',
        '...CuDEEDDuC....',
        '...CDEEEDDCC....',
        '...CDEEEDDCC....',
        '...CDEEEDDCC....',
        '...CDEE.DDCC....',
        '...CDE...DCC....',
        '...CD.....CC....',
      ], 12, 6),
    },
  },
};

// ---------------------------------------------------------------- Dagny
const DAGNY_HAND = {
  hip: 9,
  arms: 'cCDEfghZ',
  cols: {
    1: '#3a1408', 2: '#6e2a12', 3: '#a4481e', 4: '#d0723a', 5: '#f0a468',
    k: '#2a2226', G: '#56586a', g: '#c8d4e8',
    a: '#8a5442', s: '#c4886a', S: '#e6b08e', z: '#7a4a3c', b: '#8a3a1a', i: '#4a6a88', e: '#141018', n: '#a87058', m: '#9a5a50',
    r: '#3a0e0a', R: '#6a1e14', T: '#943222', U: '#b84a32',
    c: '#3a0e0a', C: '#6a1e14', D: '#943222', E: '#b84a32', f: '#8a5442', h: '#e6b08e', Z: '#7a4a3c',
    q: '#1c120c', Q: '#34221a', V: '#4e3626', W: '#6a4c34', X: '#86643e', Y: '#2a1c14', y: '#a88a4a',
    B: '#24180e', w: '#5a4430', O: '#7a6040',
  },
  views: {
    S: {
      prop: { grip: [5, 1], head: [-3, -1.5] },
      head: [
        '................',
        '....2345432.....',
        '..23452345432...',
        '.23452345234532.',
        '.3kGgGkkGgGk43..',
        '.2kGGGkSkGGGk2..',
        '.23sSSSSSSSSs32.',
        '.2asbbSSSbbSsa2.',
        '..asieSSSieSsa..',
        '..asSSSnSSSSsa..',
        '..aszSSnnSSSsa..',
        '..asSSSSSSSSsa..',
        '..aasSmmmmSsaa..',
        '...aasSSSSsaa...',
        '.....aaaaaa.....',
      ],
      body: [
        '....TUTr..rTUT....',
        '..CDEghTYWWYTUTr..',
        '.CDEDfhRYXWWYRTDEC',
        '.CDEghrQVXWWVQrDEC',
        '.CDghrQVWXWWWVQrDC',
        '.CEhrQVWyWWyWVQrDC',
        '..CDrQVWWWWWWVQrDE',
        '....qQVWQWWQWVQrDE',
        '...BqQVWWWWWWVQBgh',
        '..wBqQVWWWWWWVQBZh',
        '..wOqQVQQWWQQVQ.gh',
        '...w.QVWWWWWWVQ.gf',
        '.....QVWWWWWWVQ...',
        '.....qQVWWWWVQq...',
        '.....qQQ.QQ.QQq...',
      ],
    },
    SE: {
      prop: { grip: [6, 1], head: [-2, -1.5] },
      head: [
        '................',
        '....2345432.....',
        '..234523454321..',
        '.23452345234532.',
        '.32kGgGkkGgGk3..',
        '.23kGGGkSkGGk...',
        '.234sSSSSSSSs...',
        '.23asbbSSbbSs...',
        '.32asieSSieSS...',
        '..2asSSSSSnSS...',
        '..2azSSSSnnS....',
        '...asSSSSSSs....',
        '...aasSmmmSa....',
        '....aasSSSa.....',
        '......aaaa......',
      ],
      body: [
        '.....TUTr.rTUT....',
        '...CDEghTYWWYTUr..',
        '..CDEDfhRYXWWYRTD.',
        '..CDEghrQVXWWVQrD.',
        '..CDghrQVWXWWVQrD.',
        '..CEhrQVWyWWyVQrE.',
        '...CDrQVWWWWWVQrE.',
        '.....qQVWQWWQVQrD.',
        '....BqQVWWWWWVQBg.',
        '...wBqQVWWWWWVQBh.',
        '...wOqQVQQWQQVQ.g.',
        '....w.QVWWWWWVQ.f.',
        '......QVWWWWWVQ...',
        '......qQVWWWVQq...',
        '......qQQ.QQ.Qq...',
      ],
    },
    E: {
      prop: { grip: [12, 2], head: [1, -3] },
      head: [
        '................',
        '...2345432......',
        '.23452345432....',
        '2345234523453...',
        '34523452kGgGk...',
        '2345234kGGGkS...',
        '32345234sSSSSS..',
        '2345234asSbSSS..',
        '.3452aassSSieS..',
        '..345asSSSSSSSS.',
        '...23asSSSSSn...',
        '....2asSSSSSS...',
        '.....aasSSSmm...',
        '......aasSSSa...',
        '........aaaa....',
      ],
      body: [
        '.......TUTr.......',
        '......rTCDEUr.....',
        '......rTCDEDYgh...',
        '......rTCDEgfVW...',
        '......rTCDghQVW...',
        '......rTCEhVWyW...',
        '......rTCDrQVWX...',
        '.......rTUrQVWX...',
        '.......BBBBBVWX...',
        '......wBBBByVWX...',
        '......wO.rqQVWX...',
        '.......w..qQVWX...',
        '..........qQVWX...',
        '..........qQVW....',
        '..........qQQ.....',
      ],
    },
    NE: {
      prop: { grip: [13, 0], head: [17, -2.5], fist: false },
      head: [
        '................',
        '.....2345432....',
        '...23452345432..',
        '..2345234523453.',
        '..k452345234 5kGk'.replace(' ', ''),
        '..3kk2345234kkG.',
        '..234333333332a.',
        '..23333333332aS.',
        '..2333333332aaS.',
        '...233333332aS..',
        '....2222222as...',
        '.....22222a.....',
        '......aaaa......',
        '................',
        '................',
      ],
      body: shiftR([
        '.....rTUTr........',
        '...rTUTTUTDEC.....',
        '..rTYTTTTYTDEC....',
        '..CTTYTTYTTrDC....',
        '.CDTTTYYTTTrCE....',
        '.CDrTTYYTTrrDE....',
        '.EhrTYTTYTr.......',
        '.ghrYTTTTYr.......',
        '.fg.BBBBBBBy......',
        '.Zh.BBBBBBB.......',
        '.gf.w.....w.......',
      ], 2),
    },
    N: {
      prop: { grip: [14, 1], head: [17, -2.5], fist: false },
      head: [
        '................',
        '.....2345432....',
        '...23452345432..',
        '..2345234523453.',
        '.k3452345234532k',
        '.kk34333333333kk',
        '..234333333332..',
        '..233333333332..',
        '..233333333332..',
        '...2333333332...',
        '....22222222....',
        '.....222222.....',
        '......aaaa......',
        '................',
        '................',
      ],
      body: shiftR([
        '......rTUTr.......',
        '...rTUTTTUTrDEC...',
        '..rTYTTTTTYTrDEC..',
        '.CrTTYTTTYTTrDC...',
        '.CDTTTYTYTTTrCE...',
        '.CDrTTTYTTTrrDE...',
        '.EhrTTYTYTTr......',
        '.ghrTYTTTYTr......',
        '.fg.BBBBBBBB......',
        '.Zh.BBBBBBBB......',
        '.gf.w......w......',
      ], 2),
    },
  },
};

const PEOPLE = {
  quill: QUILL, brannoch: BRANNOCH, pell: PELL, dagny: DAGNY,
  'quill+': { ...QUILL, hand: QUILL_HAND, detail: true },
  'brannoch+': { ...BRANNOCH, hand: BRANNOCH_HAND, detail: true },
  'pell+': { ...PELL, hand: PELL_HAND, detail: true },
  'dagny+': { ...DAGNY, hand: DAGNY_HAND, detail: true },
};

// ---------------------------------------------------------------- the look
function personLook(id) {
  const key = 'npc:' + id;
  if (HUNTER_PAL[key]) return key;
  const D = PEOPLE[id], L = D.legend(D.skin);
  const R = c => ({ d: PK(c[0]), m: PK(c[1]), l: PK(c[2]), h: PK(c[3] || c[2]), sep: PK(c[0]), rgb: hexRGB(c[1]) });
  const four = r => (r.length >= 5 ? [r[0], r[1], r[3], r[4]] : r);
  const dim = cs => cs.map(c => rgbHex(mixRGB(hexRGB(c), [22, 12, 24], 0.35)));
  const rampOf = ch => (L[ch] && L[ch].ramp ? R(four(L[ch].ramp)) : null);
  HUNTER_PAL[key] = {
    ...BASE_COLS, npc: id, D, legend: L, kept: {}, handLegend: D.hand ? fixedLegend(D.hand.cols) : null,
    blinkLegend: D.hand ? fixedLegend({ ...D.hand.cols, e: D.hand.cols.s, w: D.hand.cols.s, i: D.hand.cols.s }) : null,   // (lids shut)
    R: {
      legs: R(D.cols.legs), legsD: R(dim(D.cols.legs)), boots: R(D.cols.boots), bootsD: R(dim(D.cols.boots)),
      hand: R([D.skin[0], D.skin[1], D.skin[2]]), sleeve: rampOf(D.cols.sleeve) || R(D.cols.legs),
      wrap: D.cols.wrap ? R(D.cols.wrap) : null,
      steel: R(['#1c2028', '#4a5468', '#8a98b0', '#d4dcec']), wood: R(['#2a1c12', '#5e4430', '#8e6a4a', '#c09a72']),
      teal: R(['#0c3c3a', '#1a7472', '#3cb0a8', '#86e8dc']), red: R(['#3a0e0e', '#6a1c1a', '#94302a', '#b84a3e']),
      iron: R(['#14161c', '#3a3e48', '#6e7484', '#b0b8c8']), paper: R(['#8a7a5a', '#c8b890', '#eee2c2', '#fff6e0']),
      book: R(['#1a0c0a', '#3a1a16', '#5a2a22', '#7a3c30']), brass: R(['#5a4018', '#8a6828', '#c8a050', '#f0d488']),
    },
  };
  STYLES[key] = { ...STYLES.A };
  return key;
}

// ---------------------------------------------------------------- one frame
function personFrame(st, J, P, f, opts) {
  const D = P.D, B = D.build, R = P.R, S = ART_S;
  prBegin(-110, -150, 110, 50);
  const a = f.dB * DIR_ANG, c = Math.cos(a), n = Math.sin(a);
  const sp = f.dS * DIR_ANG - J.aS, rc = Math.cos(sp), rn = Math.sin(sp);
  const vec = (p, q, k = 1) => { const x = p.x - q.x, y = p.y - q.y; return { x: (x * rc - y * rn) * S * k, g: (x * rn + y * rc) * S * k, u: (p.u - q.u) * S * k }; };
  const loc = (fw, sd, u) => ({ x: c * fw - n * sd, g: n * fw + c * sd, u });
  const add = (p, q) => ({ x: p.x + q.x, g: p.g + q.g, u: p.u + q.u });
  const Q = p => ({ x: p.x, y: p.g * TILT - p.u });
  const run = f.stance === 'run', breath = run ? 0 : f.breath !== undefined ? f.breath : f.tick % 16 < 8 ? 1 : 0, bob = run && f.gait % 4 === 1 ? 1 : 0;
  const I = f.idle || {}, lift = I.up || 0, bx = I.dx || 0;              // an idle beat: lifted, leaning, a nod, a tapping foot
  const hip = B.leg + 1.5 - bob, toViewer = n > 0.3, away = n < -0.3;
  const HD = D.hand, K = P.kept, drawn = !!HD && !run;                   // hand-toned views; standing, their arms are drawn in
  const [bv, bf] = VIEW8[f.dB], [hv, hf] = VIEW8[f.dH], mir = (rows, fl) => (fl ? mirrorRows(rows) : rows), bk = 'B' + bv + bf + run, hk = 'H' + hv + hf;
  const body = HD ? K[bk] || (K[bk] = paintShape(mir(run ? runTorso(HD.views[bv].body, HD.arms) : HD.views[bv].body, bf), P.handLegend)) : viewOf(D.body, f.dB, P.legend, 'b', K);
  const hkb = hk + (f.blink ? 'b' : ''), headG = HD ? K[hkb] || (K[hkb] = paintShape(mir(HD.views[hv].head, hf), f.blink ? P.blinkLegend : P.handLegend)) : viewOf(D.head, f.dH, P.legend, 'h', K);
  const sh = HD ? HD.hip : D.body.hip;                                   // shoulder height above the hip, in rows
  const bw = body[0].length, top = -hip - sh - lift;                     // (the body's top row, on screen)
  const prop = drawn ? HD.views[bv].prop : null;                         // where the drawn hand holds something, in the drawing's pixels
  const px = ([col, row]) => ({ x: -bw / 2 + bx + (bf ? bw - 1 - col : col) + 0.5, y: top + row });
  const chest = (fw, sd, u) => { const q = loc(fw, sd, hip + u - breath + lift); q.x += bx; return q; };

  // ---- legs: the rig's own hips, knees and ankles, at this person's length
  const legK = B.leg / ((BODY.thigh + BODY.shin) * S), wide = D.stand === 'staff' || D.stand === 'hammer' ? 0.6 : 0.2;
  const legs = ['L', 'R'].map(k => {
    const sd = k === 'L' ? -1 : 1, H = loc(0, sd * B.hipW, hip);
    let K, A;
    if (run) { K = add(H, vec(J['kn' + k], J['hip' + k], legK)); A = add(H, vec(J['an' + k], J['hip' + k], legK)); }
    else { K = add(H, loc(0.3, sd * wide, -B.leg / 2)); A = add(H, loc(0, sd * wide * 1.6, -B.leg + 0.2)); }
    A.u = Math.max(1, A.u); K.u = Math.max(2, K.u);
    const T = add(A, loc(2.2, sd * 0.3, -0.4)); T.u = Math.max(0.6, T.u) + (!run && I.tap === k ? 1.4 : 0);   // (a tapping toe)
    return { k, sd, H, K, A, T, near: c * sd };
  }).sort((p, q) => p.near - q.near);
  const drawLeg = (l, dark) => {
    const Lr = dark ? R.legsD : R.legs, Br = dark ? R.bootsD : R.boots, h = Q(l.H), k = Q(l.K), an = Q(l.A), t = Q(l.T);
    const bt = { x: k.x + (an.x - k.x) * (1 - D.cols.bootTop), y: k.y + (an.y - k.y) * (1 - D.cols.bootTop) };
    prPart(); prCap(h, k, B.thigh, B.shin * 1.05, Lr);
    prPart(); prCap(k, an, B.shin, B.shin * 0.9, Lr);
    prPart(); prCap(D.cols.bootTop > 0.5 ? k : bt, an, B.shin * 1.1, B.shin, Br);
    prPart(); prCap(an, t, B.shin * 0.95, B.shin * 0.75, Br);
    if (D.detail) {
      const top0 = D.cols.bootTop > 0.5 ? { x: k.x + (an.x - k.x) * 0.12, y: k.y + (an.y - k.y) * 0.12 } : bt;
      prLine({ x: top0.x - B.shin, y: top0.y }, { x: top0.x + B.shin, y: top0.y }, Br.h, true);         // the boot's cuff
      prLine({ x: top0.x - B.shin, y: top0.y + 1 }, { x: top0.x + B.shin, y: top0.y + 1 }, Br.d, true);
      prDot({ x: k.x - 0.6, y: k.y - 0.4 }, Lr.h); prDot({ x: k.x + 0.6, y: k.y + 0.8 }, Lr.d);       // the knee
      prLine({ x: an.x - B.shin, y: Math.max(an.y, t.y) + B.shin * 0.7 }, { x: t.x + B.shin, y: Math.max(an.y, t.y) + B.shin * 0.7 }, Br.d, true);   // the sole
      prDot({ x: t.x - 0.5, y: t.y - 0.6 }, Br.h);                                                     // the toe cap
    }
  };

  // ---- arms, by what each one does at ease
  const shoulder = sd => chest(0, sd * B.shoulder, sh - 1.4);
  const arms = {};
  for (const [k, sd] of [['L', -1], ['R', 1]]) {
    const s0 = shoulder(sd), hammer = D.stand === 'hammer' && sd > 0;
    let el, ha;
    if (hammer) { el = add(s0, loc(0.6, sd * 3.2, -3)); ha = add(s0, loc(-0.4, sd * 2.6, 1.6)); }    // up on the hammer's handle
    else if (run) { el = add(s0, vec(J['el' + k], J['sh' + k], HUN.arm * 0.9)); ha = add(s0, vec(J['ha' + k], J['sh' + k], HUN.arm * 0.9)); }
    else if (D.stand === 'fold') { el = add(s0, loc(1, sd * 0.6, -4.6)); ha = chest(2.4 + (sd > 0 ? 0.5 : 0), -sd * 2.4, sh - 6 + (sd > 0 ? 0.8 : 0)); }
    else if (D.stand === 'staff') { el = add(s0, loc(1.4, sd * 1.6, -5)); ha = sd > 0 ? chest(3.2, sd * (B.shoulder + 1.6), sh - 6.5) : chest(1.6, sd * 2.6, sh - 9.6); }
    else if (D.stand === 'scroll') { el = add(s0, loc(0.6, sd * 0.8, -4.8)); ha = chest(2.6, sd * 1.6, sh - 5.2 + (sd > 0 ? 1.5 : 0)); }
    else { el = add(s0, loc(0.6, sd * 1.4, -5)); ha = add(s0, loc(1.2, sd * 1.8, -10)); }
    const folded = !run && (D.stand === 'fold' || D.stand === 'scroll') && toViewer;
    arms[k] = { s0, el, ha, sd, back: away || (c * sd < -0.3 && !folded), f: drawn ? () => {} : () => personArm(P, Q(s0), Q(el), Q(ha)) };
  }

  // ---- what they carry
  const gear = () => {
    if (D.gear === 'spear') {                         // across her back, the point by her right shoulder
      const A = Q(chest(-2.4, -3.6, sh - 15)), T = Q(chest(-2.8, 7.4, sh + 6));
      prPart(); prCap(A, T, 0.75, 0.7, R.wood, 0.8);
      const L = Math.hypot(T.x - A.x, T.y - A.y) || 1, ux = (T.x - A.x) / L, uy = (T.y - A.y) / L;
      prPart(); prPoly([{ x: T.x - uy * 1.6, y: T.y + ux * 1.6 }, { x: T.x + ux * 6, y: T.y + uy * 6 }, { x: T.x + uy * 1.6, y: T.y - ux * 1.6 }], R.steel, 0.5);
      prLine(T, { x: T.x + ux * 5, y: T.y + uy * 5 }, R.steel.h, true);
      prPart(); prCap({ x: T.x - ux * 2.2, y: T.y - uy * 2.2 }, { x: T.x - ux * 0.4, y: T.y - uy * 0.4 }, 1, 1, R.teal);
      const rb = { x: T.x - ux * 1.4, y: T.y - uy * 1.4 };       // the ribbon's two tails
      prPart(); prCap(rb, { x: rb.x - 2.6, y: rb.y + 3.6 }, 0.8, 0.5, R.teal);
      prPart(); prCap(rb, { x: rb.x - 0.6, y: rb.y + 4.6 }, 0.7, 0.4, R.teal);
    } else if (D.gear === 'staff') {                  // planted beside him, taller than he is
      if (drawn) {                                    // held in the drawn hand
        const { x: gx, y: gy } = px(prop.grip), ft = { x: gx, y: -0.5 }, tp = { x: gx, y: gy - 15 }, bd = { x: gx, y: gy - 8 };
        prPart(); prCap(ft, tp, 1.05, 0.95, R.wood, 0.7);
        prPart(); prCap(bd, { x: gx, y: bd.y - 1.8 }, 1.35, 1.35, R.red);
        prPart(); prCap({ x: gx + 0.4, y: bd.y - 0.6 }, { x: gx + 2, y: bd.y + 3 }, 0.6, 0.4, R.red);
        return;
      }
      const h = arms.R.ha, foot = run ? add(h, loc(-3, 0, -8)) : add(h, loc(0.2, 0.2, -(h.u - 0.5))), tip = run ? add(h, loc(4, 0, 14)) : add(h, loc(-0.2, 0, 20));
      prPart(); prCap(Q(foot), Q(tip), 1.05, 0.95, R.wood, 0.7);
      const t = 0.62, band = { x: foot.x + (tip.x - foot.x) * t, g: foot.g + (tip.g - foot.g) * t, u: foot.u + (tip.u - foot.u) * t };
      prPart(); prCap(Q(band), Q(add(band, loc(0, 0, 1.8))), 1.35, 1.35, R.red);
      prPart(); prCap(Q(add(band, loc(0, 0.6, 0.4))), Q(add(band, loc(0.4, 2.2, -3.4))), 0.6, 0.4, R.red);
    } else if (D.gear === 'ledger') {                 // a book on a chain at his left hip
      const hp = chest(0.6, -B.shoulder + 0.4, sh - 9), bk = add(hp, loc(0.4, -1.4, -5));
      for (let i = 0; i < 4; i++) prDot(Q({ x: hp.x + (bk.x - hp.x) * i / 4, g: hp.g + (bk.g - hp.g) * i / 4, u: hp.u + (bk.u - hp.u) * i / 4 }), i % 2 ? R.iron.l : R.iron.m);
      const b = Q(bk);
      prPart(); prPoly([{ x: b.x - 2.2, y: b.y - 1 }, { x: b.x + 2.2, y: b.y - 1 }, { x: b.x + 2.2, y: b.y + 3.4 }, { x: b.x - 2.2, y: b.y + 3.4 }], R.book, 0.5);
      prDot({ x: b.x, y: b.y + 1 }, R.brass.l);
    } else if (D.gear === 'hammer' && drawn) {        // resting on her right shoulder, the handle in her drawn hand
      const g0 = px(prop.grip), hd = px(prop.head), L = Math.hypot(g0.x - hd.x, g0.y - hd.y) || 1, gx = g0.x, gy = g0.y + 0.5;
      prPart(); prCap(hd, { x: gx + (g0.x - hd.x) / L * 2.5, y: gy + (g0.y - hd.y) / L * 2.5 }, 0.8, 0.8, R.wood, 0.7);
      prPart(); prPoly([{ x: hd.x - 2.6, y: hd.y - 4.4 }, { x: hd.x + 3, y: hd.y - 4.6 }, { x: hd.x + 3.2, y: hd.y + 3 }, { x: hd.x - 2.4, y: hd.y + 3.2 }], R.iron, 0.6);
      prLine({ x: hd.x - 2, y: hd.y - 4 }, { x: hd.x + 2.6, y: hd.y - 4.2 }, R.iron.h, true);
      if (prop.fist !== false) { prPart(); prEll({ x: gx, y: gy }, 1.7, 1.4, R.hand); }      // her fist round it
    } else if (D.gear === 'hammer') {                 // the handle across her shoulders behind her neck, the head out past her right
      const a0 = Q(chest(-1.4, -B.shoulder - 1.6, sh + 0.4)), hd = Q(chest(-1, B.shoulder + 6.4, sh + 1.4));
      prPart(); prCap(a0, hd, 0.8, 0.8, R.wood, 0.7);
      prPart(); prPoly([{ x: hd.x - 2.6, y: hd.y - 4.4 }, { x: hd.x + 3, y: hd.y - 4.6 }, { x: hd.x + 3.2, y: hd.y + 3 }, { x: hd.x - 2.4, y: hd.y + 3.2 }], R.iron, 0.6);
      prLine({ x: hd.x - 2, y: hd.y - 4 }, { x: hd.x + 2.6, y: hd.y - 4.2 }, R.iron.h, true);
    }
  };
  const scroll = () => {
    if (D.stand !== 'scroll' || run || away || drawn) return;
    const l = Q(arms.L.ha), r = Q(arms.R.ha), mx = (l.x + r.x) / 2, my = (l.y + r.y) / 2;
    prPart(); prPoly([{ x: mx - 2, y: my - 2.6 }, { x: mx + 2, y: my - 3 }, { x: mx + 2.2, y: my + 1.8 }, { x: mx - 1.8, y: my + 2.2 }], R.paper, 0.4);
    for (const dy of [-1, 1]) prLine({ x: mx - 1, y: my + dy }, { x: mx + 1, y: my + dy - 0.2 }, PK('#5a4a3a'), true);
    prPart(); prCap({ x: mx - 2.4, y: my - 2.8 }, { x: mx + 2.4, y: my - 3.2 }, 0.7, 0.7, R.paper);
  };
  const pauldrons = fr => {
    if (!D.pauldrons || HD) return;                                    // (in the hand-toned drawing already)
    for (const sd of [-1, 1]) {
      if ((c * sd < -0.3) === fr) continue;
      const p = Q(chest(0, sd * (B.shoulder + 1), sh - 3));
      prPart(); prEll(p, 3.2, 2.6, R.iron, 0.9); prDot({ x: p.x - 0.8, y: p.y - 0.8 }, R.iron.h);
    }
  };

  // ---- back to front
  const onBack = D.gear === 'spear' || (D.gear === 'hammer' && !drawn) || (drawn && D.gear === 'staff');
  if (onBack && !away) gear();
  for (const k of ['L', 'R']) if (arms[k].back) arms[k].f();
  pauldrons(false); pauldrons(true);
  legs.forEach(l => drawLeg(l, l.near < -0.3));
  prGrid(body, -bw / 2 + bx, top, breath, Math.max(0, sh - 4));      // (breathing out, the shoulders settle a pixel)
  if (!onBack || away) gear();
  for (const k of ['L', 'R']) if (!arms[k].back) arms[k].f();
  scroll();
  const hy = top - headG.length + 2 + (B.neck ? 1 : 2) + (B.stoop && !away ? 1 : 0) + breath + (I.nod || 0), hx = -8 + bx + (B.stoop ? Math.round(c * 1.5) : 0);
  prGrid(headG, hx, hy);
  st.at = { hx, hy, b: f.dB, h: f.dH, st: f.stance };
  st.glow = []; st.fx = [];
  return sprKeep(st, true, opts.tint, opts.rim);
}

// An arm: the sleeve (or bare skin) to the elbow, the forearm, the hand
function personArm(P, A, E, H) {
  const D = P.D, R = P.R, w = D.build.arm, at = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  const fore = D.cols.forearm || D.cols.sleeve === 'K' ? R.hand : R.sleeve;
  prPart(); prCap(A, E, w * 1.05, w * 0.95, R.sleeve);
  if (D.cols.forearm) { prPart(); prCap(E, at(E, A, 0.25), w * 1.15, w * 1.1, R.sleeve); }       // the rolled sleeve's cuff
  prPart(); prCap(E, at(E, H, 0.85), w * 0.95, w * 0.8, fore);
  if (R.wrap) { prPart(); prCap(at(E, H, 0.08), at(E, H, 0.85), w * 1, w * 0.85, R.wrap); for (const t of [0.25, 0.5, 0.75]) prDot(at(E, H, t), R.wrap.d); }
  prPart(); prEll(H, w * 0.8, w * 0.75, R.hand);
}

// ================================================================= at home: standing about, and turning to the hunter
// The user (2026-12-04): "they should pretty much sit there but turn to follow the player within reason if the player
// is nearby." So each person keeps their place and a facing of their own (`rest`). Left alone they breathe, blink, and
// now and then do something of their own (IDLE below). When the hunter comes within NEAR their head turns to him first,
// then their body follows a step at a time (never a jump across facings), but only `reach` steps from their rest
// facing: someone at a desk or a forge doesn't turn their back on it. When he goes, they look after him for a moment,
// then turn back to what they were doing.
const PERSON = { near: 160, far: 200, linger: 1.2, step: 0.16, react: 0.25 };

// Each one's own idle beats, timed in seconds. A beat gives: look (head a step aside), up (the upper body lifts a pixel),
// dx (weight shifts a pixel sideways), nod (the head dips a pixel), tap ('L' or 'R': that toe taps).
const IDLE = {
  quill: { rest: 2, reach: 3, breath: 2.6, gap: [4, 7], beats: {
    glance: { dur: 1.6, at: (t, s) => ({ look: t > 0.2 && t < 1.4 ? s : 0 }) },
    tap: { dur: 1.8, at: (t, s) => ({ tap: t > 0.2 && Math.floor((t - 0.2) * 5) % 2 === 0 ? (s > 0 ? 'R' : 'L') : null }) },
    shift: { dur: 3, at: (t, s) => ({ dx: t > 0.3 && t < 2.7 ? s : 0 }) },          // weight from one hip to the other
  } },
  brannoch: { rest: 2, reach: 2, breath: 4, gap: [6, 10], beats: {
    scan: { dur: 3.2, at: t => ({ look: t > 0.3 && t < 1.3 ? -1 : t > 1.7 && t < 2.8 ? 1 : 0 }) },   // the yard, slowly
    sigh: { dur: 2.4, at: t => ({ up: t > 0.2 && t < 1 ? 1 : 0, nod: t > 1.2 && t < 1.9 ? 1 : 0 }) },
  } },
  pell: { rest: 2, reach: 2, breath: 3.4, gap: [3, 6], beats: {
    read: { dur: 3.4, at: t => ({ nod: t > 0.2 && t < 3 ? 1 : 0 }) },                    // down at the roll
    glance: { dur: 1.4, at: (t, s) => ({ look: t > 0.2 && t < 1.2 ? s : 0 }) },
  } },
  dagny: { rest: 2, reach: 2, breath: 3, gap: [4, 8], beats: {
    heft: { dur: 1.4, at: t => ({ up: (t > 0.1 && t < 0.35) || (t > 0.7 && t < 0.95) ? 1 : 0 }) },   // the hammer bounced on her shoulder
    glance: { dur: 1.6, at: (t, s) => ({ look: t > 0.2 && t < 1.4 ? s : 0 }) },
  } },
};
const stepTo = (a, b) => ((b - a + 12) % 8) - 4;                     // facings: the shortest way from a to b, -4..3

class Person {
  constructor(id, x, y, rest) {
    const I = IDLE[id];
    this.id = id; this.look = personLook(id + '+'); this.x = x; this.y = y; this.I = I;
    this.rest = rest !== undefined ? rest : I.rest; this.face = this.rest; this.head = this.rest; this.want = this.rest;
    this.t = Math.random() * 3; this.stepT = 0; this.wantT = 0; this.seenT = -9; this.near = false; this.dir = this.rest;
    this.beat = null; this.nextT = this.t + I.gap[0] + Math.random() * (I.gap[1] - I.gap[0]);
    this.pose = {}; this.mem = {};
  }
  update(dt, hunter) {
    const I = this.I, t = (this.t += dt);
    const d = hunter ? Math.hypot(hunter.x - this.x, hunter.y - this.y) : 1e9;
    this.near = d < PERSON.near || (this.near && d < PERSON.far);
    if (this.near) this.seenT = t;
    const watching = hunter && t - this.seenT < PERSON.linger;
    let want = this.rest, at = null;
    if (watching) {
      this.dir = dir8(Math.atan2(hunter.y - this.y, hunter.x - this.x), this.dir);
      const off = stepTo(this.rest, this.dir);                         // the body turns all but the last step; the head does that
      want = (this.rest + clamp(off - Math.sign(off), -I.reach, I.reach) + 8) % 8;
      at = this.dir;
      this.beat = null; this.nextT = Math.max(this.nextT, t + 2);      // no idle business while someone's there
    }
    if (want !== this.want) { this.want = want; this.wantT = t; }
    if (this.face !== want && t - this.wantT > PERSON.react && t - this.stepT > PERSON.step) {
      this.face = (this.face + Math.sign(stepTo(this.face, want)) + 8) % 8; this.stepT = t;
    }
    // idle beats
    if (!this.beat && !watching && t > this.nextT) {
      const names = Object.keys(I.beats), k = names[Math.floor(Math.random() * names.length)];
      this.beat = { k, t0: t, s: Math.random() < 0.5 ? -1 : 1 };
    }
    this.pose = {};
    if (this.beat) {
      const B = I.beats[this.beat.k], bt = t - this.beat.t0;
      if (bt > B.dur) { this.beat = null; this.nextT = t + I.gap[0] + Math.random() * (I.gap[1] - I.gap[0]); }
      else this.pose = B.at(bt, this.beat.s);
    }
    // the head: toward the hunter (at most a step from the body), or where the idle beat puts it
    const hd = at !== null ? clamp(stepTo(this.face, at), -1, 1) : this.pose.look || 0;
    this.head = (this.face + hd + 8) % 8;
  }
  draw(g, opts = {}) {
    const P = HUNTER_PAL[this.look], mem = this.mem, t = this.t, I = this.I, p = this.pose;
    const breath = (t % I.breath) > I.breath / 2 ? 1 : 0, blink = t % 4.7 < 0.13;
    const key = [this.face, this.head, breath, blink, p.up || 0, p.dx || 0, p.nod || 0, p.tap || '', opts.rim].join();
    if (mem.key !== key) {
      mem.key = key;
      personFrame(mem, { aS: this.face * DIR_ANG }, P, { dS: this.face, dB: this.face, dH: this.head, stance: 'stand', gait: 0, tick: 0, breath, blink, idle: p }, { rim: opts.rim });
    }
    sprPlace(g, mem, scrX(this.x, this.y), scrY(this.x, this.y, 0), opts);
  }
}

// people go through the same door as every other look
const hunterFrame2 = hunterFrame;
hunterFrame = function (st, J, P, f, opts) { return P.npc ? personFrame(st, J, P, f, opts) : hunterFrame2(st, J, P, f, opts); };
