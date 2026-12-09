'use strict';
// The jobs' looks (docs/plan/07; made in tools/jobs): the hunter as each job, Mourncaller and Gloamblade, bare and in
// each armour set. It replaces hunterFrame and hunterHead for these looks (P.job); every other look (the hunter with
// no job) is drawn by the game's own code, untouched. jobs/jobs.js decides which look he wears.
//
// Letters used by every map in this file:
//   1-5 hair   x X silver lock   a s S skin   e eye   i iris          f g h j  hood and capelet   w  the dark inside a hood
//   p q r t v  coat or robe       z Z lining  u U W shirt or wrap     B belt or sash   y buckle   l L strap or sash
//   c C soul fire                 0 A D E F H plate, near black to one glint
//   n N M trousers  o O Q boots   6 7 8 9 the far leg               Y T I P knee plates

// ---------------------------------------------------------------- the new head: messy hair over his eyes
const JOB_HEAD = {
  id: 'base',
  S: [
    '................',
    '................',
    '.....1.11.1.....',
    '...1133134311...',
    '..13344354433.1.',
    '.133445545443311',
    '1133445554433X31',
    '1333344544333XX1',
    '.13333444333X331',
    '1313322333332X31',
    '1213221332132XX1',
    '.13211S1S3213xX1',
    '.1211aS1S1S21SX1',
    '.1.11aeS1SeSaX1.',
    '.1.1.aiSSSiSa1X1',
    '.1...asSSSSa.1X.',
    '......asSsa...1.',
    '.......asa......',
  ],
  SE: [
    '................',
    '................',
    '....1.11.1......',
    '..113313431.....',
    '.1334453443311..',
    '13344554544331..',
    '1334455544333X1.',
    '13334454433X3X1.',
    '1333334433332X1.',
    '13213333332133X1',
    '1321223323213X1.',
    '.1332213S1S21X1.',
    '.1132211sS1S2X1.',
    '.11211aseS1SeS..',
    '.1.1.1asiSSSiS..',
    '.1.1..aasSSSS...',
    '..1.....asSSa...',
    '.......aaas.....',
  ],
  E: [
    '................',
    '................',
    '....11.1........',
    '..1133134311....',
    '.13344534433....',
    '133445545443X1..',
    '13344555443XX31.',
    '1333444443333X1.',
    '13333344433322X.',
    '1321333333213X1.',
    '13213333213S2X..',
    '.1332211321SSX..',
    '1.11321aas1SSS..',
    '.1.1121asSSSeS..',
    '..1.1..asSSSiSS.',
    '.......aasSSSS..',
    '........aasSs...',
    '.......aaas.....',
  ],
  NE: [
    '................',
    '................',
    '.....1.11.1.....',
    '...1133134311...',
    '..13344534433311',
    '.13344554443331.',
    '1334455444333321',
    '1333344443333331',
    '1333334433332331',
    '1321333333223321',
    '13213223322332s.',
    '1.11322132213sS.',
    '.111321322111aS.',
    '1133211322111as.',
    '.111.1321321as..',
    '.1.1.1211211a...',
    '..1..1.1.1......',
    '................',
  ],
  N: [
    '................',
    '................',
    '.....1.11.1.....',
    '...1133134311...',
    '..13344534433X1.',
    '.1334455444X3331',
    '1333445544433X31',
    '133334444333XX31',
    '1333333433333X31',
    '13213332333313X1',
    '1321332332332131',
    '.11332213322331.',
    '1..132213221321.',
    '.1.132113211311.',
    '..11.1211321.11.',
    '.1..1.11.1.1..1.',
    '......1..1......',
    '................',
  ],
};

// The Mourncaller's cowl, in the same frame as the head. '_' is the opening, where his face (or the Empty Helm) shows.
const COWL = {
  S: [
    '........f.......',
    '.......fgf......',
    '......fghgf.....',
    '....ffghjhgff...',
    '...fghhjjhhggf..',
    '..fghjjhhhhhgf..',
    '..fghjhhghhhggf.',
    '.fghjhhhghhhhgf.',
    '.fghhhwwwwwhhgf.',
    '.fghww______wgf.',
    'fghw________whgf',
    'fghw________wgf.',
    'fghw________wgf.',
    'fggw________wgf.',
    'fgg.w_______wgf.',
    '.fg..______..gf.',
    '.ff...____...f..',
    '..............f.',
  ],
  SE: [
    '......f.........',
    '.....fgf........',
    '....fghgf.......',
    '...fghjhgff.....',
    '..fghjjhhhggf...',
    '.fghjjhhhhhhgf..',
    '.fghjhhghhhhhgf.',
    'fghjhhhghhhhhgf.',
    'fghhhhhwwwwwhhgf',
    'fghhhww______wgf',
    'fghhw________wf.',
    'fghhw________wf.',
    'fghw_________w..',
    'fggw_________...',
    'fggw.________...',
    '.fg...______....',
    '.ff.....___.....',
    '................',
  ],
  E: [
    '.....f..........',
    '....fgf.........',
    '...fghgff.......',
    '..fghjhhgff.....',
    '.fghjjhhhhgff...',
    '.fghjhhhhhhhgf..',
    'fghjhhghhhhhhgf.',
    'fghhhhhghhhhhhgf',
    'fghhhhhhghwwwwgf',
    'fghhhhhhhw_____f',
    'fghhhhhhw______.',
    'fghhhhhhw______.',
    'fghhhhhw_______.',
    'fgghhhhw_______.',
    '.fgghhw________.',
    '.ffgg.._______..',
    '..ff....____....',
    '................',
  ],
  NE: [
    '......f.........',
    '.....fgf........',
    '....fghgf.......',
    '...fghjhgff.....',
    '..fghjjhhhggf...',
    '.fghjjhhhhhhgf..',
    '.fghjhhhghhhhgf.',
    'fghjhhhhghhhhhgf',
    'fghhhhhhhghhhhgf',
    'fghhhhhhhghhhhgf',
    'fghhhhhhhhghhw_.',
    'fghhhhhhhhghhw_.',
    'fgghhhhhhhhghw_.',
    'fgghhhhhhhhghw_.',
    '.fgghhhhhhhhg_..',
    '.ffgghhhhhhgg...',
    '..fffgggggff....',
    '................',
  ],
  N: [
    '.......f........',
    '......fgf.......',
    '.....fghgf......',
    '....fghjhgf.....',
    '...fghjjhhgf....',
    '..fghjjghhhgf...',
    '..fghjhghhhhgf..',
    '.fghjhhghhhhhgf.',
    '.fghhhhghhhhhgf.',
    'fghhhhhghhhhhhgf',
    'fghhhhhghhhhhhgf',
    'fghhhhhghhhhhhgf',
    'fgghhhhghhhhhggf',
    'fgghhhhghhhhhggf',
    '.fgghhhghhhhggf.',
    '.ffgghhghhhggff.',
    '..fffgggggggff..',
    '................',
  ],
};
// A rounder hood with no point (the drowned bell's): the cowl with its peak cut off.
const BELL_HOOD = Object.fromEntries(Object.entries(COWL).map(([v, rows]) => [v, rows.map((r, y) => (y < 2 ? '.'.repeat(16) : y === 2 ? r.replace(/[fghj]/g, '.') : y === 3 ? r.replace(/^(\.*)f/, '$1.').replace(/f(\.*)$/, '.$1') : r))]));

// A head inside a hood. The hood covers everything but its opening; inside, the top of his face is in shadow.
function hooded(head, hood, id) {
  const out = { id };
  for (const v of ['S', 'SE', 'E', 'NE', 'N']) {
    const top = {};
    out[v] = hood[v].map((row, y) => [...row].map((m, x) => {
      if (m !== '_') return m;
      const ch = head[v][y][x];
      const first = top[x] === undefined; if (first) top[x] = y;
      if (ch === '.') return 'w';
      // under the brim: skin falls into shade
      if (y - top[x] < 2 && 'sS'.includes(ch)) return ch === 'S' ? 's' : 'a';
      return ch;
    }).join(''));
  }
  return out;
}

