'use strict';
// What a run's rewards look like on screen: their icons, the fallen hunter's two memories, the Undertaker's three
// boons, the row of marks on the HUD (floors and boss rooms alike), and the list beside the status window.
// What they are: data/memories.js. What holds them: world/run.js.

Object.assign(ICONS, {
  // (v0.51.0) the twenty-five more
  yLungs: [
    '................', '.......cc.......', '.......cc.......', '...bbb.cc.bbb...', '..bcccbccbcccb..', '.bccwcccccwccb..', '.bcwccb..bccwcb.', '.bcccb....bcccb.',
    '.bcccb....bcccb.', '.bccccb..bccccb.', '.bccccb..bccccb.', '..bcccb..bcccb..', '..bbccb..bccbb..', '...dbbd..dbbd...', '................', '................',
  ],
  yQuick: [
    '................', '........s.......', '.......sws......', '......swwws.....', '.....swwwwws....', '.ss..swwswws....', '....swwsssws....', '.sss.swssssws...',
    '....swsssssws...', '..ss.swssssws...', '.....sSsssSs....', '......SSSSS.....', '................', '..ccc..cc..c....', '................', '................',
  ],
  yAfter: [
    '................', '....V....p......', '...VvV..pwp.....', '...VvV..pwp.....', '....V....p......', '..VVvVVpppppp...', '.V.VvV.ppwwpp...', '...VvV..pwwp....',
    '...V.V..pwwp....', '..V..V.pp..pp...', '..V..V.p....p...', '.V...VVp....pp..', '................', '..bbbbbbbbb.....', '................', '................',
  ],
  yMomentum: [
    '................', '................', '..d....b....c...', '..dd...bb...cc..', '...dd...bb...cc.', '....dd...bb..wcc', '.....dd...bbwwc.', '......dd...bwc..',
    '.....dd...bbwwc.', '....dd...bb..wcc', '...dd...bb...cc.', '..dd...bb...cc..', '..d....b....c...', '................', '................', '................',
  ],
  yEscape: [
    '................', '..SSSSSS........', '..S....S........', '..S....S...c....', '..S....S...cc...', '..S....S.bbcwc..', '..S....Sbbbcwwc.', '..S...wwwwwcwwwc',
    '..S....Sbbbcwwc.', '..S....S.bbcwc..', '..S....S...cc...', '..S....S...c....', '..S....S........', '..SSSSSS........', '................', '................',
  ],
  yFalter: [
    '................', '............ss..', '...........sws..', '..........sws...', '.........sws....', '........sws.....', '...p...sws......', '..pvp.sws.......',
    '..pvp.Sws.......', '...p.YyS........', '....YyY..v......', '...YyY..vVv.....', '...YY...vVv.....', '.........v...v..', '............vVv.', '.............v..',
  ],
  yBeat: [
    '................', '.....wwwwww.....', '...ww......ww...', '..w..eeeeee..w..', '.w.eeeeeeeeee.w.', '.w.EeeeeeeeeE.w.', '.w.EEeeeeeeEE.w.', '.w.EEEEEEEEEE.w.',
    '.w.EYEEYEEYEE.w.', '..wEEEEEEEEEEw..', '...EYEEYEEYEE...', '....EEEEEEEE....', '..s..........s..', '.s............s.', '................', '................',
  ],
  yFlurry: [
    '................', '...........ww...', '..........wy....', '..ww.....wy.....', '..wyy...wy......', '...wyy.wy..ww...', '....wyywy.wy....', '.....wyY.wy.....',
    '......wywy......', '.....wyyY.......', '....wy..yy......', '...wy....yy.....', '..wY......Y.....', '..Y.............', '................', '................',
  ],
  yCuts: [
    '................', '.w....w....w....', '..w....w....w...', '...s....s....s..', '................', '..w....w....w...', 'w..s..w.s..w.s..', '.s....s....s....',
    '................', '.w....w....w....', '..w....w....w...', '...s....s....s..', '.....r.....r....', '....rmr...rmr...', '.....r.....r....', '................',
  ],
  ySiphon: [
    '................', '..m.............', '.mMm............', '.mMm............', '..m.............', '...d............', '....d...........', '.....dd.........',
    '.......bbbb.....', '......bcccbb....', '.....bcwwccbb...', '.....bcwcccbb...', '.....bccccbbb...', '......bbbbbb....', '.......dddd.....', '................',
  ],
  ySlip: [
    '................', '................', '..ss............', '.swws...........', '.swws...........', '.swws....ss.....', '..ss....swws....', '........swws.c..',
    '........swws.cc.', '.........ss.ccwc', '..........ccwwwc', '.............cwc', '.............cc.', '.............c..', '................', '................',
  ],
  yCrack: [
    '................', '..SSSSSSSSSSSS..', '.SsssssswsssssS.', '.Ssssssw.ssssssS', '.Sssssw.sssssssS', '.Sssss.wwsssssS.', '.Sssss...wssssS.', '.Sssssss.wsssssS',
    '.Sssssss..wssssS', '.Sssssw...sssssS', '.Ssssw.wwssssssS', '.Sssw.sssssssssS', '.SssssssssssssS.', '..SSSSSSSSSSSS..', '................', '................',
  ],
  yReply: [
    '................', '..ccccc.........', '.cwwwwwc........', '.cwbbbwc........', '.cwbbbwc...ww...', '.cwbbbwc..wsw...', '.cwbbbwc.wsw....', '..cwbwc.wsw.....',
    '...cwc.wsw......', '....c.wsw.......', '.....YyS........', '....YyY.........', '...YyY..........', '...YY...........', '................', '................',
  ],
  yDoom: [
    '................', '.....mmmmmm.....', '...mmMMMMMMmm...', '..mM......Mm....', '.mM..rrrr..Mm...', '.mM.rmwwmr.Mm...', 'mM.rmwwwwmr.Mm..', 'mM.rmwRRwmr.Mm..',
    'mM.rmwRRwmr.Mm..', 'mM.rmwwwwmr.Mm..', '.mM.rmwwmr.Mm...', '.mM..rrrr..Mm...', '..mM......Mm....', '...mmMMMMMMmm...', '.....mmmmmm.....', '................',
  ],
  yBreath: [
    '................', '................', '....cccccc......', '..cc......cc....', '.c...cccc...c...', '.c..c....c..c...', '.c..c..cc.c.c...', '..c..c...c..c...',
    '...c..ccc..c....', '....c.....c.....', '.ccccccccc......', '............bbb.', '..bbbbbbbbbb....', '................', '.dddddd.........', '................',
  ],
  ySpellstep: [
    '................', '.......y........', '.......y........', '....y.yyy.y.....', '.....yywyy......', '...yyywwwyyy....', '.....yywyy......', '....y.yyy.y.....',
    '.......y........', '.......y........', '................', '..c...c...c.....', '..cc..cc..cc....', '...cc..cc..cc...', '..cc..cc..cc....', '..c...c...c.....',
  ],
  yWell: [
    '................', '.......g........', '......gwg.......', '......gwg.......', '.....gwwwg......', '.....gwwwg......', '......ggg.......', '................',
    '..GGGGGGGGGGG...', '.GgggggggggggG..', '.Gg.........gG..', '.Gg.........gG..', '.GgggggggggggG..', '..GGGGGGGGGGG...', '................', '................',
  ],
  yBraced: [
    '................', '..SSSSSSSSSSSS..', '..SssssssssssS..', '..SsbbbbbbbbsS..', '..SsbccccccbsS..', '..SsbcwwwwcbsS..', '..SsbcwbbwcbsS..', '..SsbcwbbwcbsS..',
    '..SsbcwwwwcbsS..', '...SsbccccbsS...', '...SsbbbbbbsS...', '....SssssssS....', '.....SssssS.....', '......SSSS......', '................', '................',
  ],
  yEdge: [
    '................', '..............w.', '.............ws.', '............wsS.', '...........wsS..', '..........wsS...', '.........wsS....', '........wsS.....',
    '.......wsS......', '......wsS.......', '.....wsS....r...', '..YY.YS....rmr..', '...YYY.....rmr..', '....YY......r...', '...Y..Y.........', '................',
  ],
  yGrudge: [
    '................', '................', '....rrrrrrr.....', '...rmmmmmmmr....', '..rmMrmMrmMmr...', '..rmMrmMrmMmr...', '..rmmmmmmmmmr...', '..rmmmmmmmmmr...',
    '..rRmmmmmmmr....', '...rRmmmmmr.....', '....rRRRRmr.....', '.....rmmmr......', '.....rmmmr......', '.....rRRRr......', '................', '................',
  ],
  yShard: [
    '................', '.......y........', '......yw........', '......ywy.......', '.....ywwy.......', '.....ywwyY......', '....ywwwyY......', '....ywwyYY......',
    '...ywwwyYY......', '...ywwyyYY......', '....yyyYY...y...', '.....yYY...y.y..', '......Y.....y...', '..y.............', '.y.y............', '..y.............',
  ],
  yGlass: [
    '................', '.............cc.', '............cwc.', '...........cwc..', '..........cwc...', '.........cwc....', '........cwc.....', '.......cwc......',
    '......cwc.......', '.....cwc........', '...b.cc.........', '...bbb..........', '....bbb.........', '...bb.bb........', '..b.............', '................',
  ],
  yStorm: [
    '................', '.........yy.....', '........yy......', '.......yy.......', '......yy........', '.....yyyyyy.....', '.........yy.....', '........yy......',
    '.......yy.......', '......yy........', '.....yw.........', '.....w..........', '................', '..c..c..c..c....', '................', '................',
  ],
  yReaper: [
    '................', '.....ssssss.....', '...ssSSSSSSss...', '..sS.......Ss...', '.sS.........s...', '.s.........E....', '..........E.....', '.........E......',
    '........E.......', '.......E.r......', '......E.rmr.....', '.....E...r......', '....E...........', '...E............', '..E.............', '................',
  ],
  yCascade: [
    '................', '..w..w..w..w....', '..s..s..s..s....', '...w..w..w..w...', '...s..s..s..s...', '..w..w..w..w....', '..s..s..s..s....', '...w..w..w..w...',
    '...s..s..s..s...', '..ccccccccccc...', '.cc.c.c.c.c.cc..', '.c............c.', '..cc........cc..', '....cccccccc....', '................', '................',
  ],
  // black flame
  yKindling: [
    '................', '.......v........', '......vV........', '......vkv.......', '.....vkkv..v....', '.....vkkkv.vv...', '....vkkkkvvkv...', '...vkkpkkkkkv...',
    '...vkkpkkkkkkv..', '..vkkppkkkkkkv..', '..vkkppkkpkkkv..', '..vkkkpkkpkkkv..', '...vkkkkkkkkv...', '...VvkkkkkkvV...', '....VVvvvvVV....', '................',
  ],
  // a thrown knife
  yGrip: [
    '................', '.............ww.', '............wsw.', '...........wss..', '..........wsS...', '.........wsS....', '..v.....wsS.....', '...v...wsS......',
    '......VsS.......', '.v...VvV........', '..v.YyV.........', '...YyY..........', '..YyY...........', '..YY............', '................', '................',
  ],
  // a blade, and the first drop
  yFirst: [
    '................', '..ww............', '..wcw...........', '...wcw..........', '....wcw.........', '.....wcw........', '......wcw.......', '.......wcw......',
    '........wcwy....', '.........wyy....', '.........yyY....', '..........YYY...', '......r.....YY..', '.....rmr........', '.....rmr........', '......r.........',
  ],
  // a flask in the air
  yFlask: [
    '................', '..........ss....', '.........sSs....', '........ss......', '.......ssss.....', '......sggggs..c.', '.....sgggwgs....', '....sggggwgs.c..',
    '....sgggggs.....', '....sggggs...c..', '.....ssss.......', '..c.............', '....c...c.......', '.c..............', '................', '................',
  ],
  // a tally, struck through
  yDebt: [
    '................', '................', '..r..r..r..r....', '..r..r..r..r.mm.', '..r..r..r..rmm..', '..r..r..r.mmr...', '..r..r..rmm.r...', '..r..r.mmr..r...',
    '..r..rmm.r..r...', '..r.mmr..r..r...', '..rmm.r..r..r...', '.mmr..r..r..r...', 'mm.r..r..r..r...', '................', '................', '................',
  ],
  // two marks, joined
  yTwin: [
    '................', '....v......p....', '...vpv....pwp...', '..vpwpv..pwwwp..', '.vpwwwpvpwwwwwp.', '..vpwpv..pwwwp..', '...vpv....pwp...', '....v......p....',
    '....V......v....', '....V......v....', '.....V....v.....', '......V..v......', '.......Vv.......', '.......vV.......', '................', '................',
  ],
  // a flame that waits
  uRestless: [
    '................', '.......v........', '.......vv.......', '......vpv.......', '......vpvv......', '.....vppvv......', '.....vpwpv......', '....vvpwpvv.....',
    '....vpwwwpv.....', '....vpwwwpv.....', '....vvpwpvv.....', '.....vvpvv......', '......VvV.......', '................', '...V...V...V....', '................',
  ],
  uBanner: [
    '..y.............', '..Ykkkkkkkkkk...', '..YkkkkkkkkkV...', '..YkkvkkkkkkV...', '..YkvpvkkkkkV...', '..YkkvkkkkkkV...', '..YkkkkkkkkkV...', '..YkkkkkkkVV....',
    '..YkkkkkVV......', '..YkkkVV........', '..YkVV..........', '..Y.............', '..Y.............', '..Y.............', '..Y.............', '.YYY............',
  ],
  // a boot, planted
  uLegs: [
    '................', '.....SSSSS......', '.....SsssS......', '.....SsssS......', '.....SswsS......', '.....SsssS......', '.....SssssS.....', '.....SsssssS....',
    '....SsswssssSS..', '....SssssssssS..', '....SsssssssssS.', '....SwssssssssS.', '....SSSSSSSSSSS.', '...nnnnnnnnnnnn.', '................', '................',
  ],
  // a shroud over somebody
  uPall: [
    '................', '................', '................', '................', '....sssss.......', '...swwwwsss.....', '..swwsswwwwsss..', '.swwsSSswwwwwws.',
    '.swsSSSSswwwwws.', '.swwsSSsswwwwws.', '.sswwsswwwwwwss.', '..SsswwwwwwssS..', '...SSssssssSS...', '.....SSSSSS.....', '................', '................',
  ],
  uToll: [
    '................', '.....yyyyyy.....', '...yyyyyyyyyy...', '..yyyYYYYYYyyy..', '..yyYYyyyyYYyy..', '.yyYYyyYYyyYYyy.', '.yyYYyYyyYyYYyy.', '.yyYYyYyyYyYYyy.',
    '.yyYYyYyyYyYYyy.', '.yyYYyyYYyyYYyy.', '..yyYYyyyyYYyY..', '..yyyYYYYYYyYY..', '...yyyyyyyyYY...', '.....YYYYYY.....', '................', '................',
  ],
  uCoffin: [
    '................', '.....EEEEEE.....', '....EeeeeeeE....', '...EeeeeeeeeE...', '..EeeeeYYeeeeE..', '..EeeeeYYeeeeE..', '..EeeYYYYYYeeE..', '..EeeeeYYeeeeE..',
    '...EeeeYYeeeE...', '...EeeeYYeeeE...', '...EeeeYYeeeE...', '....EeeeeeeE....', '....EeeeeeeE....', '....EeeeeeeE....', '.....EEEEEE.....', '................',
  ],
  // a pale flame on a few stones
  uLight: [
    '................', '.......c........', '.......cc.......', '......cwc.......', '......cwcc......', '.....cwwwc......', '.....cwwwc......', '....ccwwwcc.....',
    '....cwwwwwc.....', '....ccwwwcc.....', '.....ccccc......', '......bbb.......', '....SsssssS.....', '...SssSssssS....', '...nSSSSSSSn....', '................',
  ],
  // a sealed door
  uVault: [
    '................', '....nSSSSSSn....', '...nSssssssSn...', '..nSssssssssSn..', '..SssSSSSSSssS..', '..SsSnnnnnnSsS..', '..SsSnnyynnSsS..', '..SsSnyYYynSsS..',
    '..SsSnyYYynSsS..', '..SsSnnyynnSsS..', '..SsSnnnnnnSsS..', '..SsSnnnnnnSsS..', '..SsSnnnnnnSsS..', '..SsSnnnnnnSsS..', '.nSSSSSSSSSSSSn.', '................',
  ],
  // a wide hat and a lantern
  uTaker: [
    '................', '.....nnnnnn.....', '.....nSSSSn.....', '.....nSSSSn.....', '.nnnnnnnnnnnnnn.', '..nnSSSSSSSSnn..', '.....eeeeee.....', '.....ekeeke.....',
    '.....eeeeee.....', '......eeee......', '....nnOOOOnn....', '...nSSnOOnSSn...', '...nSSSnnSSSn.y.', '...nSSSSSSSSnyYy', '...nSSSSSSSSn.y.', '................',
  ],
});