// ---------------------------------------------------------------- torsos (row 8 is the belt, at hip height)
// The base look: a long dark coat worn open, its collar up, over a plain shirt. His hood is down behind his neck.
const BASE_TORSO = {
  S: [
    '..qtvasSavtq..',
    '.qrtvuWWUvtrq.',
    '.qrtzuWUUztrq.',
    '.qrtzuWUuztrq.',
    '.qrtvuUUuvtrq.',
    '..qrzuUUuzrq..',
    '..pqzuUuuzqp..',
    '...pquuuuqp...',
    '...qBByyBBq...',
    '..qrtz..ztrq..',
    '.qrtvz..zvtrq.',
    '.qrtvZ..Zvtrq.',
    'qrtrvZ..Zvrtrq',
    'qrtrvz..zvrtrq',
    'qrrq......qrrq',
    '.q..........q.',
  ],
  SE: [
    '....qtvasav...',
    '...qrtvuWUvq..',
    '..qrtvrzuWUzq.',
    '.qrtvtrzuWUuq.',
    '.qrtvrtrzuUuq.',
    '..qrtrrrzuUu..',
    '..pqrtrrzuuu..',
    '...pqrrrzuuq..',
    '...qqBBBByyB..',
    '..qrrtrzz.tq..',
    '.qrtvtrvz..q..',
    '.qrtvrrvZ..tq.',
    'qrtvrrvZ...rq.',
    'qrtrrrvz...rq.',
    'qrqrz.......q.',
    '.q.q..........',
  ],
  E: [
    '.....qtvsa....',
    '...qqrtvuW....',
    '...qrtvrzU....',
    '...qrtvtzu....',
    '..qrtvtrzu....',
    '...qrtvrzu....',
    '...pqrtrzu....',
    '....pqrrzq....',
    '....qBBBBy....',
    '...qrtrrzq....',
    '..qrtvtrvz....',
    '..qrtvrrvZ....',
    '.qrtvrrvZ.....',
    '.qrtrrrvz.....',
    'qrrqrrz.......',
    'qq..qq........',
  ],
  NE: [
    '....qrtvtq....',
    '..qqrtvttrqq..',
    '.qrtqrttrqrrq.',
    '.qrtvqrrqrrrq.',
    '.qrtvtrrprrrq.',
    '..qrrtrrprrq..',
    '..pqrtrrprqp..',
    '...pqrrrprp...',
    '...BBBBBBBB...',
    '..qrtrrprrrq..',
    '.qrtvrrprtrrq.',
    '.qrtvrrprtrrq.',
    'qrtvrrrprrtrrq',
    'qrtrrrqprrrrrq',
    'qrrqrrq.qrrqrq',
    '.q..qq...qq.q.',
  ],
  N: [
    '...qrtvvtrq...',
    '..qrtvttvtrq..',
    '.qrtqrttrqtrq.',
    '.qrtvqrrqvtrq.',
    '.qrtvrrprtvrq.',
    '..qrtrpprrrq..',
    '..pqrrprrrqp..',
    '...pqrpprqp...',
    '...BBBBBBBB...',
    '..qrtrpprtrq..',
    '.qrtvrpprvtrq.',
    '.qrtvrpprvtrq.',
    'qrtvrrpprrvtrq',
    'qrtrrqppqrrtrq',
    'qrqrrq..qrrqrq',
    '.q..q....q..q.',
  ],
};
// The Mourncaller: a capelet in the hood's cloth over a robe wrapped left over right, and a sash whose ends hang down.
const ROBE_TORSO = {
  S: [
    '..fghhhhhhgf..',
    '.fghjhhhhjhgf.',
    'fghhhhhhhhhhgf',
    'fgghhghhhghggf',
    '.fqgfhrrhfgqf.',
    '..qrzuvtrtrq..',
    '..qrtzvtrtrq..',
    '...qrtzvtrq...',
    '...BlLlBBlB...',
    '..qrtrlLtrrq..',
    '.qrtrrlLrrtrq.',
    '.qrtrrrlrrtrq.',
    'qrtrrrrlrrrtrq',
    'qrtrrrprrrrtrq',
    'qrrtrrprrrtrrq',
    'qrqrrqprqrrqrq',
  ],
  SE: [
    '....fghhhhgf..',
    '...fghjhhhhgf.',
    '..fghhhhhhhhgf',
    '.fgghhghhhghgf',
    '.fqgfhrrhfgqf.',
    '..qrtrrzuvtq..',
    '..pqrtrrzvtq..',
    '...pqrrrrzvq..',
    '...BBBBlLlB...',
    '..qrrtrrlLtq..',
    '.qrtvtrrlLrq..',
    '.qrtvrrrrlrtq.',
    'qrtvrrrrrlrrq.',
    'qrtrrrrrprrrq.',
    'qrqrrrrrprrqq.',
    '.q.qrq.qprq...',
  ],
  E: [
    '....fghhhg....',
    '...fghjhhhg...',
    '..fghhhhhhgf..',
    '..fgghhghhgf..',
    '..fqgfhrhfq...',
    '...qrtvrrzq...',
    '...pqrtrrzq...',
    '....pqrrrzq...',
    '....BBBBlL....',
    '...qrtrrlLq...',
    '..qrtvtrrlq...',
    '..qrtvrrrlq...',
    '.qrtvrrrrlq...',
    '.qrtrrrrrrq...',
    'qrrqrrrrrq....',
    'qq..qqrqq.....',
  ],
  NE: [
    '....fghhhg....',
    '..fghjhhhhgf..',
    '.fghjhhhhhhgf.',
    'fghhhhghhhhhgf',
    'fgghghhghhghgf',
    '.fgfqfgfqfgf..',
    '..pqrtrrprqp..',
    '...pqrrrprp...',
    '...BBBBBBBB...',
    '..qrtrrprrrq..',
    '.qrtvrrprtrrq.',
    '.qrtvrrprtrrq.',
    'qrtvrrrprrtrrq',
    'qrtrrrqprrrrrq',
    'qrrqrrqpqrrqrq',
    'qrqrqq.p.qq.qq',
  ],
  N: [
    '...fghhhhgf...',
    '..fghjhhhhgf..',
    '.fghjhhhhhhgf.',
    'fghhhhghhhhhgf',
    'fgghhhghhhhggf',
    '.fgfgfgfgfgff.',
    '..pqrrprrrqp..',
    '...pqrpprqp...',
    '...BBBBBBBB...',
    '..qrtrpprtrq..',
    '.qrtvrpprvtrq.',
    '.qrtvrpprvtrq.',
    'qrtvrrpprrvtrq',
    'qrtrrqppqrrtrq',
    'qrqrrqppqrrqrq',
    'qrq.rq.p.qr.qq',
  ],
};
// The Gloamblade: a fitted black cuirass with a high collar, a narrow waist, small tassets at the hips, and
// the coat cut away into tails behind. The soul fire runs down a thin seam.
const SLIM_TORSO = {
  S: [
    '...FE0sS0EF...',
    '..FEF0aa0FED..',
    '.FEDFE00EFDA0.',
    '.EFDAFEDFEDA0.',
    '.FDA0FEDcEDA0.',
    '..AFEDA0CcDA..',
    '...0FD0cCA0...',
    '....AFEDcA....',
    '...0BBByyB0...',
    '..qrFA..AFrq..',
    '.qrtEA..AEtrq.',
    '.qrtDA..ADtrq.',
    'qrtv0....0vtrq',
    'qrt........trq',
    'qr..........rq',
    'q............q',
  ],
  SE: [
    '....FE0sa0E...',
    '...FEF0aaED0..',
    '..FEDFE00EFD..',
    '.FEDAFFEDAcD..',
    '.EFDAFEDA0Cc..',
    '..AFFEDA0AcA..',
    '...0FED0AcC...',
    '....0FEDAcA...',
    '...0BBBByyB...',
    '..qrFA0.0A....',
    '.qrtEA...Aq...',
    '.qrtDA...0tq..',
    'qrtv0.....rq..',
    'qrt.......rq..',
    'qr.........q..',
    'q.............',
  ],
  E: [
    '....FEsa......',
    '...FEF0aE.....',
    '...EFDE0ED....',
    '..FEDAFEDA....',
    '..EFDAFEDc....',
    '..DFAFEDAC....',
    '...0FEDAcA....',
    '....AFEDA.....',
    '....0BBBy.....',
    '...qrFA0......',
    '..qrtEA.......',
    '..qrtDA.......',
    '.qrtv0........',
    '.qrt..........',
    'qr............',
    'q.............',
  ],
  NE: [
    '....EF00FE....',
    '..FEFF00FEDA..',
    '.FEDFEDAEFDA0.',
    '.EFDAFEDAEDA0.',
    '.DFA0FEDA0DA0.',
    '..AF0AFEDAA0..',
    '...00FEDA00...',
    '....0AFDA0....',
    '...0BBBBBB0...',
    '..qrFAEDAArq..',
    '.qrtvrrqrtrrq.',
    '.qrtvrq.qrtrq.',
    'qrtvrq...qrtrq',
    'qrtrq.....qrrq',
    'qrq.........rq',
    '.q...........q',
  ],
  N: [
    '...EF0000FE...',
    '..FEFF00FEDA..',
    '.FEDFEDAEFDA0.',
    '.EFDAFEDA0DA0.',
    '.DFA0FEDA0DA0.',
    '..AF0AFEDAA0..',
    '...0AFEDA00...',
    '....0AFDA0....',
    '...0BBBBBB0...',
    '..qrFAEDAArq..',
    '.qrtvrq.qrtrq.',
    '.qrtvq...qtrq.',
    'qrtvq.....qtrq',
    'qrtq.......trq',
    'qrq.........rq',
    '.q...........q',
  ],
};

// ---------------------------------------------------------------- colours
const BASE_COLS = {
  hair: ['#06060c', '#0f111c', '#1b1f33', '#303a5c', '#7890c4'], streak: ['#9fb4d8', '#f6fbff'], skin: ['#7a4a44', '#c48a6c', '#f2cda6'], eye: '#14121f', iris: '#3c94cc',
  coat: ['#06070c', '#0e1019', '#191d2c', '#2a3149', '#56648c'], lining: ['#3c0a1a', '#8c1a2c'], shirt: ['#3a3e4a', '#7e8494', '#c4c8d2'],
  belt: '#0c0c14', buckle: '#9aa6c0', strap: ['#1e1418', '#4a3030'], legs: ['#0b0b12', '#191b26', '#2e3244'], boots: ['#08090e', '#1a1e2a', '#4e5a74'],
  hood: ['#06070c', '#0e1019', '#191d2c', '#2a3149'], hoodIn: '#020205',
  steel: ['#0c1019', '#1c2438', '#7d97c4', '#f0f8ff'], grip: '#6a2430', guard: ['#3a4560', '#8496ba', '#e4eefc'],
  glove: ['#0b0c14', '#202638', '#4c5872', '#b4c4e4'], soul: ['#1c6fe0', '#5fe2ff', '#f0ffff'], edgeGlow: '#4fb4ff', ghost: '#3f8cff',
  iron: ['#040406', '#0b0b10', '#16161e', '#262a36', '#6c7a96', '#dfe8f8'],
  haft: ['#1a1418', '#3a2e34', '#6e5c62', '#b8a4a8'],
};
// what each job keeps or changes, then what each armour set changes on top
const JOBS = {
  base: { torso: BASE_TORSO },
  mourn: {
    torso: ROBE_TORSO,
    coat: ['#0a0810', '#17121e', '#272033', '#3e3450', '#7a6c90'], hood: ['#0b0911', '#1a1522', '#2e2639', '#51445f'], shirt: ['#140f18', '#2a2232', '#4c4054'],
    strap: ['#3c0a1a', '#7c1a2a'], belt: '#2a0812', legs: ['#08070c', '#141019', '#241e2c'], boots: ['#070609', '#171319', '#3e3444'],
    soul: ['#2a5ad8', '#7ac8ff', '#eef8ff'], edgeGlow: '#6aa8ff',
  },
  gloam: {
    torso: SLIM_TORSO,
    coat: ['#07070b', '#111119', '#1d1e2a', '#2e3244', '#5a6080'], legs: ['#09090e', '#15161f', '#262a38'], boots: ['#060609', '#16171f', '#4c566e'],
    iron: ['#050508', '#0e0e15', '#1c1d28', '#343a4e', '#8494b8', '#eef4ff'],
  },
};
const SETS = {
  mourn: {
    hide: { coat: ['#080606', '#141010', '#221a19', '#362a27', '#665450'], lining: ['#3a0c08', '#8c2a14'], hood: ['#100d10', '#262024', '#443b40', '#76696e'],
      fur: ['#1a1618', '#3a3236', '#6a5e62', '#b0a4a6'], bone: ['#201c1f', '#524c4c', '#8e8784', '#dcd5cc'], strap: ['#2c0e08', '#6c2a14'] },
    plate: { coat: ['#040607', '#0a0f11', '#131b1e', '#22312f', '#4a6660'], lining: ['#0c2420', '#1e5448'], hood: ['#05080a', '#0c1416', '#17252a', '#2c4448'],
      bronze: ['#1c1408', '#4a3418', '#9a7438', '#e8cc8c'], verd: ['#12302a', '#2a6c5c', '#5cb49c'], strap: ['#12302a', '#2a6c5c'], belt: '#0c1a18' },
    helm: { coat: ['#0c0408', '#1e0912', '#38111f', '#541b2c', '#7a3346'], lining: ['#16040c', '#48101f'], hood: ['#0c0408', '#1e0912', '#38111f', '#541b2c'],
      iron: ['#05060e', '#0f1222', '#1c223c', '#2f3960', '#7c8fc0', '#e6eefc'], strap: ['#16040c', '#48101f'] },
    // (v0.26.0)
    shroud: { coat: ['#07050a', '#100a14', '#1c1222', '#2e1e36', '#5c466a'], lining: ['#3a0c24', '#8c2458'], hood: ['#1c121c', '#3c2a3a', '#6e5468', '#b094a8'],
      fur: ['#2a1826', '#5c3a54', '#b08aa4', '#f4e4ee'], strap: ['#3a0c24', '#8c2458'] },
    vigil: { coat: ['#060705', '#0e100b', '#191c14', '#2a2e20', '#565c44'], lining: ['#141c08', '#3a5418'], hood: ['#070806', '#11140d', '#1e2318', '#343c28'],
      iron: ['#050705', '#0e120c', '#1a2016', '#2e3a26', '#8a9a6c', '#eaf4c8'], strap: ['#141c08', '#3a5418'] },
    mantle: { coat: ['#080405', '#120809', '#1e0d10', '#30161a', '#5e2c32'], lining: ['#2a040a', '#a0101e'], hood: ['#0a0506', '#180a0c', '#2a1014', '#481c22'],
      fur: ['#0a0406', '#1c0a0e', '#3c141c', '#8c2a34'], iron: ['#070304', '#14080a', '#241014', '#3e1c22', '#a06a70', '#f6dcdc'], strap: ['#2a040a', '#a0101e'] },
    shed: { coat: ['#060906', '#0c120c', '#162018', '#243426', '#4c6448'], lining: ['#1c2c08', '#6c9a1c'], hood: ['#2a3020', '#566440', '#909c70', '#d4dcb4'],
      fur: ['#2a3020', '#6a7850', '#b4c090', '#f0f6d8'], iron: ['#050805', '#0c140c', '#16241a', '#28402c', '#7ca070', '#e6f6d0'], strap: ['#1c2c08', '#6c9a1c'] },
    robe: { coat: ['#08060c', '#120e1a', '#1e1830', '#2e2648', '#5a4e7c'], lining: ['#5c1c38', '#ff8fb4'], hood: ['#0a0810', '#161222', '#261f3a', '#3c3258'],
      fur: ['#3a1c2a', '#8c4a66', '#e8a0b8', '#ffe6ee'], strap: ['#5c1c38', '#ff8fb4'], belt: '#3a1024' },
  },
  gloam: {
    hide: { iron: ['#050406', '#100e13', '#1e1b22', '#3a3540', '#9a92a4', '#ece6ee'], fur: ['#080709', '#171419', '#383238', '#867c7e'], bone: ['#201c1f', '#524c4c', '#8e8784', '#dcd5cc'],
      coat: ['#060506', '#0e0c0e', '#1a1619', '#2c262a', '#5c5256'], lining: ['#3a0c08', '#8c2a14'] },
    plate: { iron: ['#040506', '#0c0e11', '#171b1f', '#2d343a', '#8696a2', '#e8f2f6'], coat: ['#040506', '#0a0c0f', '#13171b', '#22292f', '#4a545c'], lining: ['#080c10', '#1a242c'] },
    helm: { iron: ['#05060e', '#0f1222', '#1c223c', '#2f3960', '#7c8fc0', '#e6eefc'], coat: ['#0c0408', '#1e0912', '#38111f', '#541b2c', '#7a3346'], lining: ['#16040c', '#48101f'] },
    shroud: { iron: ['#07040a', '#140a16', '#24122a', '#3e2248', '#9a7aa8', '#f0e2f4'], fur: ['#2a1826', '#5c3a54', '#b08aa4', '#f4e4ee'], coat: ['#07050a', '#100a14', '#1c1222', '#2e1e36', '#5c466a'], lining: ['#3a0c24', '#8c2458'] },
    vigil: { iron: ['#050705', '#0e120c', '#1a2016', '#2e3a26', '#8a9a6c', '#eaf4c8'], coat: ['#060705', '#0e100b', '#191c14', '#2a2e20', '#565c44'], lining: ['#141c08', '#3a5418'] },
    mantle: { iron: ['#070304', '#14080a', '#241014', '#3e1c22', '#a06a70', '#f6dcdc'], fur: ['#0a0406', '#1c0a0e', '#3c141c', '#8c2a34'], coat: ['#080405', '#120809', '#1e0d10', '#30161a', '#5e2c32'], lining: ['#2a040a', '#a0101e'] },
    shed: { iron: ['#050805', '#0c140c', '#16241a', '#28402c', '#7ca070', '#e6f6d0'], fur: ['#2a3020', '#6a7850', '#b4c090', '#f0f6d8'], coat: ['#060906', '#0c120c', '#162018', '#243426', '#4c6448'], lining: ['#1c2c08', '#6c9a1c'] },
    robe: { iron: ['#07050a', '#120c14', '#20141f', '#3a2434', '#b08a9c', '#fdeaf0'], fur: ['#3a1c2a', '#8c4a66', '#e8a0b8', '#ffe6ee'], coat: ['#08060c', '#120e1a', '#1e1830', '#2e2648', '#5a4e7c'], lining: ['#5c1c38', '#ff8fb4'] },
  },
};

// The name of a look, made once: job (base, mourn, gloam) and armour (null, hide, plate, helm).
// weapon: only the katana changes what a job holds (the Gloamblade's is black, and burns with his shadows)
function jobLook(job, armour = null, weapon = null) {
  const kat = weapon === 'katana' && job === 'gloam';
  const key = `job:${job}:${armour || ''}${kat ? ':katana' : ''}`;
  if (HUNTER_PAL[key]) return key;
  const J = JOBS[job], S = (SETS[job] || {})[armour] || {};
  const P = HUNTER_PAL[key] = { ...BASE_COLS, ...J, ...S, job, armour, torso: J.torso, helm: armour === 'helm' };
  if (kat) Object.assign(P, { blade: { ...BLADES.katana, sheath: ['#040308', '#0e0a1c', '#241a44', '#6a4cc0'] }, steel: ['#05040a', '#120e22', '#3a2a78', '#c8b4ff'], guard: ['#08060e', '#241a44', '#7a5cff'], grip: '#140c2a' });
  // the head: his own, a hood, or the Empty Helm (under a hood for the Mourncaller)
  const helmHead = { id: 'helm', ...HELM_HEAD };
  if (job === 'mourn') P.headMaps = hooded(armour === 'helm' ? helmHead : JOB_HEAD, armour === 'plate' ? BELL_HOOD : COWL, `hood-${armour}`);
  else P.headMaps = armour === 'helm' ? helmHead : JOB_HEAD;
  if (P.helm) P.iris = P.soul[1];
  STYLES[key] = { ...STYLES.A };
  // the after-images he leaves when he moves fast, in his job's colour (the base hero's are blue)
  if (job === 'gloam') P.ghost = '#4a22b8'; else if (job === 'mourn') P.ghost = '#8a7cb8';
  // and the trail the blade leaves in a fast swing
  if (job === 'gloam') Object.assign(STYLES[key], { smear: '#2a1478', smearCore: '#7a5cff', smearEdge: '#e6dcff' });
  else if (job === 'mourn') Object.assign(STYLES[key], { smear: '#4a3a6a', smearCore: '#bfaee0', smearEdge: '#f6f0ff' });
  return key;
}

function jobChars(P) {
  if (P.chars) return P.chars;
  const c = {}, set = (keys, cols) => [...keys].forEach((k, i) => { if (cols[i]) c[k] = PK(cols[i]); });
  const dim = h => rgbHex(mixRGB(hexRGB(h), [22, 12, 24], 0.42));
  set('12345', P.hair); set('xX', P.streak); set('asS', P.skin); set('e', [P.eye]); set('i', [P.iris]);
  set('fghj', P.hood); set('w', [P.hoodIn]); set('pqrtv', P.coat); set('zZ', P.lining); set('uUW', P.shirt);
  set('By', [P.belt, P.buckle]); set('lL', P.strap); set('cC', P.soul); set('0ADEFH', P.iron);
  set('nNM', P.legs); set('oOQ', P.boots); set('67', [P.legs[0], dim(P.legs[2])]); set('89', [P.boots[0], dim(P.boots[2])]);
  const k = P.iron;
  Object.assign(c, { Y: PK(k[4]), T: PK(k[2]), I: PK(dim(k[4])), P: PK(k[1]) });
  // the Empty Helm's own letters (its eyes burn in the soul's colour)
  if (P.helm) { c.c = PK(P.soul[1]); c.i = PK(P.soul[1]); }
  const R = (d, m, l, h, sep = d) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) });
  const swap = { ...c, n: c['6'], N: c['7'], M: c['7'], o: c['8'], O: c['9'], Q: c['9'], 6: c.n, 7: c.M, 8: c.o, 9: c.O, Y: c.I, T: c.P, I: c.Y, P: c.T };
  const bone = P.bone || ['#201c1f', '#524c4c', '#8e8784', '#dcd5cc'];
  P.chars = { open: c, shut: { ...c, e: c.s, i: P.helm ? c.c : c.e }, swap, skull: { ...c, b: PK(bone[0]), j: PK(bone[1]), m: PK(bone[2]), w: PK(bone[3]) } };
  const co = P.coat, hd = P.hood, mix = (a, b, t) => rgbHex(mixRGB(hexRGB(a), hexRGB(b), t));
  P.R = {
    coat: R(co[1], co[2], co[3], co[4], co[0]), sleeve: R(co[1], co[2], co[3], co[4], co[0]), hood: R(hd[0], hd[1], hd[2], hd[3], hd[0]),
    lining: R(P.lining[0], mix(P.lining[0], P.lining[1], 0.7), P.lining[1], P.lining[1], co[0]),
    hand: R(P.skin[0], P.skin[1], P.skin[2], P.skin[2], P.skin[0]), glove: R(...P.glove, P.glove[0]),
    legs: R(P.legs[0], P.legs[1], P.legs[2], P.legs[2]), greave: R(P.boots[0], P.boots[1], P.boots[2], P.boots[2]),
    legsD: R(P.legs[0], dim(P.legs[2]), dim(P.legs[2]), P.legs[1]), greaveD: R(P.boots[0], P.boots[1], dim(P.boots[2]), P.boots[2]),
    steel: R(P.steel[0], P.steel[1], P.steel[2], P.steel[3]), guard: R(...P.guard, P.guard[2], P.guard[0]), grip: ramp(P.grip),
    iron: R(k[1], k[2], k[3], k[4], k[0]), haft: R(...P.haft, P.haft[0]), strap: R(P.strap[0], mix(P.strap[0], P.strap[1], 0.6), P.strap[1], P.strap[1], co[0]),
    shirt: R(P.shirt[0], P.shirt[1], P.shirt[2], P.shirt[2], P.shirt[0]),
    fur: P.fur ? R(...P.fur) : null, bone: P.bone ? R(...P.bone) : null, bronze: P.bronze ? R(...P.bronze) : null, verd: P.verd ? R(P.verd[0], P.verd[1], P.verd[2], P.verd[2]) : null,
  };
  // the game's armour helpers read these
  P.R.plate = P.R.iron; P.ironR = P.R.iron; P.furR = P.R.fur; P.plate = [k[1], k[2], k[3], k[4]];
  P.capeR = n => (n > 0.3 ? P.R.lining : P.R.coat);
  // light along the upper-left edges of anything near black
  P.edge = new Map([[0, 3], [1, 3], [2, 4], [3, 4]].map(([a, b]) => [PK(k[a]), PK(k[b])]));
  for (const [a, b] of [[1, 3], [2, 3], [0, 2]]) if (!P.edge.has(PK(co[a]))) P.edge.set(PK(co[a]), PK(co[b]));
  for (const [a, b] of [[0, 2], [1, 3]]) if (!P.edge.has(PK(hd[a]))) P.edge.set(PK(hd[a]), PK(hd[b]));
  return P.chars;
}

// ---------------------------------------------------------------- the old functions, kept for every other look
const hunterHead0 = hunterHead, hunterFrame0 = hunterFrame;
hunterHead = function (view, flip, roll, nod, maps = HUNTER_HEAD) {
  if (!maps.id) return hunterHead0(view, flip, roll, nod, maps);
  const cache = hunterHead.kept2 = hunterHead.kept2 || {}, key = maps.id + view + flip + roll + '/' + nod;
  if (cache[key]) return cache[key];
  const keep = hunterHead.kept; hunterHead.kept = {};          // (the game's cache can't tell these maps apart)
  const out = hunterHead0(view, flip, roll, nod, maps);
  hunterHead.kept = keep;
  return (cache[key] = out);
};
hunterFrame = function (st, J, P, f, opts) { return P.job ? jobFrame(st, J, P, f, opts) : hunterFrame0(st, J, P, f, opts); };

// ---------------------------------------------------------------- the scythe
// From the hand H toward T (where the sword's point would be). The haft runs past his hand to a butt spike,
// and the blade hooks off the head, curving back toward him. Its edge burns with soul fire.
function jobScythe(H, T, P, hot, tick, face = 1) {
  const R = P.R, dx = T.x - H.x, dy = T.y - H.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, soul = P.soul.map(PK);
  const k = Math.max(0.25, L / HUN.blade), at = (d, w = 0) => ({ x: H.x + ux * d - uy * w, y: H.y + uy * d + ux * w });
  const top = 25 * k, butt = -8 * k, sd = Math.abs(ux) > 0.4 ? Math.sign(ux) : face >= -0.1 ? 1 : -1;
  // the haft: black wood bound in bone, and an iron spike at the butt
  prPart(); prCap(at(butt), at(top), 0.85, 0.75, R.haft, 0.8);
  prLine(at(butt + 0.5, -0.4 * sd), at(top - 1, -0.4 * sd), R.haft.l, true);
  for (const d of [-3.5, 1.6, 2.6, 9, 10]) prDot(at(d * k), R.haft.h);
  prPart(); prCap(at(butt), at(butt - 2.6 * k), 0.8, 0.3, R.iron);
  // the blade: a long crescent off the head, widest near the haft, its point swept back toward his hand
  const N = 9, spine = [], edge = [];
  const cen = t => at(top + 1.2 * k - 11 * k * t * t, sd * (18 * k * t)), wid = t => (2.8 * Math.pow(1 - t, 0.8) + 0.3);
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = cen(t), q = cen(Math.min(1, t + 0.05)), r = cen(Math.max(0, t - 0.05));
    let nx = -(q.y - r.y), ny = q.x - r.x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    // the cutting edge is the side that faces back down the haft
    const toward = (H.x - p.x) * nx + (H.y - p.y) * ny > 0 ? 1 : -1, w = wid(t);
    edge.push({ x: p.x + nx * toward * w, y: p.y + ny * toward * w }); spine.push({ x: p.x - nx * toward * w * 0.9, y: p.y - ny * toward * w * 0.9 });
  }
  prPart(); prPoly([...spine, ...edge.slice().reverse()], R.steel, 0.2);
  for (let i = 0; i < N; i++) prLine(spine[i], spine[i + 1], i < 3 ? R.steel.l : R.steel.m, true);
  for (let i = 1; i < N - 1; i++) prLine(edge[i], edge[i + 1], soul[i > 2 && i < 7 ? (hot ? 2 : 1) : 1], true);
  prDot(edge[N], R.steel.h);
  // the collar where the blade meets the haft, and a short spike past it
  prPart(); prEll(at(top), 1.3, 1.3, R.guard); prDot(at(top), soul[1]);
  prPart(); prCap(at(top + 0.5), at(top + 4 * k), 0.7, 0.2, R.iron);
  const mid = cen(0.45);
  return [mid, cen(0.85)];
}