// A gilded card's gold frame: two gold lines round it, a diamond at each corner, and a soft gleam that travels the top
function gildFrame(x, y, w, h, t) {
  box(x - 6, y - 6, w + 12, h + 12, '#5c3e12'); box(x - 4, y - 4, w + 8, h + 8, '#ffd75a'); box(x - 2, y - 2, w + 4, h + 4, '#8a6630');
  for (const [cx, cy] of [[x - 4, y - 4], [x + w + 4, y - 4], [x - 4, y + h + 4], [x + w + 4, y + h + 4]]) diamond(cx, cy, 6, '#ffe9a8', '#3a2408');
  const g = Math.round(((t * 120) % (w + 60)) / 2) * 2 - 30;
  if (g > 0 && g < w - 20) { ctx.globalAlpha = 0.7; box(x + g, y - 4, 20, 2, '#ffffff'); box(x + w - g - 20, y + h + 2, 20, 2, '#fff4d0'); ctx.globalAlpha = 1; }
}

const RunUI = {
  c: null,   // the choice that is open: { kind: 'memory' | 'shop', from, ids, both }

  open(c) {
    if (G.sub !== 'play') return;
    this.c = { ...c, t: 0 };
    G.sub = 'choose'; G.wheel = null; G.fKey = null; G.bigMap = false;
    Sfx.play('wheel');
  },
  close() {
    this.c = null;
    if (G.sub === 'choose') G.sub = 'play';
    // (the click that closed it isn't an attack, and neither is holding it)
    const m = Input.mouse;
    m.lp = m.rp = false; Bind.eat('command');
    if (typeof Floor !== 'undefined') Floor.held = true;
  },

  // One thing on offer: its picture on a plate, its name, what sets it off, and what it does
  card(x, y, w, h, D, tag, note, noteCol) {
    slab(x, y, w, h);
    const cx = x + w / 2;
    box(cx - 30, y + 26, 60, 60, '#04050f'); box(cx - 28, y + 28, 56, 56, '#1a2450'); box(cx - 26, y + 30, 52, 52, '#0a1030');
    stamp(iconArt(D.icon), cx - 18, y + 38);
    txt(D.name, cx, y + 116, 16, '#ffffff', 'center', 800, 3);
    if (tag) txt(tag, cx, y + 136, 10, '#8aa0c8', 'center', 700, 2);
    const thin = w < 300;   // (four cards to a row: smaller words)
    txtWrap(D.say(), cx, y + 166, thin ? w - 30 : w - 44, thin ? 11 : 12, '#d7e8ff', 'center', 0, thin ? 16 : 18);
    // (on a narrow card a long note wraps onto two lines)
    if (note) { if (txtWidth(note, 12, 2) > w - 24) txtWrap(note, cx, y + h - 82, w - 28, 11, noteCol || '#ffd27a', 'center', 0, 15); else txt(note, cx, y + h - 66, 12, noteCol || '#ffd27a', 'center', 700, 2); }
  },

  // Over the game, which waits
  draw() {
    const c = this.c, run = G.run, s = G.save;
    if (!c) { if (G.sub === 'choose') G.sub = 'play'; return; }
    c.t += 1 / 60;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.72)');
    if (c.kind === 'memory') {
      const ids = c.ids, n = ids.length, w = n > 3 ? 286 : n > 2 ? 360 : 380, h = 330, gap = n > 3 ? 18 : n > 2 ? 26 : 40, x0 = VW / 2 - (n * w + (n - 1) * gap) / 2, y = 196, who = MEMS[ids[0]];
      txt(c.anchor ? 'ANCHOR BROKEN' : c.hazard ? 'HAZARD ROOM CLEARED' : 'A FALLEN HUNTER', VW / 2, 92, 26, '#ffffff', 'center', 800, 6);
      txt(c.hazard ? `${G.run.red ? 'RED GATE' : c.hazard}: ${n} MEMORIES TO CHOOSE FROM. TAKE ONE. IT LASTS UNTIL YOU COME HOME` : c.both ? 'THE SECOND CANDLE BURNS: YOU TAKE BOTH MEMORIES' : n > 1 ? 'TAKE ONE MEMORY. IT LASTS UNTIL YOU COME HOME' : 'ONE MEMORY. IT LASTS UNTIL YOU COME HOME', VW / 2, 124, 12, '#9fd0ff', 'center', 700, 2);
      ids.forEach((id, i) => {
        const M = MEMS[id], x = x0 + i * (w + gap), gold = Gild.card(id), mine = gold && run.mems.includes(id);
        // (a gilded card: a gold frame, and its words with the gilded numbers: world/gild.js)
        if (gold) { gildFrame(x, y, w, h, c.t); Gild.preview(id, () => this.card(x, y, w, h, M, mine ? 'YOURS, MADE STRONGER' : 'GILDED', `GILDED: ${pctOf(GILD.k - 1)} STRONGER`, '#ffd75a')); }
        else this.card(x, y, w, h, M, M.who);   // (no flavour quote: the user wants plain words, 2026-12-05)
        if (gold) tipFor(x, y, w, h - 60, () => [[`${M.name}  (GILDED)`, 'title'], [mine ? 'You hold this memory. Taking this card makes yours stronger instead of giving you a second.' : 'A rare, stronger version of this memory.', 'num'], ['As written: ' + M.say()]]);
        if (!c.both && btn(x + w / 2 - 120, y + h - 50, 240, 36, mine ? 'MAKE YOURS STRONGER' : 'TAKE THIS MEMORY', { size: 12 })) this.pickMem([id]);
      });
      if (c.both && btn(VW / 2 - 130, y + h + 24, 260, 40, 'TAKE BOTH', { size: 13 })) this.pickMem(ids);
      if (!c.hazard && btn(VW / 2 - 90, y + h + (c.both ? 76 : 30), 180, 32, 'NOT NOW', { size: 11 })) this.close();   // (a hazard room's can't wait: there is nothing to come back to)
      void who;
      return;
    }
    // the Undertaker's three
    const ids = run.shop || [], w = 340, h = 330, gap = 28, x0 = VW / 2 - (3 * w + 2 * gap) / 2, y = 196, salt = matCount(s, 'salt'), got = run.deals.filter(d => ids.includes(d)).length;
    txt('THE UNDERTAKER', VW / 2, 92, 26, '#ffffff', 'center', 800, 6);
    txt(got >= 2 ? 'HE HAS NOTHING MORE FOR YOU' : got || run.paid.free ? `ONE MORE, FOR ${DEAL.price} GRAVE SALT` : `ONE IS FREE. A SECOND COSTS ${DEAL.price} GRAVE SALT`, VW / 2, 124, 12, '#ffd27a', 'center', 700, 2);
    // what he has to spend, always in sight
    const sw = 240, sx = VW / 2 - sw / 2, sy = 140;
    rowPlate(sx, sy, sw, 40, 'blue');
    stamp(iconArt(MATS.salt.icon), sx + 8, sy + 2);
    txt('YOUR GRAVE SALT', sx + 52, sy + 25, 11, '#ffffff', 'left', 700, 0);
    txt(String(salt), sx + sw - 12, sy + 25, 14, '#ffe08a', 'right', 800, 0);
    tipFor(sx, sy, sw, 40, () => matTip('salt'));
    ids.forEach((id, i) => {
      const D = DEALS[id], x = x0 + i * (w + gap), mine = run.deals.includes(id), cost = Run.priceOf(id);
      this.card(x, y, w, h, D, 'UNTIL YOU COME HOME', mine ? 'TAKEN' : cost === null ? '' : cost ? `${cost} GRAVE SALT` : 'FREE', mine ? '#7fe0a0' : cost && salt < cost ? '#ff8a7a' : '#ffd27a');
      if (!mine && cost !== null && btn(x + w / 2 - 110, y + h - 50, 220, 36, cost ? 'BUY' : 'TAKE', { size: 12, disabled: salt < cost })) Run.takeDeal(id);
    });
    if (btn(VW / 2 - 90, y + h + 30, 180, 32, 'LEAVE', { size: 11 })) this.close();
  },
  pickMem(ids) {
    const c = this.c, gold = ids.filter(id => Gild.card(id));
    for (const id of ids) Run.takeMem(id);
    if (c.both) { G.run.deals = G.run.deals.filter(d => d !== 'candle'); G.run.spent = [...(G.run.spent || []), 'candle']; }
    c.from.done();
    G.toast = { text: `${gold.length ? 'GILDED MEMORY' : 'MEMORY'}: ${ids.map(id => MEMS[id].name).join(' AND ')}`, t: 4 };
    this.close();
  },

  // ---------------------------------------------------------------- the HUD

  // Everything he carries this run, as a row of marks under his shadows. Hover one for what it does.
  // under: where the left column is free
  hud(under) {
    const run = G.run, p = G.player, r = G.room;
    this.rowAt = null;
    if (!run || !run.mems || G.trial || G.exam) return;
    // grave lights, after the floor's number (and its anchors)
    if (run.dseed !== undefined && !run.deep) {
      const label = `${gateNow().rank}   ${r.floor ? 'FLOOR ' + (r.n + 1) + ' / 3' : 'BOSS'}`, x = 28 + txtWidth(label, 12, 2) + 20 + (r.floor ? r.need * 16 + 10 : 0);
      for (let i = 0; i < 3; i++) diamond(x + i * 14, 53, 4, '#cfe6ff', '#04050f', run.lights[i] ? 1 : 0, '#1a2444');
      tipFor(x - 8, 42, 48, 22, () => [['Grave lights', 'title'], ['One pale flame is hidden on every floor. Touch it to light it.'], [`All three in one run: +${LIGHTS.arise} to this boss's Arise chance, or a sure keepsake if you already lead its shadow.`, 'num']]);
    }
    if (G.bigMap) return;   // (the large map covers the rest)
    const marks = [];
    for (const id of run.mems) marks.push({ D: MEMS[id], k: p.memReady ? p.memReady(id) : 1, head: Gild.has(id) ? 'GILDED MEMORY' : 'MEMORY', gold: Gild.has(id) });
    for (const id of run.deals) marks.push({ D: DEALS[id], k: 1, head: 'BOON' });
    const n = {};
    for (const b of run.boons || []) n[b] = (n[b] || 0) + 1;
    // (a long run carries many: ten to a row, and the rows go down)
    const ROW = 10, y0 = under - 6, rows = Math.max(1, Math.ceil(marks.length / ROW));
    this.rowAt = marks.length ? [22, y0 - 6, Math.min(marks.length, ROW) * 40 + 8, rows * 42 + 8] : null;   // (for the tutorial)
    let x = 28, y = y0;
    marks.forEach((m, i) => {
      if (i && i % ROW === 0) { x = 28; y += 42; }
      if (m.gold) { box(x - 2, y - 2, 40, 40, '#c08a34'); box(x - 1, y - 1, 38, 38, '#ffd75a'); box(x, y, 36, 36, '#2a2010'); }
      stamp(iconArt(m.D.icon, m.k < 1), x, y);
      if (m.k < 1) bar(x + 2, y + 36, 32, 4, m.k, '#9fd0ff');
      tipFor(x, y, 36, 36, () => [[m.D.name, 'title'], [m.head + '  -  until you come home', 'num'], [m.D.say()]]);
      x += 40;
    });
    if (run.guest && SHADOW_DEFS[run.guest]) { txt('BORROWED: ' + SHADOW_DEFS[run.guest].name.toUpperCase(), x + 4, y + 22, 10, '#ffd27a', 'left', 700, 1, 'line'); }
    // what hazard rooms gave him: marks of might and the rest
    if (Object.keys(n).length) txt(Object.keys(n).map(b => 'MARK OF ' + BOONS[b].name + (n[b] > 1 ? ' x' + n[b] : '')).join('   '), 28, y0 + (marks.length || run.guest ? 12 + rows * 42 : 8), 10, '#ffd27a', 'left', 700, 1, 'line');
  },

  // Beside the status window: the same things, in words, with their numbers
  status(x, y, w, h) {
    const run = G.run;
    if (!run || !run.mems || G.trial || G.exam) return;
    const rows = [...run.mems.map(id => [Gild.has(id) ? 'GILDED MEMORY' : 'MEMORY', MEMS[id]]), ...run.deals.map(id => ['BOON', DEALS[id]])], n = {};
    for (const b of run.boons || []) n[b] = (n[b] || 0) + 1;
    if (!rows.length && !Object.keys(n).length && !run.guest && !(run.lights || []).some(Boolean)) return;
    slab(x, y, w, h);
    txt('THIS RUN', x + w / 2, y + 28, 14, '#7fe0ff', 'center', 800, 4);
    let at = y + 50;
    // (with too much to spell out, each is a line, and the mouse over it says what it does)
    const small = rows.reduce((sum, [, D]) => sum + 60 + wrapRows(D.say(), w - 24, 10) * 14, 0) > h - 130;
    for (const [head, D] of rows) {
      if (at > y + h - 70) break;
      stamp(iconArt(D.icon), x + 10, at);
      txt(D.name, x + 52, at + 14, 11, '#ffffff', 'left', 800, 1);
      txt(head, x + 52, at + 30, 9, head === 'MEMORY' ? '#9fd0ff' : '#ffd27a', 'left', 700, 2);   // (a gilded one's in gold)
      if (small) { tipFor(x + 6, at - 2, w - 12, 40, () => [[D.name, 'title'], [D.say()]]); at += 44; continue; }
      const used = txtWrap(D.say(), x + 12, at + 52, w - 24, 10, '#c4d8f8', 'left', 0, 14);
      at += 52 + (typeof used === 'number' ? used : wrapRows(D.say(), w - 24, 10)) * 14 + 8;
    }
    if (small) { txt('POINT AT ONE TO READ IT', x + w / 2, at + 10, 9, '#8fa3cc', 'center', 600, 2); at += 26; }
    for (const b in n) { if (at > y + h - 30) break; txt(`MARK OF ${BOONS[b].name}${n[b] > 1 ? ' x' + n[b] : ''}`, x + 12, at + 10, 10, '#ffd27a', 'left', 700, 0); txt(BOONS[b].say + (n[b] > 1 ? ' each' : ''), x + w - 12, at + 10, 10, '#c4d8f8', 'right', 600, 0); at += 18; }
    if (run.guest && SHADOW_DEFS[run.guest] && at < y + h - 30) { txt('BORROWED DEAD:  ' + SHADOW_DEFS[run.guest].name.toUpperCase(), x + 12, at + 10, 10, '#ffd27a', 'left', 700, 0); at += 18; }
    if (run.dseed !== undefined && !run.deep && at < y + h - 20) txt(`GRAVE LIGHTS:  ${(run.lights || []).filter(Boolean).length} OF 3`, x + 12, at + 10, 10, '#cfe6ff', 'left', 700, 0);
  },

  // On the title screen: a run he left in the middle
  resume(x, y, w, h) {
    const R = Run.saved();
    if (!R) { Title.panel = null; return; }
    panel(x, y, w, h, 'A RUN IS WAITING');
    const g = GATES[R.gate], where = R.at === 'boss' ? "AT THE BOSS'S DOOR" : `FLOOR ${R.at + 1} OF 3`;
    txt((R.red ? 'RED ' : '') + g.name.toUpperCase(), x + w / 2, y + 120, 22, R.red ? '#ff8a90' : '#ffffff', 'center', 800, 4);
    txt(where, x + w / 2, y + 150, 13, '#9fd0ff', 'center', 700, 3);
    const got = [(R.mems || []).length && `${R.mems.length} ${R.mems.length === 1 ? 'MEMORY' : 'MEMORIES'}`, (R.deals || []).length && `${R.deals.length} ${R.deals.length === 1 ? 'BOON' : 'BOONS'}`, (R.lights || []).filter(Boolean).length && `${R.lights.filter(Boolean).length} GRAVE ${R.lights.filter(Boolean).length === 1 ? 'LIGHT' : 'LIGHTS'}`].filter(Boolean);
    txt(got.length ? 'YOU CARRY ' + got.join(', ') : 'YOU CARRY NOTHING YET', x + w / 2, y + 186, 12, '#d7e8ff', 'center', 600, 2);
    txtWrap(R.at === 'boss' ? 'Resuming puts you back at its door, as you reached it.' : 'Resuming starts that floor again from its way in. What you already took from it stays taken, and it pays nothing twice.', x + w / 2, y + 230, w - 140, 12, '#9fb4d8', 'center', 0, 18);
    if (btn(x + w / 2 - 290, y + 320, 270, 48, 'RESUME THE RUN', { size: 14 })) { Title.panel = null; const R = Run.saved(); if (R) Loading.go(Loading.gate(R.gate, !!R.red), () => Run.resume()); else Run.resume(); return; }
    if (btn(x + w / 2 + 20, y + 320, 270, 48, 'GO HOME', { size: 14 })) { Title.panel = null; Run.clear(); Title.toHub('status'); return; }
    txt('GOING HOME ENDS THE RUN. EXPERIENCE, SHADOWS AND SALT ARE KEPT', x + w / 2, y + 400, 10, '#8aa0c8', 'center', 700, 1);
  },
};