// ---------------------------------------------------------------- one frame
// The game's hunterFrame, with the job's own body, arms, cloth, head and weapon.
function jobFrame(st, J, P, f, opts) {
  const ch = jobChars(P), chars = f.blink ? ch.shut : ch.open, S = ART_S, z = J.z || 0, R = P.R, job = P.job, arm8 = P.armour;
  prBegin(-110, -150, 110, 50);
  if (f.dead) {
    prPart();
    prArt(HUNTER_DOWN, hunterChars(HUNTER_PAL.A).open, -16, -7);
    st.glow = []; st.fx = [];
    return sprKeep(st, true, opts.tint, opts.rim);
  }
  const a = f.dB * DIR_ANG, c = Math.cos(a), n = Math.sin(a), aS = f.dS * DIR_ANG, cS = Math.cos(aS), nS = Math.sin(aS);
  const spin = aS - J.aS, rc = Math.cos(spin), rn = Math.sin(spin);
  const vec = (p, q, k = 1) => { const x = p.x - q.x, y = p.y - q.y; return { x: (x * rc - y * rn) * S * k, g: (x * rn + y * rc) * S * k, u: (p.u - q.u) * S * k }; };
  const loc = (fw, sd, u) => ({ x: c * fw - n * sd, g: n * fw + c * sd, u });
  const locS = (fw, sd, u) => ({ x: cS * fw - nS * sd, g: nS * fw + cS * sd, u });
  const add = (p, q) => ({ x: p.x + q.x, g: p.g + q.g, u: p.u + q.u });
  const Q = p => ({ x: p.x, y: p.g * TILT - p.u });

  const sp = f.stance === 'pose' ? { f: J.st[0].y, L: J.st[2], R: J.st[3] } : null;
  const legs = sp ? null : hunterLegs(f, ch), run = f.stance === 'run', crouch = BODY.hipH - (J.pel.u - z);
  const drop = run ? (f.gait % 4 === 1 ? 1 : 0) : f.stance === 'lunge' ? clamp(Math.round((crouch - 8) * 0.18), 0, 2) + (f.tick % 6 < 3 ? 1 : 0) : 0;
  const B = J.ba, [ph, pf, pt, pd] = carried(st, f.stance + f.dS + f.dB, [sp ? B[0].x : run ? clamp((15 - B[0].x) * 0.5, 0, 3) : 0, sp ? B[0].y : clamp(B[0].y, -2, 2), sp ? B[0].u : clamp(B[0].u, -4, 4), B[1].x]);
  const tall = sp ? ph : (f.stance === 'lunge' ? 12 : HUN.hip) + legs.up, hip = tall - drop - (sp ? 0 : ph);
  const breath = !run && f.stance === 'stand' && f.tick % 16 < 8 ? 1 : 0;
  const x0 = Math.round(cS * pf), y0 = Math.round(nS * pf * TILT);
  const deg = clamp(pt * NOD.body + pd * NOD.neck, -NOD.max, NOD.max) * NOD.tilt, far = pt * 0.35 + pd - Math.sin(deg * Math.PI / 180) * NOD.reach;
  const bx = Math.round(cS * pt) - Math.round(n * (f.look || 0)), by = Math.round(nS * pt * TILT + Math.abs(pt) * 0.16);
  const sw = f.swing || [0, 0], at0 = [f.stance, f.dS, f.dB, x0 + bx, y0 + by - hip, sw].join(), nx = Math.round(cS * far), ny = Math.round(nS * far * TILT + Math.abs(pt + far) * 0.12);
  if (!st.neck || st.neck.at !== at0 || Math.abs(nx - st.neck.x) > 1 || Math.abs(ny - st.neck.y) > 1) st.neck = { at: at0, x: nx, y: ny, tip: 0 };
  if (st.neck.tip === 0) Object.assign(st.neck, { tip: 1, roll: clamp(Math.round(deg * cS / NOD.step) * NOD.step + sw[0], -NOD.max, NOD.max) + 0, nod: clamp(Math.round(deg * nS / NOD.row) + sw[1], -1, 1) + 0 });   // (and goes with the swing: pixel/hunter.js)
  const hx = x0 + bx + st.neck.x, hy = y0 + by + st.neck.y;
  const P0 = { x: x0, g: y0 / TILT, u: 0 };
  const toViewer = n > 0.3, away = n < -0.3;

  // ---- the coat's tails. Base: long, as before. Mourncaller: longer and wider, a robe's back. Gloamblade:
  // narrower panels, cut further apart, that whip after him.
  const TAIL = { base: [3, 1.8, 2.6, 1.6, 0.8, 1.1], mourn: [3.6, 1.9, 3, 1.7, 0.95, 1.2], gloam: [2.6, 2.3, 2.2, 1.9, 1, 1.5] }[job];
  const tail = (arr, sd, len) => arr.map((q, i) => add(toViewer ? loc(-1.2, sd * (TAIL[0] + i * TAIL[1]), hip + 0.5) : loc(-1.2 - i * TAIL[5], sd * (TAIL[2] + i * TAIL[3]), hip + 0.5), vec(q, arr[0], len)));
  const tailCol = () => (arm8 === 'helm' && job === 'gloam' ? R.lining : R.coat);
  const skirt = () => {
    const len = TAIL[4], tl = tail(J.tailL, -1, len).map(q => add(q, P0)), tr = tail(J.tailR, 1, len).map(q => add(q, P0)), k = tl.length - 1;
    const gap = job === 'gloam' ? 0.18 : 0;   // (the Gloamblade's tails are split right up to the belt)
    const mid = tl.map((q, i) => ({ x: (q.x + tr[i].x) / 2, g: (q.g + tr[i].g) / 2, u: (q.u + tr[i].u) / 2 + i * 0.7 }));
    for (const q of [...tl, ...tr, ...mid]) q.u = Math.max(job === 'mourn' ? 1 : 2, q.u);
    for (const [edge, lit] of [[tl, true], [tr, false]]) {
      prPart();
      const m2 = gap ? mid.map((q, i) => ({ x: q.x + (edge[i].x - q.x) * gap * (i ? 1 : 0.4), g: q.g + (edge[i].g - q.g) * gap * (i ? 1 : 0.4), u: q.u })) : mid;
      const cl = toViewer ? R.lining : tailCol(), h0 = Q(edge[k]), h1 = Q(m2[k]), hem = [];
      const tears = job === 'mourn' ? 6 : 5;
      for (let t = 1; t < tears; t++) hem.push({ x: h0.x + (h1.x - h0.x) * t / tears, y: h0.y + (h1.y - h0.y) * t / tears + (t % 2 ? -2.2 : 0.8) * (job === 'gloam' ? 0.5 : 1) });
      prPoly([...edge.map(Q), ...hem, ...m2.slice().reverse().map(Q)], cl, 0.55);
      const fold = edge.map((q, i) => ({ x: q.x * 0.45 + m2[i].x * 0.55, g: q.g * 0.45 + m2[i].g * 0.55, u: q.u * 0.45 + m2[i].u * 0.55 }));
      for (let i = 1; i < k; i++) prLine(Q(fold[i]), Q(fold[i + 1]), cl.sep, true);
      const out = edge.map((q, i) => ({ x: q.x * 0.82 + m2[i].x * 0.18, g: q.g * 0.82 + m2[i].g * 0.18, u: q.u * 0.82 + m2[i].u * 0.18 }));
      if (lit === (c >= -0.3)) for (let i = 1; i < k; i++) prLine(Q(out[i]), Q(out[i + 1]), cl.l, true);
    }
  };
  // ---- the Mourncaller's robe: from his hips to his ankles, all the way round, split up the front so a stride shows.
  const robe = () => {
    if (job !== 'mourn') return;
    const lowCut = sp ? Math.max(2, hip * 0.35) : 1.2;
    const sway = run ? Math.sin((f.gait / 8) * TAU) * 1.2 : 0;
    const ring = (u, rf, rs, dx) => [...Array(16)].map((_, i) => { const t = i / 16 * TAU, fw = Math.cos(t) * rf, sd = Math.sin(t) * rs; return { t, p: add(add(P0, locS(fw + dx, sd, u)), { x: Math.round(cS * pt * 0.4), g: 0, u: 0 }), near: nS * Math.cos(t) * rf + cS * Math.sin(t) * rs }; });
    const top = ring(hip + 0.5, 3, 4.4, 0), hem = ring(lowCut, 5, 6.4, sway);
    const scr = r => r.map(q => ({ ...Q(q.p), near: q.near, t: q.t }));
    const T = scr(top), H = scr(hem);
    const all = [...T, ...H];
    // its outline: the hull of both rings, with a torn hem
    const hull = (() => {
      const p = all.slice().sort((a, b) => a.x - b.x || a.y - b.y), half = list => { const o = []; for (const q of list) { while (o.length > 1 && (o[o.length - 1].x - o[o.length - 2].x) * (q.y - o[o.length - 2].y) - (o[o.length - 1].y - o[o.length - 2].y) * (q.x - o[o.length - 2].x) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
      return [...half(p), ...half(p.slice().reverse())];
    })();
    const jag = hull.map((q, i) => (H.includes(q) ? { x: q.x, y: q.y + ((i * 7) % 3 === 0 ? -1.6 : 0.4) } : q));
    prPart(); prPoly(jag, R.coat, 0.45);
    // folds falling from the sash, lit on the side toward the light
    for (const t of [0.6, 1.4, 2.2, 3.1, 4.0, 4.9, 5.7]) {
      const i = Math.round(t / TAU * 16) % 16, a0 = T[i], b0 = H[i];
      if (a0.near < -1.2) continue;
      prLine(a0, b0, Math.cos(t + 0.6) > 0.3 ? R.coat.l : R.coat.sep, true);
    }
    // the split up the front, showing the lining
    if (nS > -0.4) {
      const fr = Math.round((Math.atan2(0, 1)) / TAU * 16), a1 = add(add(P0, locS(3.2, 0, hip - 3)), { x: 0, g: 0, u: 0 }), b1 = add(add(P0, locS(5.2 + sway, 0, lowCut + 0.4)), { x: 0, g: 0, u: 0 });
      const spread = run ? 1.6 + Math.abs(sway) : 0.8, A = Q(a1), B1 = Q(b1), side = Q(add(b1, locS(0, spread, 0))), side2 = Q(add(b1, locS(0, -spread, 0)));
      prPart(); prPoly([A, side, side2], R.lining, 0.2);
      void fr;
    }
  };

  const shoulder = sd => add(loc(0, sd * (job === 'gloam' ? 4.4 : 4.8), hip + 5.6 - breath), { x: x0 + bx, g: (y0 + by) / TILT, u: 0 });
  const onChest = (fw, sd, u) => add(loc(fw, sd, hip + u - breath), { x: x0 + bx, g: (y0 + by) / TILT, u: 0 });
  const AB = { c, n, lean: pt, p: onChest, at: (fw, sd, u) => Q(onChest(fw, sd, u)), near: (fw, sd) => n * fw + c * sd, x: (fw, sd) => c * fw - n * sd, g: (fw, sd) => n * fw + c * sd };   // (lean: how far his shoulders tip forward)
  const mix = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, g: p.g + (q.g - p.g) * t, u: p.u + (q.u - p.u) * t });
  const hand = {}, arms = {}, rest = f.stance === 'stand' && job !== 'gloam' ? f.rest : 0;
  window.JOB_TICK = f.tick;
  for (const [k, sd] of [['L', -1], ['R', 1]]) {
    const s0 = shoulder(sd);
    let el, ha;
    if (f.stance === 'stand') {
      el = add(s0, loc(-1, sd * 1.7, -4.2));
      ha = add(s0, sd > 0 ? loc(1.2, 1.5, -8.2) : job === 'gloam' ? loc(0.8, -0.8, -8.4) : loc(1.6, 0.6, -6.6));
      if (sd > 0) {
        const q = Math.sin(Math.PI * rest);
        el = mix(el, add(s0, loc(1.2 + q, 1.8 + q, -4.6)), rest); ha = add(mix(ha, add(s0, loc(3.4, 0.8, -1.2)), rest), loc(q * 2.4, q * 2, q * 1.5));
      }
    } else { el = add(s0, vec(J['el' + k], J['sh' + k], HUN.arm)); ha = add(s0, vec(J['ha' + k], J['sh' + k], HUN.arm)); }
    hand[k] = ha;
    arms[k] = {
      pts: [s0, el, ha],
      near: ha.g - y0 / TILT + (c * sd > 0.3 ? 3 : c * sd < -0.3 ? -4 : 0) - by / TILT > (n < -0.3 ? 1.5 : -1),
      f: () => jobArm(P, Q(s0), Q(el), Q(ha), sd, Q(add(el, loc(-2.4, sd * 2, 1)))),
    };
  }
  st.hand = Q(hand.L);

  // blade, as the game does it
  let bd = vec(J.tip, J.grip, HUN.blade / (BODY.blade * S));
  const gl = hand.R;
  let twirl = null;
  if (job === 'mourn' && f.stance === 'stand') bd = { x: c * 2.4, g: n * 2, u: HUN.blade * 0.96 };
  // the Gloamblade lets the sword hang at ease, its point trailing behind him near the floor
  if (job === 'gloam' && f.stance === 'stand') bd = { x: -c * 17, g: -n * 14, u: -12 };
  if (rest) {
    const Bl = HUN.blade, [ox, ou] = HUN.rest[f.dB], a0 = Math.atan2(bd.u, bd.x), a1 = Math.atan2(ou, ox), way = ox < 0 ? 1 : -1;
    const turn = way * ((((a1 - a0) * way) % TAU + TAU) % TAU + TAU), e = smooth(rest), flat = Math.min(1, e * 3);
    const A = a0 + turn * e + way * -(f.tap || 0), L = lerp(Math.hypot(bd.x, bd.u), Bl, flat);
    if (rest < 1) twirl = { A, back: turn * (e - smooth(Math.max(0, rest - 0.15))), L };
    bd = { x: Math.cos(A) * L, g: bd.g * (1 - flat), u: Math.sin(A) * L };
  }
  { const BK = job === 'gloam' && window.JOB_BLADE_K || 1; if (BK !== 1) bd = { x: bd.x * BK, g: bd.g * BK, u: bd.u * BK }; }
  let blade = null;
  const weapon = () => {
    const a0 = PR.cur, sk = sheathLen(P); blade = (job === 'mourn' && !P.lent ? jobScythe : hunterSword)(Q(gl), Q(add(gl, { x: bd.x * sk, g: bd.g * sk, u: bd.u * sk })), P, f.hot, f.tick, c); blade.ids = [a0 + 1, PR.cur];
    const motes = job === 'gloam' && typeof JOB !== 'undefined' ? JOB.motes : 0;
    // (P.inkBlade: the Ronin General's ink weapons, set only in their looks in jobs/ronin.js: no violet smoke on them)
    if (job === 'gloam' && !P.lent && !P.inkBlade) {
      // a ribbon of violet smoke coiled round the blade, crawling toward the point; thicker with every mote
      const A = blade[0], Bq = blade[1], bx = Bq.x - A.x, by = Bq.y - A.y, BL = Math.hypot(bx, by) || 1, px = -by / BL, py = bx / BL, amp = 1.4 + motes * 0.35;
      for (let i = 0; i <= 14; i++) {
        const u = 0.12 + 0.88 * i / 14, w = Math.sin(u * 11 - f.tick * 0.9), x = A.x + bx * u + px * w * amp, y = A.y + by * u + py * w * amp - 0.5;
        const front = Math.cos(u * 11 - f.tick * 0.9) > 0;
        if (front || i % 2) prDot({ x, y }, PK(front ? (u > 0.7 ? '#c9b4ff' : '#8a52ff') : '#3a1680'));
      }
      // a wisp curling up off the point
      const wk = (f.tick * 0.12) % 1, wx = Bq.x + Math.sin(f.tick * 0.5) * 1.5, wy = Bq.y - 1 - wk * 5;
      if (wk < 0.8) { prDot({ x: wx, y: wy }, PK('#8a52ff')); prDot({ x: wx + 1, y: wy - 1 }, PK('#3a1680')); }
    }
    // (Kindled, at full motes: the shadow blade half-forms over the sword and burns there: jobs/powers.js)
    const SH = job === 'gloam' ? Math.max(window.JOB_SHADE || 0, typeof JOB !== 'undefined' && JOB.kindleK ? JOB.kindleK * 0.55 : 0) : 0;
    if (SH > 0.02) {
      // the shadow blade: the gathered shadows close over the sword and form a blade of black fire twice its
      // length, its edges licking like flame, a violet rim and a hot line down the middle
      const A = blade[0], Bq = blade[1], dx = Bq.x - A.x, dy = Bq.y - A.y, BL = Math.hypot(dx, dy) || 1, ux = dx / BL, uy = dy / BL, nx = -uy, ny = ux;
      const len = BL * (1 + SH), wide = 1.2 + SH * 4.2, left = [], right = [], tk = f.tick;
      for (let i = 0; i <= 12; i++) {
        const u = i / 12, d = BL * 0.08 + len * 0.92 * u, w = wide * (1 - u * 0.55) * (1 + 0.28 * Math.sin(u * 13 - tk * 1.7)) + (i % 3 === 1 ? 0.8 * SH * Math.max(0, Math.sin(tk * 1.3 + i)) : 0);
        left.push({ x: A.x + ux * d + nx * w, y: A.y + uy * d + ny * w }); right.push({ x: A.x + ux * d - nx * w * 0.85, y: A.y + uy * d - ny * w * 0.85 });
      }
      const tip = { x: A.x + ux * (len + 2.5 * SH), y: A.y + uy * (len + 2.5 * SH) };
      prPart(); prPoly([...left, tip, ...right.reverse()], { d: PK('#04020a'), m: PK('#0d0520'), l: PK('#1c0b44'), h: PK('#3a1a86'), sep: PK('#020106') }, 0.3);
      const rim = PK('#7040e0'), hot = PK('#b898ff');
      for (let i = 0; i < 12; i++) if ((i + Math.floor(tk * 1.5)) % 3) prLine(left[i], left[i + 1], rim, true);
      for (let i = 0; i < 12; i++) if ((i + Math.floor(tk * 1.5)) % 4 === 0) prLine(right[11 - i], right[10 - i] || tip, PK('#3a1a86'), true);
      for (let i = 0; i < 10; i++) { const u = ((i * 0.37 + tk * 0.07) % 1), ph = (tk * 0.21 + i * 0.53) % 1, d = len * u, sd = i % 2 ? 1 : -1, off = wide + 1 + ph * 4;
        if (ph < 0.8) prDot({ x: A.x + ux * d + nx * sd * off - ux * ph * 2, y: A.y + uy * d + ny * sd * off - uy * ph * 2 - ph * 3 }, PK(ph < 0.35 ? '#3a1a86' : '#1c0b44')); }
      prLine(left[12], tip, rim, true); prDot(tip, hot);
      // the hot line down the middle, flickering in and out
      for (let i = 1; i < 11; i++) if ((i + Math.floor(tk * 2)) % 4) { const u = i / 12, d = BL * 0.08 + len * 0.92 * u; prDot({ x: A.x + ux * d, y: A.y + uy * d }, u < 0.6 ? hot : rim); }
      // licks of black flame tearing off the edges
      for (let i = 0; i < 4; i++) { const u = 0.25 + i * 0.18, d = len * u, s = i % 2 ? 1 : -1, ph = (tk * 0.5 + i * 0.37) % 1, b0 = { x: A.x + ux * d + nx * s * wide, y: A.y + uy * d + ny * s * wide };
        if (ph < 0.7) { const b1 = { x: b0.x + nx * s * (1.5 + ph * 3) - ux * ph * 3, y: b0.y + ny * s * (1.5 + ph * 3) - uy * ph * 3 - ph * 2 }; prPart(); prCap(b0, b1, 0.8 * (1 - ph), 0.2, { d: PK('#04020a'), m: PK('#0d0520'), l: PK('#24104e'), h: PK('#7040e0'), sep: PK('#020106') }, 0.6); } }
    }
    for (let i = 0; i < motes; i++) {
      // motes of darkness circling the blade, one for every hit, up to five
      const t = 0.25 + 0.15 * i, A = blade[0], Bq = blade[1], ang = f.tick * 0.55 + i * TAU / 5;
      const x = A.x + (Bq.x - A.x) * t + Math.cos(ang) * 3.2, y = A.y + (Bq.y - A.y) * t + Math.sin(ang) * 1.6 - 1;
      prPart(); prDot({ x, y }, PK('#07040f')); prDot({ x: x + 1, y }, PK('#1a0e3c')); prDot({ x, y: y - 1 }, PK('#7a5cff'));
    }
  };

  const [tv, tf] = VIEW8[f.dB], [hv, hf] = VIEW8[f.dH];
  const posedLegs = () => {
    const leg = (F, sd) => {
      const hp = add(P0, locS(0, sd * 1.9, hip - 0.4)), an = locS(F.x, F.y * (0.4 + 0.6 * Math.abs(nS)), F.u + 1.7), back = F.x < sp.f - 3;
      const pole = locS(1, sd * 0.18, back && hip < 9 ? -0.6 : 0.2);
      const k = ik2({ x: hp.x, y: hp.g, u: hp.u }, { x: an.x, y: an.g, u: an.u }, 8, 8, { x: pole.x, y: pole.g, u: pole.u });
      const G3 = p => ({ x: p.x, g: p.y, u: Math.max(1.3, p.u) }), kn = G3(k.mid), ft = G3(k.end);
      const toe = add(ft, F.u > 1.5 && back ? locS(1.2, 0, -1.8) : locS(2.6, sd * 0.4, -0.3));
      toe.u = Math.max(1.1, toe.u);
      return { hp, kn, ft, toe, g: hp.g * 0.3 + ft.g * 0.7 };
    };
    const two = [leg(sp.L, -1), leg(sp.R, 1)].sort((p, q) => p.g - q.g);
    two.forEach((l, i) => {
      const dark = !i && Math.abs(cS) > 0.3, T = dark ? R.legsD : R.legs, Bt = dark ? R.greaveD : R.greave;
      const H = Q(l.hp), K = Q(l.kn), F = Q(l.ft), W = Q(l.toe);
      const thin = job === 'gloam' ? 0.85 : 1;
      prPart(); prCap(H, K, 2.5 * thin, 1.9 * thin, T);
      prPart(); prCap(F, W, 1.5, 1.2, Bt);
      prPart(); prCap(K, F, 2.1 * thin, 1.5 * thin, Bt);
      prDot({ x: K.x - 0.6, y: K.y - 0.6 }, Bt.h);
      if (job === 'gloam' && nS > -0.5) gearKnee(P, K, Q(add(l.kn, locS(2.2, 0, 2.6))), dark);
    });
  };
  const drawLegs = () => { if (sp) { posedLegs(); return; } prPart(); prArt(job === 'gloam' ? gearLegs(legs.rows, VIEW8[f.dL][0]) : legs.rows, legs.chars, -legs.rows[0].length / 2, -tall, legs.flip); };
  const torso = () => {
    prPart();
    P.torso[tv].forEach((row, r) => {
      if (sp && r > HUN.chest + Math.max(2, Math.round(hip * 0.4))) return;
      const k = clamp((HUN.chest - r) / 7, 0, 1), x = x0 + Math.round(bx * k) - 7, y = y0 - (hip + HUN.chest) + r + Math.round(by * k) + (r < 5 ? breath : 0);
      if (by < 0 && r < HUN.chest) prArt([row], chars, x, y + 1, tf);
      prArt([row], chars, x, y, tf);
    });
  };
  const headY = -(hip + 24) + hy + breath, headX = hx - 8;
  st.at = { hx: headX, hy: headY, cx: x0 + bx, cy: y0 + by - hip + breath, b: f.dB, h: f.dH, l: f.dL, st: f.stance, roll: st.neck.roll, nod: st.neck.nod };
  const headArt = hunterHead(hv, hf, st.neck.roll, st.neck.nod, P.headMaps);
  const tip = st.neck.roll * Math.PI / 180, hC = Math.cos(tip), hN = Math.sin(tip);
  const onHead = (x, y) => ({ x: hx + x * hC - (y - HEAD_PIVOT[1]) * hN, y: headY + HEAD_PIVOT[1] + x * hN + (y - HEAD_PIVOT[1]) * hC });
  const cH = Math.cos(f.dH * DIR_ANG), nH = Math.sin(f.dH * DIR_ANG);
  const headPt = (fw, sd, u) => onHead(cH * fw - nH * sd, 8 - u + (nH * fw + cH * sd) * TILT * 0.25 + st.neck.nod);
  const horns = under => { if (P.helm) gearHorns(P, headPt, cH, nH, under); };
  const head = () => {
    horns(true);
    prPart(); prArt(headArt, chars, headX - HEAD_PAD, headY - HEAD_PAD);
    jobHeadGear(P, headPt, cH, nH, false);
    horns(false);
  };
  const shoulders = (front) => jobShoulders(P, AB, front, toViewer, away);
  const collar = under => jobCollar(P, AB, under);

  bd = bladeInSight(st, f, bd, gl, { cx: x0 + bx, cg: (y0 + by) / TILT, hip, away, still: !rest && !twirl, Q });   // (pixel/hunter.js)
  const wMid = add(gl, { x: bd.x * 0.5, g: bd.g * 0.5, u: bd.u * 0.5 });
  const wNear = wMid.g - (y0 + by) / TILT > (away ? 2 : -1);
  // (from behind there is no face to cover: there the blade goes over his head if it is nearer than he is)
  const overFace = (rest > 0 && c < -0.5) || !away && segDist({ x: hx, y: headY + (P.helm ? 12 : 13) }, Q(gl), Q(add(gl, bd))) < (job === 'mourn' ? 9 : 8);

  gearWings(P, AB, Q, f, false, toViewer, away, st);
  if (toViewer) skirt();
  collar(true);
  shoulders(false);
  for (const k of ['L', 'R']) if (!arms[k].near) arms[k].f();
  if (!wNear || overFace) weapon();
  if (!toViewer && !away) skirt();
  gearSheath(P, AB, true);
  drawLegs();
  if (away) skirt();
  robe();
  torso();
  gearSheath(P, AB, false);
  jobChest(P, AB, toViewer, away);
  const blots = k => { const [A, E, H] = arms[k].pts.map(Q), F = { x: hx, y: headY + 13 }; return Math.min(segDist(F, A, E), segDist(F, E, H)) < 8; };
  const over = k => hand[k].u > hip + 9 && !(job === 'gloam' && blots(k));
  for (const k of ['L', 'R']) if (arms[k].near && !over(k)) arms[k].f();
  collar(false);
  shoulders(true);
  // (from behind, the wings cover his back, arms and shoulders, and only his head goes over them)
  gearWings(P, AB, Q, f, true, toViewer, away, st);
  head();
  for (const k of ['L', 'R']) if (arms[k].near && over(k)) arms[k].f();
  if (wNear && !overFace) weapon();

  st.glow = []; st.fx = [];
  const rnd = k => { const v = Math.sin((f.tick + 1) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ember = (x, y, b, a) => st.fx.push({ x: Math.round(x), y: Math.round(y), c: P.soul[b], a });
  if (blade && !(P.inkBlade && !P.lent)) {   // (the ink weapons, jobs/ronin.js: no job embers or glow along the blade; ink drips instead)
    const [p, q] = blade;
    for (const t of [0.15, 0.5, 0.85]) st.glow.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, r: f.hot ? 7 : 5, a: f.hot ? 0.13 : 0.06, c: P.edgeGlow });
    for (let k = 0, m = f.hot ? 11 : 4; k < m; k++) {
      const t = rnd(k), up = rnd(k + 40) * (f.hot ? 5 : 4);
      ember(p.x + (q.x - p.x) * t + (rnd(k + 20) - 0.5) * 4, p.y + (q.y - p.y) * t - up, up < 1.6 ? 1 : 0, 1 - up / 6);
    }
  }
  if (twirl) {
    const h = Q(gl);
    for (let j = 1; j <= 14; j++) {
      const A = twirl.A - twirl.back * j / 14;
      for (const [r, b] of [[0.97, 2], [0.86, 1], [0.72, 0]]) if (j < 14 * r) ember(h.x + Math.cos(A) * twirl.L * r, h.y - Math.sin(A) * twirl.L * r, b, 0.85 * (1 - j / 15));
    }
  }
  const gh = Q(hand.L);
  if (job === 'gloam') for (let k = 0; k < 4; k++) { const up = rnd(k + 80) * 6; st.fx.push({ x: Math.round(gh.x + (rnd(k + 90) - 0.5) * 4), y: Math.round(gh.y - 1 - up), c: up < 2.5 ? '#9a80ff' : '#4a30c0', a: 0.9 - up / 8 }); }
  if (arms.L.near) {
    st.glow.push({ x: gh.x, y: gh.y, r: 4, a: f.hot ? 0.22 : 0.12, c: P.edgeGlow });
    for (let k = 0; k < 3; k++) { const up = rnd(k + 60) * 5; ember(gh.x + (rnd(k + 70) - 0.5) * 3, gh.y - 1 - up, up < 2 ? 1 : 0, 0.9 - up / 7); }
  }
  // his eyes: dark until he uses his power, then they burn cold blue (always, inside the Mourncaller's hood)
  const burn = f.hot || job === 'mourn';
  if (burn && !f.blink && n > -0.3) {
    const hc = Math.cos(f.dH * DIR_ANG);
    headArt.forEach((row, y) => [...row].forEach((ch0, x) => {
      if (ch0 !== 'i') return;
      const ex = headX - HEAD_PAD + x, ey = headY - HEAD_PAD + y;
      ember(ex, ey, 1, f.hot ? 0.85 : 0.6);
      if (f.hot && Math.abs(hc) > 0.5) ember(ex - Math.sign(hc), ey - 1, 0, 0.45);
      if (job === 'mourn') st.glow.push({ x: ex, y: ey, r: 3, a: 0.1, c: P.edgeGlow });
    }));
  }
  // knocked over: the body as drawn, turned about his hips (see pixel/hunter.js)
  if (f.roll) prRoll(f.roll, x0, y0 - hip, [...st.glow, ...st.fx], y0, blade && blade.ids);
  gearEdge(P);
  return sprKeep(st, true, opts.tint, opts.rim);
}

// ---------------------------------------------------------------- arms
// Base: long coat sleeves, a bare sword hand, and the black glove of the hand that raises the dead.
// Mourncaller: wide sleeves that flare at the cuff, lined. Gloamblade: slim plate, no bulk.
function jobArm(P, A, E, H, sd, tipP) {
  const R = P.R, at = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }), job = P.job;
  prPart();
  if (job === 'gloam') {
    const I = R.iron;
    prCap(A, E, 1.5, 1.3, R.coat);
    prPart(); prEll({ x: A.x, y: A.y - 0.3 }, 1.9, 1.6, I);
    prPart(); prCap(at(E, H, 0.08), at(E, H, 0.8), 1.7, 1.25, I);
    prLine(at(E, H, 0.1), at(E, H, 0.72), PK(P.soul[sd > 0 ? 1 : 0]), true);
    // a short fin off the elbow
    prPart(); prCap(E, at(E, tipP, 0.7), 1, 0.3, I); prDot(at(E, tipP, 0.7), I.h);
    prPart(); prEll(H, 1.25, 1.2, sd > 0 ? I : R.glove);
    prDot(H, PK(P.soul[sd > 0 ? 0 : 1]));
    if (sd < 0) jobShadowArm(E, H, at);
    return;
  }
  const wide = job === 'mourn';
  prCap(A, E, 1.8, wide ? 1.9 : 1.5, R.sleeve);
  prEll({ x: A.x, y: A.y - 0.4 }, 2.2, 1.9, R.sleeve);
  if (wide) {
    // the sleeve widens past the elbow and hangs open, its lining showing at the cuff
    prPart(); prCap(E, at(E, H, 0.72), 1.9, 2.8, R.sleeve, 0.7);
    const cuff = at(E, H, 0.72);
    prLine({ x: cuff.x - 1.5, y: cuff.y + 0.8 }, { x: cuff.x + 1.5, y: cuff.y + 0.8 }, R.lining.l, true);
  } else {
    prCap(E, at(E, H, 0.62), 1.5, 1.45, R.sleeve);
  }
  prPart();
  if (sd > 0) {
    if (!wide) { prCap(at(E, H, 0.6), at(E, H, 0.85), 1.2, 1.1, R.strap); prPart(); }
    prEll(H, 1.15, 1.15, R.hand);
  } else {
    prCap(at(E, H, wide ? 0.7 : 0.55), at(E, H, 0.85), 1.5, 1.3, R.glove);
    prPart(); prEll(H, 1.35, 1.3, R.glove);
    prDot(H, PK(P.soul[1]));
  }
}

// The Gloamblade's off arm, taken by the shadows: black smoke wrapped round it from the elbow down, flickering,
// with tongues of it licking up off the hand. It moves every frame, so it never looks painted on.
const SHADOW_ARM = { d: PK('#04020a'), m: PK('#0c0720'), l: PK('#2c1460'), h: PK('#9a6cff'), sep: PK('#020106'), rgb: [12, 7, 32] };
const SHADOW_GLOW = { vein: PK('#d8c8ff'), glow: PK('#8a52ff'), deep: PK('#3a1680') };
function jobShadowArm(E, H, at) {
  const tk = window.JOB_TICK || 0, dx = H.x - E.x, dy = H.y - E.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  for (let k = 0; k < 5; k++) {
    const t = 0.05 + k * 0.22, p = at(E, H, Math.min(1, t)), j = Math.sin(tk * 0.9 + k * 1.9), side = k % 2 ? 1 : -1;
    const a = { x: p.x + nx * side * 1.6, y: p.y + ny * side * 1.6 }, b = { x: a.x + nx * side * (1.6 + j) + j * 0.5, y: a.y - 2.2 - Math.abs(j) * 1.4 };
    prPart(); prCap(a, b, 1.3, 0.4, SHADOW_ARM, 0.6);
  }
  for (let k = 0; k < 3; k++) {
    const j = Math.sin(tk * 1.1 + k * 2.3), a = { x: H.x + (k - 1) * 1.2, y: H.y - 0.6 }, b = { x: a.x + j * 1.2, y: a.y - 3 - (k === 1 ? 1.5 : 0) - Math.abs(j) };
    prPart(); prCap(a, b, 1, 0.3, SHADOW_ARM, 0.6); prDot(b, SHADOW_ARM.h);
  }
  // black thorns curling back off the forearm, like the shadow is growing out of him
  for (let k = 0; k < 2; k++) {
    const t = 0.35 + k * 0.3, p = at(E, H, t), j = Math.sin(tk * 0.7 + k * 2.6), sd = k ? 1 : -1;
    const m = { x: p.x + nx * sd * 2.6 - dx / L * 1.2, y: p.y + ny * sd * 2.6 - 1.6 }, tip = { x: m.x + nx * sd * 1.4 - dx / L * (2.4 + j * 0.6), y: m.y - 2.4 + j * 0.5 };
    prPart(); prCap(p, m, 0.9, 0.5, SHADOW_ARM, 0.6); prCap(m, tip, 0.5, 0.2, SHADOW_ARM, 0.6); prDot(tip, SHADOW_ARM.h);
  }
  // a violet glow round the forearm, in broken strands that crawl toward the hand
  for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {
    const t = ((k / 6 + tk * 0.04 * (sd > 0 ? 1 : 1.3)) % 1), q = at(E, H, t), q2 = at(E, H, Math.min(1, t + 0.1)), o = 2.1 + 0.4 * Math.sin(tk + k);
    if ((k + (sd > 0 ? 0 : 1)) % 2) continue;
    prLine({ x: q.x + nx * sd * o, y: q.y + ny * sd * o }, { x: q2.x + nx * sd * o, y: q2.y + ny * sd * o }, t > 0.6 ? SHADOW_GLOW.vein : SHADOW_GLOW.glow);
  }
  // glowing violet veins down the arm to the hand, pulsing
  const pulse = (Math.sin(tk * 0.8) + 1) / 2;
  let prev = E;
  for (let k = 1; k <= 4; k++) {
    const q = at(E, H, k / 4), zz = (k % 2 ? 1 : -1) * 0.7, cur = { x: q.x + nx * zz, y: q.y + ny * zz };
    prLine(prev, cur, k > 2 || pulse > 0.4 ? SHADOW_GLOW.vein : SHADOW_GLOW.glow, true); prev = cur;
  }
  prDot(H, SHADOW_GLOW.vein); prDot({ x: H.x + 1, y: H.y }, SHADOW_GLOW.glow); prDot({ x: H.x - 1, y: H.y }, SHADOW_GLOW.glow);
  // now and then a crackle of lightning jumps off the fingers
  if (((tk * 0.35) | 0) % 3 === 0) {
    const s1 = Math.sin(tk * 3.1), a1 = { x: H.x + 1.5 + s1, y: H.y - 2 }, a2 = { x: a1.x - 1.5, y: a1.y - 2 }, a3 = { x: a2.x + 1.2 + s1, y: a2.y - 1.5 };
    prLine(H, a1, SHADOW_GLOW.vein); prLine(a1, a2, SHADOW_GLOW.vein); prLine(a2, a3, SHADOW_GLOW.glow);
  }
}