// How many rows a wrapped line takes (as txtWrap breaks it)
function wrapRows(s, width, size) {
  let rows = 1, cur = '';
  for (const word of s.split(' ')) {
    const next = cur ? cur + ' ' + word : word;
    if (cur && txtWidth(next, size) > width) { rows++; cur = word; } else cur = next;
  }
  return rows;
}

// (v0.48.0) the new memories' marks
Object.assign(ICONS, {
  yRend: [
    '................', '..........c.....', '...........c....', '.bbb..w.....c...', '.......w.....c..', '..dd....w...c...', '.........w.c....', '.bbbbbb...wc....',
    '.........w.c....', '..dd....w...c...', '.......w.....c..', '.bbb..w.....c...', '...........c....', '..........c.....', '................', '................',
  ],
  yWind: [
    '................', '.....ccccc......', '...cc.....cc....', '..c...bbb...c...', '.c...b...b...c..', '.c..b..c..b..c..', '.c..b.c.c.b..c..', '.c..b..cc.b..c..',
    '.c...b...b...c..', '..c...bbb...c...', '...cc......c....', '.....cccc.c.....', '..........c.....', '.bbbbbbbbbb.....', '................', '................',
  ],
  yWhet: [
    '................', '.............w..', '............wsw.', '...........wsS..', '..........wsS...', '.........wsS....', '....y...wsS.....', '...y.y.wsS......',
    '....y.wsS.......', '.....wsS........', '....EeeeeeeE....', '...EeeeeeeeeE...', '...EEEEEEEEEE...', '................', '................', '................',
  ],
  yRazor: [
    '................', '..........cc....', '...........cc...', '............cw..', '.............cw.', '..b..........cw.', '...b.........cw.', '.b..b........cw.',
    '...b.........cw.', '..b..........cw.', '.............cw.', '............cw..', '...........cc...', '..........cc....', '................', '................',
  ],
  yQuake: [
    '................', '.......ww.......', '.......ws.......', '..y....ws....y..', '...y...ws...y...', '.......ws.......', '....y..YY..y....', '.......YY.......',
    '..EEEEEEEEEEEE..', '.EeeeeE..EeeeeE.', '.Eee.eeEEee.eeE.', '.Ee.ee.ee.ee.eE.', '.EeeeE.ee.EeeeE.', '..EEEEEEEEEEEE..', '................', '................',
  ],
  yExec: [
    '................', '......SSSS......', '....SSsswwS.....', '...Sssssw.S.....', '...Sssssw.EE....', '....SSssw.EE....', '......SSS.EE....', '..........EE....',
    '..........EE....', '..........EE....', '..........EE....', '..........EE....', '.........EEEE...', '................', '................', '................',
  ],
  yStun: [
    '................', '...y.......y....', '..yyy.....yyy...', '...y.......y....', '.......y........', '......yyy.......', '.......y........', '.....SSSSSS.....',
    '....SsssssS.....', '....SssswsS.....', '....SSSSSSS.....', '.......EE.......', '.......EE.......', '.......EE.......', '.......EE.......', '................',
  ],
  yKeen: [
    '................', '.............w..', '............wc..', '...........wc...', '..........wc....', '.........wc.....', '........wc......', '.......wc.......',
    '......wc..r.....', '.....YY..rmr....', '....YY...rmr....', '...Y......r.....', '.......r........', '......rmr.......', '......rmr.......', '.......r........',
  ],
  yLucky: [
    '................', '................', '...wwwwwwwwww...', '...wsssssssssn..', '...ws.k....sSn..', '...ws......sSn..', '...ws...k..sSn..', '...ws......sSn..',
    '...ws....k.sSn..', '...ws......sSn..', '...wsssssssSSn..', '...wSSSSSSSSSn..', '....nnnnnnnnnn..', '................', '................', '................',
  ],
  ySpark: [
    '................', '.........cw.....', '........cwb.....', '.......cwb......', '......cwb.......', '.....cwwwwwc....', '........cwb.....', '.......cwb......',
    '......cwb.......', '.....cwb........', '....cwb.........', '....cb..........', '................', '................', '................', '................',
  ],
  yHarvest: [
    '................', '.....ssss.......', '...ss....ss.....', '..s........s....', '..s.........s...', '...s.........S..', '.............S..', '............S...',
    '...........E....', '..........E.....', '.....g...E......', '....gGg.E.......', '....gGgE........', '.....gE.........', '................', '................',
  ],
  yPyre: [
    '................', '.......o........', '......oo........', '......oyo..o....', '.....oyyo.oo....', '.....oyyyooO....', '....oyywyyyoO...', '...oyywwwyyyo...',
    '...oyywwwwyyo...', '...Ooyywwyyoo...', '....OooyyyooO...', '.....OOoooOO....', '...EEEEEEEEEE...', '....EE....EE....', '................', '................',
  ],
  ySpoils: [
    '................', '......E..E......', '.......EE.......', '......EEEE......', '.....EeeeeE.....', '....EeeeeeeE....', '...EeebbbbeeE...', '...EebcwwcbeE...',
    '...EebccccbeE...', '...EeebbbbeeE...', '....EeeeeeeE....', '.....EEEEEE.....', '................', '................', '................', '................',
  ],
  yFrenzy: [
    '................', '..m....m....m...', '..m....m....m...', '...m....m....m..', '...m....m....m..', '...mm...mm...mm.', '....m....m....m.', '....mm...mm...mm',
    '.....m....m....m', '.....mm...mm....', '......M....M....', '......M....M....', '................', '................', '................', '................',
  ],
  ySpite: [
    '................', '.......r........', '......rrr.......', '.......r........', '..r....r....r...', '...r.......r....', '.......m........', '.r...mmmmm...r..',
    '....mmMMMmm.....', '.....mmmmm......', '...r.......r....', '..r....r....r...', '.......r........', '......rrr.......', '.......r........', '................',
  ],
  yIron: [
    '................', '....SSSSSSSS....', '...SsssssssSn...', '...SswwsssSSn...', '...SswssssSSn...', '...SsssssSSSn...', '...SsssssSSSn...', '....SssssSSn....',
    '....SsssSSSn....', '.....SssSSn.....', '......SSSn......', '.......nn.......', '................', '................', '................', '................',
  ],
  yPoise: [
    '................', '.......w........', '.......w........', '......wyw.......', '..wwwwyyywwww...', '....wyyyyyw.....', '.....yyyyy......', '....yyy.yyy.....',
    '....yy...yy.....', '...y.......y....', '................', '................', '................', '................', '................', '................',
  ],
  yFocus: [
    '................', '................', '................', '.....bbbbbb.....', '...bbccccccbb...', '..bccwwddwwccb..', '.bccwwddddwwccb.', '..bccwwddwwccb..',
    '...bbccccccbb...', '.....bbbbbb.....', '................', '................', '................', '................', '................', '................',
  ],
  ySurge: [
    '................', '.......v........', '...v...v...v....', '....v..v..v.....', '.....vvvvv......', '....vppppv......', '.vvvvpwwppvvvv..', '....vpwwpv......',
    '....vppppv......', '.....vvvvv......', '....v..v..v.....', '...v...v...v....', '.......v........', '................', '................', '................',
  ],
  yConduit: [
    '................', '.....GGGG.......', '.....GggG.......', '.....GggG.......', '.GGGGGggGGGGG...', '.GgggggwggggG...', '.GgggggwggggG...', '.GGGGGggGGGGG...',
    '.....GggG.......', '.....GggG.......', '.....GGGG.......', '................', '................', '................', '................', '................',
  ],
  yStand: [
    '................', '.......w........', '......wsw.......', '......wsS.......', '......wsS.......', '......wsS.......', '......wsS.......', '......wsS.......',
    '....YYYYYYY.....', '.......E........', '.......E........', '...rr..E..rr....', '..rmmrrEmrmmr...', 'EEEEEEEEEEEEEEE.', '................', '................',
  ],
  yPride: [
    '................', '...wwwwwwwwww...', '...wccccccccw...', '...wcwwwwwwcw...', '...wcwccccwcw...', '...wcwccccwcw...', '....wcwccwcw....', '.....wcwwcw.....',
    '......wccw......', '.......ww.......', '................', '................', '................', '................', '................', '................',
  ],
  yGiant: [
    '................', '.....ssssss.....', '....ssssssss....', '...ssssssssss...', '...sskkssskks...', '...sskkssskks...', '...ssssskssss...', '....sssssssS....',
    '.....sSsSsS.....', '.....s.s.s......', '..w.............', '...w............', '....w...........', '.....Y..........', '................', '................',
  ],
  yBreaker: [
    '................', '..ss........ss..', '.sss........sss.', '..sss......sss..', '....ss....ss....', '.....sss.ss.....', '......ss.s......', '.......w........',
    '......s.ss......', '.....ss.sss.....', '....ss....ss....', '..sss......sss..', '.sss........sss.', '..ss........ss..', '................', '................',
  ],
  yRally: [
    '................', '...Y............', '...Yvvvvvvvv....', '...Yvpppppv.....', '...Yvppwppv.....', '...Yvpppppv.....', '...Yvvvvvvvv....', '...Y............',
    '...Y............', '...Y............', '...Y............', '..YYY...........', '................', '................', '................', '................',
  ],
  yDose: [
    '................', '...ss......ss...', '...SS......SS...', '..s..s....s..s..', '.sggggs..sggggs.', '.sgwggs..sgwggs.', '.sggggs..sggggs.', '.sggggs..sggggs.',
    '..ssss....ssss..', '................', '................', '................', '................', '................', '................', '................',
  ],
  yRush: [
    '................', '.........ss.....', '.........SS.....', '........s..s....', '.yyy...sooooos..', '.......soowoos..', '..yyyy.soooooos.', '.......sooooos..',
    '.yyy....sssss...', '................', '................', '................', '................', '................', '................', '................',
  ],
});