// ---------------------------------------------------------------- what each look adds
// On the head (after it is drawn): the Mourncaller's hoods.
function jobHeadGear(P, at, c, n, under) {
  if (P.job !== 'mourn') return;
  if (P.armour === 'hide') {
    // a wolf's pelt worn as the hood: ears laid back, a ruff of fur round his face, and the wolf's own eyes and
    // upper fangs over his brow
    const F = P.R.fur, Bn = P.R.bone, fwd = n > -0.45, side = Math.abs(c) > 0.5;
    for (const sd of [-1, 1]) { prPart(); prCap(at(-1.4, sd * 3.6, 6.2), at(-6, sd * 4.6, 8.4), 1.5, 0.4, P.R.hood); prLine(at(-1.6, sd * 3.6, 6.8), at(-5.4, sd * 4.4, 8.2), P.R.hood.h, true); }
    if (side && fwd) { prPart(); prCap(at(3.4, 0, 3), at(7.6, 0, 2), 1.6, 1.1, P.R.hood, 0.7); prLine(at(3.6, 0, 3.8), at(7.4, 0, 2.8), P.R.hood.h, true); prDot(at(8, 0, 2.2), PK(P.fur[0])); }
    if (fwd) {
      // the ruff: short ash locks round the opening of the hood
      for (let k = 0; k < 9; k++) {
        const t = -1.25 + 2.5 * k / 8, sd = Math.sin(t), up = Math.cos(t);
        if (c * sd < -0.7) continue;
        const r0 = at(4.2, sd * 5.4, -6 + up * 7.4), r1 = at(4.6, sd * 6.6, -7 + up * 8.6);
        prPart(); prCap(r0, r1, 0.9, 0.4, F, 0.6); prDot(r1, F.h);
      }
      for (const sd of [-1, 1]) {
        if (c * sd < -0.6) continue;
        prDot(at(4.6, sd * 2.2, 2.8), PK(P.soul[1]));
        prPart(); prCap(at(5, sd * 1.5, 1), at(5.2, sd * 1.6, -1.4), 0.6, 0.3, Bn);
      }
    }
  } else if (P.armour === 'plate') {
    // the drowned bell's hood: a bronze circlet sunk with verdigris, and a veil of short chains over his brow
    const Bz = P.R.bronze, fwd = n > -0.3;
    const ring = [...Array(13)].map((_, i) => { const t = (i / 12) * TAU; return at(Math.cos(t) * 5.4, Math.sin(t) * 6.2, 1.2); });
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * TAU, near = n * Math.cos(a0) + c * Math.sin(a0);
      if (near < -0.3) continue;
      prPart(); prCap(ring[i], ring[i + 1], 0.8, 0.8, Bz, 0.6);
    }
    for (const sd of [-1, 1]) {
      if (c * sd < -0.6) continue;
      const top = at(3.4, sd * 5, 0.6), low = at(3.6, sd * 5.4, -4.4);
      prLine(top, low, PK(P.bronze[2])); prDot(low, PK(P.bronze[3])); prDot(at(3.5, sd * 5.2, -2), PK(P.verd[2]));
    }
    prDot(at(5.6, 0, 2), PK(P.verd[2]));
  } else if (P.armour === 'shroud') {
    // a veil of her silk over the hood, and her eyes across its brow: a row of small lights
    const F = P.R.fur, fwd = n > -0.4;
    for (const sd of [-1, 1]) {
      if (c * sd < -0.6) continue;
      for (const [f, u, len] of [[3.2, 1.4, 5.6], [1.4, 1.8, 6.6], [-0.6, 2, 7.2]]) { const a = at(f, sd * 5.6, u), b = at(f + 0.2, sd * 6, u - len); prLine(a, b, f > 2 ? F.m : F.l, true); prDot(b, F.h); }
    }
    if (fwd) for (const [o, u] of [[-2.6, 3.4], [-0.9, 4], [0.9, 4], [2.6, 3.4]]) { if (c * o < -1.6) continue; prDot(at(5.2, o, u), PK(P.soul[Math.abs(o) > 2 ? 1 : 2])); }
  } else if (P.armour === 'vigil') {
    // a watchman's iron brow-band round the hood, with one small lamp burning at the front of it
    const R = P.R.iron;
    const ring = [...Array(13)].map((_, i) => { const t = (i / 12) * TAU; return at(Math.cos(t) * 5.4, Math.sin(t) * 6.2, 2.2); });
    for (let i = 0; i < 12; i++) { const a0 = (i / 12) * TAU; if (n * Math.cos(a0) + c * Math.sin(a0) < -0.3) continue; prPart(); prCap(ring[i], ring[i + 1], 0.9, 0.9, R, 0.6); }
    if (n > -0.3) { const p = at(5.8, 0, 2.4); prDot(p, PK(P.soul[2])); prDot({ x: p.x, y: p.y - 1 }, PK(P.soul[1])); prDot({ x: p.x, y: p.y + 1 }, PK(P.soul[0])); }
  } else if (P.armour === 'mantle') {
    // its horns through the hood, and a crest of feathers down the back of it
    const R = P.R.iron, F = P.R.fur;
    for (const sd of [-1, 1]) {
      if (c * sd > -0.75) { const q = [at(1.4, sd * 4.4, 4.6), at(0.6, sd * 6.6, 7.6), at(2.6, sd * 6.4, 11)]; prPart(); prChain(q, [1.5, 1.2, 0.4], R, 0.8); prLine(q[1], q[2], R.l, true); prDot(q[2], R.h); }
    }
    if (!under && n < 0.5) for (let k = 0; k < 4; k++) { const a = at(-3.6 - k * 0.5, (k - 1.5) * 1.6, 6.6 - k * 0.3), b = at(-7.4 - k * 0.3, (k - 1.5) * 2.2, 3.6 - k); prPart(); prCap(a, b, 1, 0.4, F, 0.6); prDot(b, F.h); }
  } else if (P.armour === 'shed') {
    // the hood is its shed skin, pale and papery: the snake's own head lies along the top of it, eyes lit, and two
    // fangs hang over his brow
    const R = P.R.iron, q = [at(-5.4, 0, 6.4), at(-1.4, 0, 7.8), at(3, 0, 7), at(6.2, 0, 5)];
    prPart(); prChain(q, [1.4, 1.8, 2, 1.2], R, 0.8); prLine(q[0], q[2], R.l, true);
    for (const sd of [-1, 1]) { if (c * sd < -0.6) continue; prDot(at(4.4, sd * 1.6, 6.4), PK(P.soul[2])); if (n > -0.4) { const f0 = at(5.6, sd * 1.4, 3.6); prLine(f0, { x: f0.x, y: f0.y + 2 }, PK(P.fur[3]), true); } }
  } else if (P.armour === 'robe') {
    // a sprig of her blossom tucked into the hood at his left temple
    if (c > -0.6 && n > -0.5) {
      const F = P.R.fur, p = at(3.6, -5.6, 3.4);
      prLine(at(2.4, -5.4, 0.6), p, PK(P.coat[4]), true);
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) prDot({ x: p.x + dx, y: p.y + dy }, F.l);
      prDot(p, F.h); prDot({ x: p.x - 1, y: p.y + 3 }, F.l);
    }
  }
}

// What stands on his shoulders. front: the part drawn after the body.
function jobShoulders(P, B, front, toViewer, away) {
  const s = (sd, f, o, u) => { const q = B.at(f, sd * o, u); q.y -= B.c * sd * (o - 4.6) * TILT * 0.75; return q; };
  const near = sd => B.near(0, sd) > -0.2;
  for (const sd of [-1, 1]) {
    if (near(sd) !== front) continue;
    if (P.job === 'gloam') {
      const R = P.ironR;
      if (P.armour === 'hide') {
        if (sd > 0) {
          const out = (Math.round(Math.atan2(B.n, B.c) / DIR_ANG) + 2 + 8) % 8, [v, flip] = VIEW8[out === 2 ? 1 : out], art = WOLF_SKULL[v], A = B.at(0.2, 7.2, 7.6 + 0.6 * B.c);
          prPart(); prArt(art, P.chars.skull, Math.round(A.x) - Math.round(art[0].length / 2), Math.round(A.y) - 4, flip);
        } else gearSlab([s(sd, -2, 4.4, 7), s(sd, 2.2, 4.4, 7), s(sd, -2, 7.6, 8), s(sd, 2.2, 7.6, 8), s(sd, 0, 8.6, 4.6)], R);
      } else if (P.armour === 'plate') {
        if (sd > 0) {
          // one tall, narrow wing swept up and back
          gearSlab([s(sd, -2.6, 4.6, 6.4), s(sd, 2.6, 4.6, 6.4), s(sd, -2.8, 8.6, 5), s(sd, 2.6, 8.8, 4.6), s(sd, 0, 9, 1.6)], R);
          gearSlab([s(sd, -1.6, 5.4, 8), s(sd, 0.8, 6, 8.4), s(sd, -4.8, 10.6, 15.6), s(sd, -6.6, 11, 19.4), s(sd, -3, 8.6, 9.4)], R, 0.1);
          prLine(s(sd, 0.4, 6, 8.4), s(sd, -6.2, 10.8, 18.8), R.h, true);
        } else gearSlab([s(sd, -2, 4.4, 7), s(sd, 2.2, 4.4, 7), s(sd, -2, 7.4, 7.6), s(sd, 2.2, 7.4, 7.6), s(sd, 0, 8.2, 4.4)], R);
      } else if (P.armour === 'shroud') {
        // slim: two thin legs arched over the sword shoulder, and a small cap on each
        if (sd > 0) for (const [a, k, t] of [[[0.4, 5.6, 7.2], [-1.4, 9, 14.4], [2, 12.6, 6.6]], [[-1.6, 5.4, 6.8], [-6, 8.4, 12], [-8, 11.6, 5]]]) {
          const q = [s(sd, ...a), s(sd, ...k), s(sd, ...t)];
          prPart(); prChain(q, [1.1, 0.9, 0.3], R, 0.7); prLine(q[1], q[2], R.l, true); prDot(q[1], R.h);
        }
        gearSlab([s(sd, -2, 4.4, 7), s(sd, 2.2, 4.4, 7), s(sd, -2, 7.6, 7.8), s(sd, 2.2, 7.6, 7.8), s(sd, 0, 8.4, 4.4)], R);
      } else if (P.armour === 'vigil') {
        // one round cracked plate on the sword shoulder
        if (sd > 0) {
          gearSlab([s(sd, -3.4, 4.4, 8), s(sd, 3.4, 4.4, 7.8), s(sd, -4, 8.4, 10.6), s(sd, 4, 8.4, 10.2), s(sd, -3.6, 10.6, 6.4), s(sd, 3.6, 10.6, 6.2), s(sd, 0, 11, 3)], R, 0.5);
          for (const [a, b, q] of [[[-1.6, 8, 10], [0, 9.4, 7.6], 1], [[0, 9.4, 7.6], [-1, 10.4, 5.4], 0], [[0, 9.4, 7.6], [1.6, 10.2, 5.8], 1]]) prLine(s(sd, ...a), s(sd, ...b), PK(P.soul[q]), true);
        } else gearSlab([s(sd, -2, 4.4, 7), s(sd, 2.2, 4.4, 7), s(sd, -2, 7.4, 7.6), s(sd, 2.2, 7.4, 7.6), s(sd, 0, 8.2, 4.4)], R);
      } else if (P.armour === 'mantle') {
        // three slim feathers swept back off the sword shoulder, one off the other
        const F = P.furR;
        for (const [a, b, d] of (sd > 0 ? [[[0.4, 5, 5.6], [-3, 8.8, 5], [-8.6, 11.4, 2.6]], [[0.2, 5, 7], [-2.6, 9, 7.4], [-9.4, 12, 7]], [[0, 5, 8.4], [-2, 8.8, 9.8], [-8, 11.6, 12]]] : [[[0.2, 5, 7], [-2.6, 8.6, 7.2], [-8, 11, 6.4]]])) {
          const q = [s(sd, ...a), s(sd, ...b), s(sd, ...d)];
          prPart(); prChain(q, [1.4, 1.3, 0.4], F, 0.7); prLine(q[0], q[2], F.l, true); prDot(q[2], F.h);
        }
        gearSlab([s(sd, -2.2, 4.4, 8), s(sd, 2.4, 4.4, 7.8), s(sd, 2.6, 8.2, 7.4), s(sd, -2.2, 8.4, 8), s(sd, 0.6, 8.4, 2.4)], R, 0);
      } else if (P.armour === 'shed') {
        // two narrow scales down the sword shoulder, one on the other
        for (const [u, o, w] of (sd > 0 ? [[3.6, 10.4, 2.2], [6.6, 9.4, 2.8]] : [[6, 8.6, 2.2]])) { gearSlab([s(sd, -w, o - 4.6, u + 1.4), s(sd, w, o - 4.6, u + 1.4), s(sd, -w - 0.3, o - 1, u + 0.6), s(sd, w + 0.3, o - 1, u + 0.6), s(sd, 0, o, u - 2.6)], R, 0.5); prDot(s(sd, 0, o - 0.6, u - 1.8), R.h); }
      } else if (P.armour === 'robe') {
        // one narrow lacquered plate hanging flat down the sword arm, laced in pink
        if (sd > 0) {
          gearSlab([s(sd, -2.6, 4.6, 8.2), s(sd, 2.6, 4.6, 8.2), s(sd, -2.8, 8.6, 7.6), s(sd, 2.8, 8.6, 7.6), s(sd, -2.8, 9.8, 1.6), s(sd, 2.8, 9.8, 1.6)], R, 0);
          for (const u of [5.8, 3.4]) prLine(s(sd, -2.2, 9, u), s(sd, 2.2, 9, u), PK(P.lining[1]), true);
        }
      } else if (P.armour === 'helm') {
        // two slim blades on each shoulder, swept back
        for (const [pts, r] of [[[[0, 5, 4.4], [-2.4, 8.8, 3.8], [-7, 11.6, 3]], 1.4], [[[0.4, 5, 6.2], [-1.6, 8.8, 6.2], [-6.4, 11.8, 7.6]], 1.7]]) {
          const q = pts.map(p => s(sd, ...p));
          prPart(); prChain(q, [r, r * 0.8, 0.4], R, 0.7);
          prLine(q[1], q[2], R.h, true);
        }
        gearSlab([s(sd, -2.2, 4.4, 8), s(sd, 2.4, 4.4, 7.8), s(sd, 2.6, 8.4, 7.4), s(sd, -2.2, 8.6, 8), s(sd, 0.6, 8.6, 1.4)], R, 0);
      } else if (sd > 0) {
        // no armour: two thin angled plates on the sword shoulder, and nothing on the other
        gearSlab([s(sd, -2.4, 4.4, 6.6), s(sd, 2.4, 4.4, 6.6), s(sd, -2.6, 8.6, 5.2), s(sd, 2.4, 8.8, 4.8), s(sd, 0, 9, 1.8)], R);
        gearSlab([s(sd, -2, 4.6, 8.4), s(sd, 2.2, 4.6, 8.2), s(sd, -4.6, 10.6, 9.6), s(sd, 1.6, 10, 7.2), s(sd, -1, 10.4, 4.8)], R, 0.2);
        prLine(s(sd, 2, 4.8, 8.2), s(sd, -4.2, 10.4, 9.4), R.h, true);
        prLine(s(sd, 1.2, 9.6, 6.6), s(sd, -0.8, 10, 5), PK(P.soul[1]), true);
      }
    }
  }
}

// Round his neck. under: what is behind him.
function jobCollar(P, B, under) {
  if (P.job === 'mourn' && P.armour === 'hide') {
    const F = P.furR;
    for (let k = 0; k < 13; k++) {
      const a = (0.2 + 1.6 * k / 12) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      if ((B.near(ca, sa) < -0.3) !== under) continue;
      const len = 1 + ((k * 5) % 3) * 0.12, root = B.at(ca * 2.4, sa * 3.8, 9), mid = B.at(ca * 4.6 * len, sa * 7 * len, 6.4), tip = B.at(ca * 5.2 * len, sa * 7.8 * len, 2 - (k % 2) * 1.4);
      prPart(); prCap(root, mid, 1.5, 1.4, F, 0.6); prCap(mid, tip, 1.4, 0.4, F, 0.6);
      prLine(mid, tip, k % 2 ? F.l : F.m, true); prDot(tip, F.h);
    }
  }
  if (P.job === 'gloam' && P.armour === 'hide') {
    // a narrow ruff of burnt fur, close round the collar
    const F = P.furR;
    for (let k = 0; k < 11; k++) {
      const a = (0.25 + 1.5 * k / 10) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      if ((B.near(ca, sa) < -0.35) !== under) continue;
      const root = B.at(ca * 2.2, sa * 3.4, 8.8), tip = B.at(ca * 4.4, sa * 6.4, 6 + (k % 3));
      prPart(); prCap(root, tip, 1.3, 0.5, F, 0.6); prDot(tip, F.h);
    }
  }
  if (P.armour === 'mantle') {
    // a ruff of its feathers (longer down the Mourncaller's back)
    const F = P.furR, long = P.job === 'mourn' ? 1.3 : 1;
    for (let k = 0; k < 11; k++) {
      const a = (0.25 + 1.5 * k / 10) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      if ((B.near(ca, sa) < -0.35) !== under) continue;
      const root = B.at(ca * 2.2, sa * 3.6, 8.8), tip = B.at(ca * 5 * (ca < -0.3 ? long : 1), sa * 7.2, (ca < -0.3 ? 2 : 4.4) + (k % 3) * 0.8);
      prPart(); prCap(root, tip, 1.3, 0.5, F, 0.6); prLine(root, tip, k % 2 ? F.l : F.m, true); prDot(tip, F.h);
    }
  }
  if (P.armour === 'shed') {
    // a strip of its shed skin round his neck, hanging down in front
    const F = P.furR;
    for (const sd of [-1, 1]) {
      if ((B.near(1, sd) < -0.3) !== under) continue;
      const q = [B.at(-1, sd * 3.2, 9.2), B.at(1.6, sd * 2.8, 7.4), B.at(2.2, sd * 2.6, 2.4), B.at(2.2, sd * 2.8, -1.6 - (sd > 0 ? 1.4 : 0))];
      prPart(); prChain(q, [1, 1, 0.9, 0.4], F, 0.5); prDot({ x: lerp(q[2].x, q[3].x, 0.5), y: lerp(q[2].y, q[3].y, 0.5) }, F.h);
    }
  }
  if (P.armour === 'shroud') {
    // a few strands of her silk from his collar
    const F = P.furR;
    for (let k = 0; k < 9; k++) {
      const a = (0.3 + 1.4 * k / 8) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      if ((B.near(ca, sa) < -0.35) !== under) continue;
      const root = B.at(ca * 2.2, sa * 3.4, 8.8), tip = B.at(ca * 4 * (1 + (k % 3) * 0.12), sa * 6, 4.4 - (k % 3) * 1.2);
      prLine(root, tip, k % 2 ? F.m : F.l, true); prDot(tip, F.h);
    }
  }
  if (P.job === 'gloam' && (P.armour === 'plate' || P.armour === 'vigil' || !P.armour)) {
    // a high, narrow collar of three pointed plates behind his jaw
    for (const k of [0, -1, 1, -2, 2]) {
      const a = Math.PI + k * 0.62, at = (q, r, u) => B.at(Math.cos(a + q) * 3.6 * r, Math.sin(a + q) * 4.8 * r, u);
      if ((B.near(Math.cos(a), Math.sin(a)) < 0.2) !== under) continue;
      gearSlab([at(-0.42, 1, 7), at(0.42, 1, 7), at(-0.38, 1.16, 11), at(0.38, 1.16, 11), at(0, 1.3, 14.6)], P.ironR);
    }
  }
}

// Over the chest, after the torso: stoles, clasps, bells, bones.
function jobChest(P, B, toViewer, away) {
  if (P.job === 'gloam' && !away) {
    if (P.armour === 'vigil' && B.near(1, -1) > -0.4) { const h = B.at(2, -4, -1.6), R = P.ironR; prLine({ x: h.x, y: h.y - 2 }, h, R.l, true); prPart(); prEll({ x: h.x, y: h.y + 1.6 }, 1.3, 1.8, R); prDot({ x: h.x, y: h.y + 1.6 }, PK(P.soul[2])); }
    if (P.armour === 'mantle') { const p = B.at(2.2, 0, 6.6); prPart(); prEll(p, 1.1, 1.4, ramp(P.lining[1])); prDot(p, PK(P.soul[2])); }
    if (P.armour === 'robe') { prLine(B.at(1.6, -2.8, 8.6), B.at(2.4, 0.6, 3), PK(P.lining[1]), true); prLine(B.at(1.6, 2.8, 8.6), B.at(2.4, -0.6, 4.6), PK(P.lining[0]), true); }
  }
  if (P.job === 'mourn') {
    if (P.armour === 'plate' && !away) {
      // two stoles of drowned green down the front, with small bronze bells at their ends
      for (const sd of [-1, 1]) {
        if (B.near(1.5, sd * 2) < -0.5) continue;
        const a = B.at(1.8, sd * 2.6, 8.4), b = B.at(2.2, sd * 2.4, -1), e = B.at(2.4, sd * 2.4, -5);
        prPart(); prCap(a, b, 0.9, 0.9, P.R.verd, 0.5); prCap(b, e, 0.9, 0.8, P.R.verd, 0.5);
        prPart(); prEll({ x: e.x, y: e.y + 1 }, 0.9, 1, P.R.bronze); prDot({ x: e.x, y: e.y + 2 }, PK(P.bronze[3]));
      }
    }
    if (P.armour === 'hide' && !away) {
      // a string of fangs and knuckle bones across the sash
      for (let i = -2; i <= 2; i++) { const p = B.at(2, i * 1.3, -0.6 - Math.abs(i) * 0.3); prPart(); prCap(p, { x: p.x, y: p.y + 1.6 }, 0.6, 0.3, P.R.bone); }
    }
    if (P.armour === 'helm' && !away) {
      // the helm's broken oath: a clasp of blue steel at his throat, on a chain
      const p = B.at(2, 0, 8.2); prPart(); prEll(p, 1.2, 1, P.ironR); prDot(p, PK(P.soul[1]));
    }
    if (P.armour === 'vigil') {
      // the watchman's lantern, hung from his sash on his left
      if (B.near(1, -1) > -0.4) { const h = B.at(2, -3.6, -2.6), R = P.R.iron; prLine({ x: h.x, y: h.y - 2 }, h, R.l, true); prPart(); prEll({ x: h.x, y: h.y + 2 }, 1.5, 2, R); prDot({ x: h.x, y: h.y + 2 }, PK(P.soul[2])); prDot({ x: h.x, y: h.y + 1 }, PK(P.soul[1])); }
    }
    if (P.armour === 'mantle' && !away) { const p = B.at(2.2, 0, 7.6); prPart(); prEll(p, 1.2, 1.5, ramp(P.lining[1])); prDot(p, PK(P.soul[2])); }
    if (P.armour === 'shroud' && !away) for (const sd of [-1, 1]) prLine(B.at(2, sd * 2.6, 6.6), B.at(2.2, -sd * 2.2, 0.6), P.R.fur.m, true);
    if (P.armour === 'robe' && !away) { const a = B.at(2.2, -2.6, 0.4), b = B.at(2.2, 2.6, 0.4); prLine(a, b, PK(P.lining[1]), true); prLine({ x: a.x, y: a.y + 1 }, { x: b.x, y: b.y + 1 }, PK(P.lining[0]), true); prDot(B.at(2.4, -1, -0.6), P.R.fur.h); }
    if (!P.armour && !away) {
      // a clasp of bone at his throat
      const p = B.at(2, 0, 8.4); prPart(); prEll(p, 1, 0.9, ramp('#8e8784')); prDot(p, PK(P.soul[1]));
    }
  }
}
