'use strict';
// Pictures for the interface: action icons, the Authority crown, shadow portraits, the signature
// wheel and tooltips. One pixel here is one pixel of the interface's sheet (see ui/pixui.js).

// ---------------------------------------------------------------- icons

const ICON_PAL = {
  w: '#ffffff', c: '#a8ecff', b: '#3f8cff', d: '#1c3f9c', p: '#e4d8ff', v: '#9a6cff', V: '#4a2aa8', k: '#140a34',
  r: '#ff6a5a', R: '#a02436', g: '#8affb8', G: '#2aa860', y: '#ffe08a', Y: '#c08a34', s: '#d4def0', S: '#7484a8', n: '#3a4668',
  t: '#7ae0b4', T: '#2a7464', o: '#ff9a4a', O: '#a8481c', e: '#d8b898', E: '#785448',
  q: '#ff9cc4', Q: '#a02c64', l: '#c8f05a', L: '#4c8418', m: '#ff5a6a', M: '#8c0c1c',
};
const ICONS = {
  chain: [
    '................', '..........cc....', '........cwc.....', '......cwwb......', '.....cwwb.....c.', '....cwwb.....cc.', '...cwwb.....cwc.', '...cwb.....cwb..',
    '..cwwb....cwwb..', '..cwb....cwwb...', '..cwb...cwwb....', '...cb..cwwb.....', '......cwwb......', '....bcwwb.......', '...bbbb.........', '................',
  ],
  smash: [
    '............wc..', '...........wwc..', '..........wwcb..', '.........wwcb...', '........wwcb....', '.......wwcb.....', '..y...wwcb...y..', '...y.wwcb...y...',
    '....wwcb...y....', '.y.wwcb.y.......', '..wwwyyyyy..y...', '.yywwwwwyyy.....', '..yyywwyyyyyy...', '.y..yyyyy..y....', '...y..y...y..y..', '................',
  ],
  dash: [
    '................', '........c.......', '........cc......', '.bbbb...cwc.....', '........cwwc....', '..dddbb.cwwwc...', '........cwwwwc..', '.bbbbbb.cwwwwwc.',
    '........cwwwwc..', '..dddbb.cwwwc...', '........cwwc....', '.bbbb...cwc.....', '........cc......', '........c.......', '................', '................',
  ],
  rend: [
    '......vvv.......', '........vvvv....', '..........vpvv..', '...........vppv.', '............vwpv', '............Vwwv', '.............vwv', '.............vwp',
    '.............vwp', '.............vwv', '............Vwwv', '............vwpv', '...........vppv.', '..........vpvv..', '........vvvv....', '......vvv.......',
  ],
  shade: [
    '..........ccc...', '.V.......cwwwc..', '..VV.....cwwwc..', '.VkkV...dbcccbd.', '.VkkV..dbbbbbbd.', '.VVVV..dbbbbbbd.', 'VkkkkV.dbbbbbd..', 'VkkkkV..dbbbbd..',
    'VkkkkV..dbbbbd..', '.VkkV...dbbbbd..', '.VkkV...db.dbd..', '.VkkV...db..bd..', '..VkV..db...bd..', '..V.V..db...dbd.', '...V............', '................',
  ],
  vital: [
    '.............w.w', '..............ww', '..........r.wwww', '...........wwcw.', '..........wwcw.w', '.........wwc.r..', '........wwc...r.', '.......wwc......',
    '..r...wwc.......', '.....wwc........', '.y..wwc.........', '..yywc..........', '...yy...........', '..Yyyy..........', '.YY..y..........', 'YY..............',
  ],
  cyclone: [
    '.....cccccc.....', '...cwwwwwwwcc...', '..cwwbbbbbwwwc..', '.cwbb.....bbwwc.', '.cb...cccc..bwc.', 'cw...cwwwwc..bwc', 'cb..cwwbbwwc..wc', 'cb..cwb..bwc..wc',
    'cw..cwwb..b...wc', 'cwb..cwwb....bwc', '.wwb..bbb...bwc.', '.cwwb.......bwc.', '..cwwbbb..bbwc..', '...bcwwwwwwwc...', '.....bbcccb.....', '................',
  ],
  lunge: [
    '..V.........V...', '.VvV.......VvV..', '.VvvV.....VvvV..', '.VvpvVVVVVvpvV..', '.VvvvvvvvvvvvV..', 'VvvvvvvvvvvvvvV.', 'VvVwvvvvvvvwVvV.', 'VvvVwwvvvwwVvvV.',
    '.VvvvvvvvvvvvV..', '..VvvvvvvvvvV...', '...VvvvkkvvV....', '...VwvkkkkwV....', '...VwvVkkVwV....', '....VwVVVwV.....', '.....V...V......', '................',
  ],
  toll: [
    '.......yy.......', '......y..y......', '.......yy.......', '......pwvv......', '.....pwvvvV.....', '.....pwvvvV.....', '....pwvvvvVV....', '....pwvvvvVV....',
    '....pwvvvvVV....', '...pwvvvvvvVV...', '..pwwvvvvvvVVV..', '..yyyyyyyyyyYY..', '.......yY.......', 'c..bb......bb..c', '.cc..bbbbbb..cc.', '...ccc....ccc...',
  ],
  trap: [
    '.......w........', '..w....w....w...', '...w...w...w....', '....wwwwwww.....', '...ww..w..ww....', '..w.w.www.w.w...', '..w..wwvww..w...', 'wwwwwwvvvwwwwww.',
    '..w..wwvww..w...', '..w.w.www.w.w...', '...ww..w..ww....', '....wwwwwww..vv.', '...w...w...wvVVv', '..w....w....VkkV', '.......w....vVVv', '.............vv.',
  ],
  outcry: [
    '..............vv', '............vvpw', '..........vvpwwp', '.v......vvpwwpvv', '..v...vvpwwpvv..', '.V.vvvpwwpvv....', '..vVkkvwpvv...b.', 'vvVkppkvv....bb.',
    '.VkpwwpkV...bb..', '.VkpwwpkV..bb...', 'vvVkppkV..bb....', '..VVkkVvvbb.....', '.v.VVVv.bbb.....', '..v.v..v.bbb....', '...v...v........', '................',
  ],
  grave: [
    '................', '...v........v...', '...V..v....VV...', '..vV..V..v.vV...', '..vk.vk..Vv.k...', '..kk.kk.vk.kk.v.', '..kkvkkvkk.kkvk.', '..kkkkkkkk.kkkk.',
    'v.kkkkkkkkkkkkk.', 'V..kkkkkkkkkkk..', '.V..kkpkkkpkk..v', '.vVvkkkkkkkkkvV.', '..vVVkkkkkkkVVv.', 'SSssSvVVkkVVvSss', '.SSsSSvvVVvvSsSS', '...SS..SSSS.SS..',
  ],
  order: [
    '.......v........', '..v....vv....v..', '..vv..vVvv..vv..', '..vVv.vkVv.vVv..', '.vvkVvvkkVvVkvv.', '.vVkkVVkkkVkkVv.', '.vkkkkkkkkkkkkv.', 'vVkkkkkkkkkkkkVv',
    'vVkkppkkkkppkkVv', 'vVkkkwpkkpwkkkVv', '.vkkkkkkkkkkkkv.', '.vVkkkkkkkkkkVv.', '..vVkkkkkkkkVv..', '...vVVkkkkVVv...', '.....vvvvvv.....', '................',
  ],
  potion: [
    '......YYYY......', '......yyYY......', '......ssSS......', '.......sS.......', '......ssSS......', '.....s....S.....', '....s......S....', '...sgggggggGS...',
    '...sgwggggGGS...', '..sgwgggggGGGS..', '..sgwgggggGGGS..', '..sggggggGGGGS..', '..sggggGGGGGGS..', '...sGGGGGGGGS...', '....SSSSSSSS....', '................',
  ],
  riposte: [
    'v..............w', '.vv...........ww', '..vVv........wwc', '...vkV......wwc.', '....VkkV...wwc..', '.....Vkk..wwc...', '......V..wwc..v.', '.......kwwc..vv.',
    '......kwwc.VkVv.', '.....kwwcVkkVv..', '.y..kwwc.VkVv...', '..yywwc...Vv....', '...yyc....v.....', '..Yyyy..........', '.YY..y..........', 'YY..............',
  ],
  counter: [
    '.......b........', '.......bb.......', '..b...bcb....b..', '...bb.bcb..bb...', '...bccbcbbccb...', '....bcwwwwcb....', '.....bwwwwb.....', 'bbbbcwwwwwwcbbbb',
    '..bbcwwwwwwcbb..', '.....bwwwwb.....', '....bcwwwwcb....', '...bccbbcbccb...', '...bb..bcb.bb...', '..b....bcb...b..', '.......bb.......', '........b.......',
  ],
  position: [
    '.....rrrrrr.....', '...rrRRRRRRrr...', '..rR........Rr..', '.rR..........Rr.', '.r.....ss.....r.', '......ssss......', '......ssSS......', '.....ssssSS.....',
    '.....ssssSS.....', '......ssSS......', '.c....s..S....c.', '.cb..........bc.', '..cb........bc..', '...ccbbbbbbcc...', '.....cccccc.....', '................',
  ],
  parts: [
    '................', '..ssssssssssss..', '..sSSSSkSSSSSs..', '..sSSSkSSSSSSs..', '..sSSSkkSSSSSs..', '..sSSSSkkSSSSs..', '..sSSSSSkSSSSs..', '..sSSSSkSSyySs..',
    '...sSSSkkyYYs...', '...sSSSSkkYSs...', '....sSSSkSSs....', '.....sSkkSs.....', '......skss......', '.......ss..y....', '..........yY....', '................',
  ],
  crown: [
    '................', '.......v........', '......vpv.......', '.v....vpv....v..', '.vv..vvpvv..vv..', '.vpv.vkpkv.vpv..', '.vkpvvkkkvvpkv..', '.vkkkvkkkvkkkv..',
    '.vkkkkkkkkkkkv..', '.vkkkkkkkkkkkv..', '..vkkkkkkkkkv...', '..vvvvvvvvvvv...', '..yyYyywyyYyy...', '..YYYYYYYYYYY...', '................', '................',
  ],
  // materials and gear (data/gear.js)
  mSalt: [
    '................', '........w.......', '.......wsS......', '.......wsS......', '...w...wsS..w...', '..wsS..wsS.wsS..', '..wsS.wwsS.wsS..', '..wsSwwssSSwsS..',
    '.wwsSwsssSSwsSS.', '.wssSwsssSSssSS.', 'wwssSSssssSSssSS', 'wsssnSssssSnssSS', '.nnnnnnnnnnnnnn.', '................', '................', '................',
  ],
  mEmber: [
    '.......o........', '......oo...o....', '...o..oyo.......', '......oyyo......', '.....oywyo..o...', '....ooywwyo.....', '...nooyywyoon...', '..nEEooyyooEEn..',
    '..nkEEOooOEkkn..', '.nkEOkEOOEkOEkn.', '.nkkOoOkkOoOkkn.', '.nkEEkOooOkEEkn.', '..nkkkEOOEkkkn..', '...nnkkkkkknn...', '.....nnnnnn.....', '................',
  ],
  mBronze: [
    '................', '...tttt.tttt....', '..tYyyyttyyTt...', '..TywyyytyyYTt..', '.tYyyyyttyyyYT..', '.TyytTTtyyyyYTT.', '.TyyyTtyyytYYYT.', '.tYyyyyyytTYYT..',
    '..TYyytyyyTYYT..', '..tTYyTyyYYTT...', '...TTYYYYYTT....', '..t..TTTTT..t...', '..T....t....T...', '.......T........', '....t.....t.....', '................',
  ],
  mOath: [
    '................', '.....yyyyy......', '...yywwyyYYY....', '..ywwy...YYYY...', '..ywy......YYY..', '.yyy........YY..', '.ywy.........y..', '.yyY............',
    '.yyY......w.....', '.yyY.........y..', '.yyyY.......yYY.', '..yyYY.....yYYY.', '..YyYYYY.yYYYY..', '...YYYYYYYYYY...', '.....YYYYYY.....', '................',
  ],
  mFang: [
    '..RrR...........', '.RreeeEE........', '.rewwweeE.......', '.RewwwwweE......', '..Eewwwwwe......', '...EeewwwweE....', '....EEewwwweE...', '......EewwwwE...',
    '.......EewwweE..', '........EewweE..', '.........EewweE.', '..........EeweE.', '...........EewE.', '............EeE.', '.............EE.', '..............E.',
  ],
  mMane: [
    '..o....o...o....', '..Oo..oO..oO..o.', '..EO..OE..OE.oO.', 'o.EeO.EeO.eE.OE.', 'Oo.eE.EeE.eE.Ee.', '.OE.eEEeEEeEEe..', '..Ee.eEeEeeEe...', '...EeEeeEeEee...',
    '....EeEeEeEe....', '....EEeEeEeE....', '.....EeEeEe.....', '.....YyyyyY.....', '......EeEeE.....', '.....EeEeEe.....', '......E.E.E.....', '................',
  ],
  mBone: [
    '................', '...........ee...', '..........ewwe..', '..........ewwwee', '.....SSS.ewwwwwe', '....SssSSwwweeE.', '...Ss..nswwE....', '...Ss.eewsS.....',
    '...Ss.ewwsS.....', '...nSewwnsS.....', '....ewwESSn.....', '.eeewwEnnn......', 'ewwwwwE.........', 'Eewwwe..........', '..ewwE..........', '...EE...........',
  ],
  mBell: [
    '................', '.....t..........', '....tttT..t.....', '....twtTTtT.....', '...ttwtttTTT....', '...twttttTTT....', '...twtttTTTTT...', '..ttwtttTTT.....',
    '..twttttTTTT....', '..twtttttTTTTT..', '.ttttttttTTTTT..', '.YywyyyyyyYYYY..', '.YyyyyyyYYYY....', '..YYYYYYY.......', '................', '................',
  ],
  mHelm: [
    '................', '.....ttttt......', '...ttwwttttT....', '..ttwttttttTT...', '..twtttttttTTT..', '.ttwttttttTTT...', '.twttttttTTT....', '.tkkkkkttTT.....',
    '.tkcckkkTTTT....', '.ttkkkkTTTT.....', '.ttttttTTT......', '..tkttkTTTT.....', '..tkttkTTT......', '...tttttT.......', '....tttT........', '................',
  ],
  mLink: [
    '................', '..YYYYYY........', '.YywwyyyY.......', '.YyY..YyyY......', '.YyY...YyY......', '.YyY..ttttttt...', '.YyyYttTTTwttT..', '..YyytTyY..TtT..',
    '...YYtTY....tT..', '.....tT.....tT..', '.....ttT...ttT..', '......ttttttTT..', '.......TTTTTT...', '................', '................', '................',
  ],
  mGlove: [
    '................', '....yy.yy.......', '...ywyywyyy.....', '...yYyyYyYyyy...', '...yYyyYyYyYy...', '...yYyyYyYyYy...', '.yyyyyyyyyyyy...', 'yYYynnnnnnnyY...',
    'ywyynSSSSSnyY...', '.yYynSyySSnyY...', '..yYnSSSSSnYY...', '...yYnnnnnYY....', '...ynnnnnnnY....', '..ywyyyyyyyYY...', '..YYYYYYYYYYY...', '................',
  ],
  mVisor: [
    '................', '..yyyyyy..yyyy..', '.yywwyyk.yyyyYY.', '.ywyyyyk.kyyyYY.', '.yyyyyyk.yyyyYY.', '.ykkkkkk.kkkkkY.', '.yykkkk.kkkkkYY.', '.yyyyyk.yyyyyYY.',
    '..yyyyk.yyyyYY..', '..yykyk.ykyYYY..', '..yyky.kykyYYY..', '...yky.ykyYYY...', '...yyk.yyyYY....', '....yk.yYYY.....', '.......YYY......', '................',
  ],
  mHalo: [
    '..............y.', '...........y.yw.', '...........yyy..', '........y.yywy..', '.......yyyywY...', '.......yywyY....', '....y.yywyYY....', '....yyywyY......',
    '.....ywyY.......', '...yyywyY.......', '....yywYY.......', '.....ywyY.......', '..yyyyyY........', '....yyY.........', '.....y..........', '................',
  ],
  iTooth: [
    '..............ww', '.............wwE', '...........wwwE.', '..........wwkoE.', '.........wwkoEE.', '........wwkokE..', '.......wwkokkeE.', '......wwkokkE...',
    '.....wwkokkEeE..', '....ewkokkE.....', '..R.ewkokEeE....', '..RReekkE.......', '...RRERE........', '...EE.RRE.......', '..EE...RR.......', '.ER.............',
  ],
  iClapper: [
    '.......t........', '.......tT.......', '.tttt..tT.......', 'tSSSSttttTTT....', 'tnnnnnngnnnnTT..', 'tnkkknggnkkkkkT.', 'tnkkkngnnnkkTTkt', 'tnkkknngnkT...Tt',
    'TnnnnnSkkT.....t', '.TTTT.gS........', '......gS........', '......gS........', '......SS........', '.....TSST.......', '......EE........', '.......E........',
  ],
  iOathless: [
    '..............yy', '............yyk.', '...........ykk..', '..........ykkn..', '.........ykkn...', '........ykknYY..', '.......ykykn....', '......ykykn.....',
    'Y....ykykn......', '.YY.ykykn.......', '..YYYkkn........', '...nYYn.........', '...kknYY........', '..kk...YY.......', '.kn......Y......', 'Y...............',
  ],
  iHide: [
    '..............S.', '....E.E.E.....S.', '.wwnkEkEkEkEnSS.', 'wsssnkkkkkkknnSS', 'soksssnkkknnkkn.', 'sssskwsnnnSnkkn.', 'wkwkSSEkokSnEkE.', 'w.wkEEkkoknnkEk.',
    '..EkEkSnkonnEkE.', '...E.knnokn.EkE.', '.....nSkonn..E..', '....SnnkkSnn....', '...Snk.Sn.knn...', '...Sk..nk..kn...', '...k...k....k...', '................',
  ],
  iPlate: [
    '..S..........S..', 'S.SS........SS.S', 'SSSnS.S..S.SnSSS', '.SnnnSSkkSSnnnS.', 'SSnnnnnkknnnnnSS', 'SnnkknSnnSnkknnS', 'nkkkkSnncnnSkkkn', '.SnnSnnkcknnSnn.',
    '..kkSnkccknnkk..', '...kSnkckknnk...', '....nSnkcknn....', '.....nnkknn.....', '....SSnnnnSS....', '...SnnkSnknnS...', '...Snk.nk.knn...', '....k...k..k....',
  ],
  iHelm: [
    '..S..........S..', '.SS..........SS.', '.Sn....Sn....nS.', 'SSn...SSnn...nSS', 'Snn..SnSnkn..nnS', 'SnnnSnkSnkknnnnS', '.SnnnkkSnkkknnn.', '..SSnkkSnkkknn..',
    '...SnnkSnkknn...', '...Sbbk.nkbbk...', '...SkccSnccnk...', '...SnkkSnkknk...', '....SnkSnknk....', '....nSknknnR....', '..RR.nkkk.RRrR..', '...RRRrrRRR..R..',
  ],
  iLeash: [
    '................', '....OOOOOOO.....', '..OOooyooooOO...', '.OOo......oOOO..', '.Oo.........OO..', '.Oo.........OO..', '.OOo.......oOR..', '..OOoooooooOR...',
    '...ROOOOOORR....', '......sSs.......', '......S.S.......', '......sSs.......', '.......Ss.......', '.......s..w.....', '......s.........', '........S..s....',
  ],
  iChain: [
    '.ttt............', '.t.T............', '.tTTttt.........', '....t.T.........', '....tTTttt......', '.......t.T......', '.......tTTttt...', '..........t.T...',
    '..........tTTT..', '.........yyyyY..', '........yywyyYY.', '........ywyyyYY.', '........yyyyyYY.', '........yyyYYYY.', '.........YYYYY..', '................',
  ],
  iSun: [
    '.......yy.......', '.......yw.......', '.......yy.......', '..y...YYYY...y..', '...Y.ykkkky.Y...', '....ykkkkkky....', '...YkkkkkkkkY...', 'yyyYkkkkkkkkYyyy',
    'ywyYkkkkkkkkYywy', '...YkkkkkkkkY...', '....ykkkkkky....', '...Y.ykkkky.Y...', '..y...YYYY...y..', '.......yy.......', '.......wy.......', '.......yy.......',
  ],
  iKatana: [
    '..............ws', '.............wsq', '............wsq.', '...........wsq..', '..........wsq...', '.........wsq....', '........wsq.....', '.......wsq......',
    '......wsq.......', '.....wsq........', '...YYsq.........', '..YkyY..........', '..kQkY..........', '.kQk............', 'kQk.............', 'kk..............',
  ],
  iShroud: [
    '...S........S...', '..SnS......SnS..', '.Sn.nS....Sn.nS.', '.n...nSkkSn...n.', '.n..qqkkkkqq..n.', '....qskkkksq....', '...qskkQQkksq...', '...qkkQwwQkkq...',
    '...qkkQwwQkkq...', '...qskkQQkksq...', '....qskkkksq....', '....sqkkkkqs....', '...s.sqkkqs.s...', '..s..s.qq.s..s..', '.....s....s.....', '................',
  ],
  iVigil: [
    '................', '..SSSS....SSSS..', '.SnnnnS..SnnnnS.', '.SnlnnnSSnnnnnS.', '.SnnlnnkknnnnnS.', '..Snnlnkknnnn...', '...nnlLkknnnk...', '...nklLkknnkk...',
    '...nkkLlknnk....', '....nkklknn.....', '....nkkkknn.yy..', '.....nkkkn.yLLy.', '.....SnnnS.ylwLy', '....SnkSnkn.yLLy', '....Sk..nk..yyy.', '................',
  ],
  iMantle: [
    '.......kk.......', '..k...kMMk...k..', '.kMk.kMmmMk.kMk.', '.kMMkMMmmMMkMMk.', 'kMMMMMMwmMMMMMMk', 'kMkMMMMmmMMMMkMk', 'kMkkMMMMMMMMkkMk', 'kM.kMMkMMkMMk.Mk',
    'k..kMkkMMkkMk..k', '...kMk.MM.kMk...', '...kM..MM..Mk...', '...kM..kk..Mk...', '...k...kk...k...', '................', '................', '................',
  ],
  iRobe: [
    '................', '....VVk..kVV....', '...VVVqkkqVVV...', '..VVVVkqqkVVVV..', '.VVVVkkkqkkVVVV.', '.VV.kkkqkkkk.VV.', '.VV.kkqkkkkk.VV.', '.VV.QQQQQQQQ.VV.',
    '.kk.qQQwQQQq.kk.', '....kkkkkkkk....', '....kkkkkkkk....', '....kVkkkkVk....', '...kVVkkkkVVk...', '...kVVkkkkVVk...', '...kkkk..kkkk...', '................',
  ],
  iTrip: [
    '................', '.qq..........qq.', '.qwq........qwq.', '..qq........qq..', '...q........q...', '...q..q.....q...', '...q.qwq....q...', '...qqqwqqqqqqq..',
    '...QQ.qq.QQQQ...', '...q........q...', '...q........q...', '...q........q...', '..qq........qq..', '.qwq........qwq.', '.qq..........qq.', '................',
  ],
  iLantern: [
    '.......nn.......', '......n..n......', '.......nn.......', '.....SSSSSS.....', '....SnnnnnnS....', '....nlwwwllnS...', '....nlwwlllLn...', '....nllwlllLn...',
    '....nllllllLn...', '....nlllllLLn...', '....nLlllLLLn...', '....nLLLLLLLn...', '....SnnnnnnS....', '.....SSSSSS.....', '................', '................',
  ],
  iDraw: [
    '................', '................', '..SSSSSSSSSSs...', '..SwwwwwwwwSSs..', '..SSSSSSSSSSSs..', '......SSnSSSs...', '.....SnnnnSs.ww.', '.....SnSSnS.wyyw',
    '....YYSnnSs..ww.', '...YyYY.Ss......', '...YyY..........', '..YyYY..........', '..YyY...........', '..YYY...........', '................', '................',
  ],
  mBrass: [
    '................', '................', '...........Y....', '..........YyY...', '.........YyyY...', '........YyyY....', '.......YyyY.....', '......YwyY......',
    '.....YwyY..Y....', '....YyyY..YyY...', '....YyY..YwyY...', '.....Y..YwyY....', '.......YyyY.....', '.......YyY......', '........Y.......', '................',
  ],
  iBlossom: [
    '................', '......qq........', '.....qwwq.......', '.....qwqq..qq...', '..qq..qq..qwwq..', '.qwwq.yy.qqwq...', '.qwqqyYYyqqq....', '..qqqyYYy.......',
    '....qqyyqq......', '...qwq..qwq.....', '...qwwq.qwwq....', '....qq...qq.....', '..........E.....', '...........E....', '............EE..', '................',
  ],
  // (No Moon: a crescent with its dark side eaten by shadow)
  mMoon: [
    '................', '......pppp......', '....ppwwkkVV....', '...pwwkkkkkVV...', '..pwwkkkkkkkkV..', '..pwkkkkkkkkkV..', '.pwwkkkkkkkkkkV.', '.pwkkkkkkkkkkkV.',
    '.pwkkkkkkkkkkkV.', '.pwwkkkkkkkkkkV.', '..pwkkkkkkkkkV..', '..pwwkkkkkkkkV..', '...pwwkkkkkVV...', '....ppwwkkVV....', '......pppp......', '................',
  ],
  mPetal: [
    '................', '................', '.....q..........', '....qwq.....q...', '....qqQ....qwq..', '.....Q.....qQ...', '................', '..qq......q.....',
    '.qwqq....qwq....', '.qqQQ...qwqQ....', '..QQ.....qQ.....', '.........Q......', '....q...........', '...qwQ.....qq...', '....Q.....qwQ...', '................',
  ],
  mBloom: [
    '................', '.....qqq........', '....qwwqq.qqq...', '....qwqqQqwwqq..', '.....qqQQqwqqQ..', '..qqq.QyyQqqQ...', '.qwwqqyYYyQQ....', '.qwqqQyYYyqqq...',
    '..qqQQQyyQqwwq..', '...QQqqQQqqwqQ..', '....qwwqQQqqQ...', '....qwqqQ.QQ....', '.....qqQ........', '......Q.........', '................', '................',
  ],
  mBough: [
    '................', '..........q.....', '.........qwq....', '....q.....q.E...', '...qwq.....E....', '....q.E...E.....', '.....E.E.E......', '......EeE..q....',
    '......EeE.qwq...', '.....EeeE..q....', '.....EeEEEE.....', '....EeeE........', '....EeE.........', '...EeeE.........', '...EEE..........', '................',
  ],
  mSleeve: [
    '................', '..VVVVVV........', '.VvvvvvVVV......', '.VvqqvvvvVVV....', '.VvvvqqvvvvVV...', '.VvvvvvqqvvvV...', '..VvvvvvvqvvV...', '..VvvvvvvvvvV...',
    '...VvvvvvvvV....', '...VvvvvvvV.....', '....VvV.VvV.....', '....V.V..V.V....', '...V......V.....', '................', '................', '................',
  ],
  mTsuba: [
    '................', '.....YYYYYY.....', '...YYyyyyyyYY...', '..YyyYYYYYYyyY..', '..YyY.kkkk.YyY..', '.YyY.kk..kk.YyY.', '.YyYkk.ww.kkYyY.', '.YyYk.w..w.kYyY.',
    '.YyYk.w..w.kYyY.', '.YyYkk.ww.kkYyY.', '.YyY.kk..kk.YyY.', '..YyY.kkkk.YyY..', '..YyyYYYYYYyyY..', '...YYyyyyyyYY...', '.....YYYYYY.....', '................',
  ],
  iFang: [
    '..............lw', '.............lLl', '............lLk.', '...........GlL..', '..........lLk...', '.........GlL....', '........lLk.....', '.......GlL......',
    '......lLk.......', '.....GlL........', '...YYLk.........', '..YkyY..........', '..kGkY..........', '.kGk............', 'kGk.............', 'kk..............',
  ],
  iShed: [
    '................', '..GGG......GGG..', '.GlllG....GlllG.', '.GlGlGGkkGGlGlG.', '.GGllGkkkkGllGG.', '..GGGkkllkkGGG..', '...kkkllllkkk...', '...kklGllGlkk...',
    '...kkllllllkk...', '...kklGllGlkk...', '....kkllllkk....', '....ekkllkke....', '...e.ekkkke.e...', '..e..e.kk.e..e..', '.....e....e.....', '................',
  ],
  iTongue: [
    '................', '.....GGGGGG.....', '...GGllllllGG...', '..GllllllllllG..', '..GlkllllllklG..', '..GllllllllllG..', '...GGllllllGG...', '.....GGmmGG.....',
    '.......mm.......', '.......mm.......', '......mmmm......', '.....mm..mm.....', '....mm....mm....', '....m......m....', '................', '................',
  ],
  mScale: [
    '................', '................', '......GGGG......', '....GGllllGG....', '...GllwllllLG...', '..GllwlllllLLG..', '..GlllllllLLLG..', '..GllllllLLLLG..',
    '..GlllllLLLLLG..', '...GllLLLLLLG...', '...GGLLLLLLGG...', '.....GGLLGG.....', '.......GG.......', '................', '................', '................',
  ],
  mVenom: [
    '................', '.......ll.......', '......lwwl......', '......lwll......', '.....GlllLG.....', '....GllllLLG....', '...GlwlllLLLG...', '...GlwllLLLLG...',
    '...GllllLLLLG...', '...GlllLLLLLG...', '....GLLLLLLG....', '.....GGLLGG.....', '.......ll.......', '........l.......', '.......l........', '................',
  ],
  mHoodP: [
    '................', '.....GGGGGG.....', '...GGllllllGG...', '..GllGllllGllG..', '.GllGllllllGllG.', '.GlGllkllkllGlG.', '.GlGllkllkllGlG.', '.GllGllllllGllG.',
    '..GllGllllGllG..', '..GlllGGGGlllG..', '...GllllllllG...', '....GGllllGG....', '......GGGG......', '................', '................', '................',
  ],
  mVert: [
    '................', '....s......s....', '...sSs....sSs...', '...sSSs..sSSs...', '....sSSssSSs....', '.....sSwwSs.....', '..sssSwSSwSsss..', '.sSSSSwSSwSSSSs.',
    '..sssSwSSwSsss..', '.....sSwwSs.....', '....sSSssSSs....', '...sSSs..sSSs...', '...sSs....sSs...', '....s......s....', '................', '................',
  ],
  mBarb: [
    '................', '............G...', '...........Gl...', '..........GlG...', '.....G...GlG....', '....GlG.GlG.....', '.....GlGlG......', '..G...GlG.......',
    '.GlG.GlGlG......', '..GlGlG.GlG.....', '...GlG...GlG....', '..GlG.....G.....', '.GlG............', '.GG.............', '................', '................',
  ],
  mPelt: [
    '................', '..E..E..E..E....', '.EeEEeEEeEEeE...', '.EeeeeeeeeeeEE..', '.EesSsseeSsseE..', '..EeeeeeeeeeeE..', '..EesseeeesseE..', '.EeeeeeeeeeeeE..',
    '.EeSseeeeSseeEE.', '.EeeeeeeeeeeeeE.', '..EeeeoeeeoeeE..', '..EEeeeeeeeeEE..', '...EEeEEeEEeE...', '....E..E..E.....', '................', '................',
  ],
  mSilt: [
    '................', '................', '.......w........', '................', '.......tt.......', '......tttT......', '.....twttTT.....', '....ttwtttTT....',
    '...ttttttTTTT...', '..tttwtttttTTT..', '.ttttttttTTTTTT.', '.TTTTTTTTTTTTTT.', '..nnnnnnnnnnnn..', '................', '................', '................',
  ],
  mThread: [
    '................', '.....qqqqqq.....', '...qqwwqqqqQQ...', '..qwwqqqqqqqQQ..', '..qQQQQQQQQQQQ..', '..qqwqqqqqqqQQ..', '..qQQQQQQQQQQQ..', '..qwqqqqqqqqQQ..',
    '..qQQQQQQQQQQQ..', '..qqqqqqqqqqQQ..', '...QQqqqqqqQQ...', '.....QQQQQQ.....', '.......q........', '........q.......', '.......q........', '................',
  ],
  mRust: [
    '................', '.......YY.......', '.....YYyYO......', '....YyyOOYO.....', '...YyOyyyOOO....', '..YyyyOOyyOO....', '..YOyyyyOOyYO...', '.YyyOOyyyyOOO...',
    '.YyyyyOyyOOO....', '..OOyyyOOOO.....', '...OOOyOO..O....', '.....OOO...OO...', '..O.........O...', '.OO.............', '................', '................',
  ],
  mGlass: [
    '................', '..........l.....', '.........llL....', '........lwlL....', '.......lwlLL....', '......lwllL.....', '.....lwllLL.....', '....lwlllL......',
    '...lwlllLL......', '...llllLL.......', '..lllLLL........', '..lLLL..........', '..LL............', '................', '................', '................',
  ],
  mHeart: [
    '................', '...qqq...qqq....', '..qwwqq.qqqQQ...', '.qwqqqqqqqqqQQ..', '.qqqQqqqqQqqQQ..', '.qqqqQqqQqqqQQ..', '.qqqqqQQqqqqQQ..', '..qqqQqqQqqQQ...',
    '...qQqqqqQqQ....', '....qqqqqQQ.....', '.....qqqQQ......', '......qQQ.......', '.......Q........', '................', '................', '................',
  ],
  mLamp: [
    '................', '.......nn.......', '......n..n......', '......nnnn......', '.....SSSSSS.....', '....Snnnnnnn....', '....nlwwllLn....', '....nlwlllLn....',
    '....nllllLLn....', '....nlllLLLn....', '....nLLLLLLn....', '....Snnnnnnn....', '.....SSSSSS.....', '......nnnn......', '................', '................',
  ],
  mPinion: [
    '..............m.', '............mmw.', '..........mmmwm.', '.........mmmwmM.', '........mmmwmM..', '.......mmmwmMM..', '......mmmwmMM...', '.....mmmwmMM....',
    '....mmmwmMM.....', '...mmmwmMM......', '...mmwmMM.......', '...mwmMM........', '...wMM..........', '..w.............', '.w..............', '................',
  ],
  mLeg: [
    '................', '..kk............', '.kqkk...........', '.kkqkk..........', '..kkqkk.........', '...kkqkkkkkk....', '....kkkqqqqkk...', '.....kkkkkkqkk..',
    '..........kkqk..', '...........kqk..', '...........kqk..', '...........kqk..', '..........kkqk..', '..........kqk...', '..........kk....', '................',
  ],
  mSpin: [
    '................', '.....kkkkk......', '....kqqqqqk.....', '...kqwwqqqQk....', '...kqwqqqqQk....', '...kqqqqqQQk....', '....kqqqQQk.....', '.....kQQQk......',
    '......kkk.......', '.......w........', '.......q........', '........w.......', '........q.......', '.......w........', '.......q........', '................',
  ],
  mNotch: [
    '................', '.............ws.', '............wsS.', '...........wsS..', '..........wsS...', '.........wsS....', '........wsSS....', '.......wsS.l....',
    '......wsSS......', '.....wsS........', '....wsSS........', '...wsS..........', '..sSS...........', '..SS............', '................', '................',
  ],
  // a length of black spine, bile in its joints
  mSpine: [
    '.......nn.......', '......nSSn......', '....nnSssSnn....', '.....nSssSn.....', '......nSSn......', '.......LL.......', '....nnSssSnn....', '.....nSswSn.....',
    '......nSSn......', '.......lL.......', '....nnSssSnn....', '.....nSssSn.....', '......nSSn......', '.......lL.......', '.......L........', '................',
  ],
  mPauldron: [
    '................', '......SSSSS.....', '....SSssssSSS...', '...SssswsssSSn..', '..SsswwsssSSSn..', '..Sssws.nsSSSn..', '.SsssssnsSSSnn..', '.SsssssnSSSSn...',
    '.SSsssnSSSSnn...', '..SSSSnSSSnn....', '...nnSSSnnn.....', '.....nnnn.......', '................', '................', '................', '................',
  ],
  mHorn: [
    '................', '.............v..', '............vV..', '...........vVk..', '..........vVk...', '.........vVkk...', '........vVkk....', '.......vVkkk....',
    '......vVkkk.....', '.....vVkkk......', '....vVkkkk......', '...vpVkkk.......', '...vpVkkk.......', '...vvVVkk.......', '....vvVV........', '................',
  ],
  mCrystal: [
    '................', '.......m........', '......mwm.......', '.....mwmmM......', '....mwmmmMM.....', '...mwmmmmMMM....', '...mmmmmmMMM....', '...mmmmmMMMM....',
    '....mmmMMMM.....', '....mmmMMMM.....', '.....mMMMM......', '......mMM.......', '.......M........', '................', '................', '................',
  ],
  iNeedle: [
    '...............w', '..............ws', '.............wsS', '............wsS.', '...........wsS..', '..........wsS...', '.........wsS....', '........wsS.....',
    '.......wsS......', '.....qqsS.......', '....qwqqQ.......', '....qqqQQ.......', '...QqQQQ........', '..kk............', '.kk.............', 'k...............',
  ],
  iWatch: [
    '.............ss.', '............swss', '...........swsSS', '..........swssS.', '.........swsSS..', '........swsSl...', '.......swssS....', '......swsSS.....',
    '.....swssS......', '....swsSS.......', '..LLlsSS........', '...LlLL.........', '...nLnLL........', '..nn..LL........', '.nn.............', 'n...............',
  ],
  iPinion: [
    '...............w', '.............mmw', '...........mmmwm', '..........mmmwmM', '.........mmmwmM.', '........mmmwmM..', '.......mmmwmMM..', '......mmwmmM....',
    '.....mmwmMM.....', '....mwmMM.......', '..MMwmM.........', '...MMM..........', '...kMk..........', '..kk............', '.kk.............', 'k...............',
  ],
  iCandle: [
    '.......o........', '.......oo.......', '......oyo.......', '......oywo......', '.....oywwo......', '......oyyo......', '.......kk.......', '.....wwwkee.....',
    '.....wwwwee.....', '.....wewwee.....', '.....wewweE.....', '.....wwweeE.....', '...YyyyyyyyyY...', '....YYYYYYYY....', '......YyY.......', '.....YYYYY......',
  ],
};
// An icon with a dark line round it, in colour or (dim) in greys. 18 pixels square.
function iconArt(id, dim = false) {
  return uiArt(`icon${id}${dim}`, 18, 18, R => {
    const rows = ICONS[id], at = (x, y) => (rows[y] && rows[y][x] && rows[y][x] !== '.' ? rows[y][x] : null);
    for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) {
      const ch = at(x, y);
      if (ch) {
        const [r, g, b] = hexRGB(ICON_PAL[ch]), v = Math.round((r * 0.3 + g * 0.59 + b * 0.11) * 0.45 + 18);
        R(x + 1, y + 1, 1, 1, dim ? `rgb(${v},${v + 5},${v + 18})` : ICON_PAL[ch]);
      } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) R(x + 1, y + 1, 1, 1, '#03040f');
    }
  });
}

// ---------------------------------------------------------------- the crown

// A broken crown in three pieces. Each fills with black flame, and burns once it is full.
const CROWN = {
  w: 60, h: 44, top: 12,
  pieces: [
    [[3, 30], [0, 8], [5, 11], [9, 18], [13, 13], [16, 15], [15, 22], [18, 30]],
    [[21, 30], [18, 22], [19, 13], [23, 16], [27.5, 0], [32, 16], [36, 13], [37, 22], [34, 30]],
    [[37, 30], [40, 22], [39, 15], [42, 13], [46, 18], [50, 11], [55, 8], [52, 30]],
  ],
  pic: null, key: '',
};
function crownMask() {
  if (CROWN.mask) return CROWN.mask;
  const { w, h, top } = CROWN, m = CROWN.mask = new Uint8Array(w * h);
  CROWN.pieces.forEach((pts, i) => polySpans(pts.map(([x, y]) => [x + 2, y + top]), (y, a, b) => { for (let x = a; x < b; x++) if (y >= 0 && y < h && x >= 0 && x < w) m[y * w + x] = i + 1; }));
  return m;
}
// (x, y): its top left corner. pulse: how long ago a piece filled, counting down from 0.7.
function drawCrown(x, y, auth, pulse) {
  const { w, h, top } = CROWN, m = crownMask(), t = Math.floor(G.time * 10), hot = pulse > 0 && Math.floor(pulse * 16) % 2 === 0;
  const key = [Math.floor(auth / 2), t, hot].join();
  if (CROWN.key !== key) {
    CROWN.key = key;
    const C = Object.fromEntries(Object.entries({ line: '#03040f', steel: '#6478ac', low: '#34446e', in: '#0b1024', dark: '#0a0420', wisp: '#3a2488', edge: '#8a5cff', lit: '#c8b4ff', tip: '#ffffff', gem: '#ffe08a' }).map(([k, v]) => [k, packRGB(...hexRGB(v))]));
    const at = (px, py) => (px >= 0 && py >= 0 && px < w && py < h ? m[py * w + px] : 0);
    CROWN.pic = paintPic(CROWN.pic, w, h, dot => {
      // each full piece burns: three tongues behind it, all the dark outlines first, so they burn as one
      const tongues = [];
      CROWN.pieces.forEach((pts, i) => {
        if (auth < AUTH.seg * (i + 1)) return;
        const mid = [11, 29.5, 47][i];
        [[-5, 0.75], [5, 0.8], [0, 1]].forEach(([dx, k], n) => {
          const len = Math.round((i === 1 ? 25 : 21) * k * (0.86 + hash2(t, n, i + 3) * 0.3)), base = top + (i === 1 ? 17 : 22);
          for (let j = 0; j < len; j++) {
            const u = j / len, sway = Math.round(Math.sin(t * 0.7 + u * 3.4 + n * 2 + i) * 2.2 * u);
            tongues.push([Math.round(mid + dx * (1 - u * 0.3)) + sway, base - j, Math.round(4 * Math.pow(1 - u, 0.85) * (0.75 + 0.25 * Math.cos(u * 5))), u]);
          }
        });
      });
      const span = (cx, y, r, c) => { for (let q = Math.max(0, cx - r); q <= Math.min(w - 1, cx + r); q++) if (y >= 0) dot(q, y, c); };
      for (const [cx, y, r] of tongues) span(cx, y, r + 1, C.line);
      for (const [cx, y, r, u] of tongues) span(cx, y, r, u > 0.72 ? C.lit : C.edge);
      for (const [cx, y, r, u] of tongues) if (r > 0 && u < 0.85) span(cx, y, r - 1, u > 0.5 ? C.wisp : C.dark);
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const s = at(px, py);
        if (!s) {
          if (at(px - 1, py) || at(px + 1, py) || at(px, py - 1) || at(px, py + 1)) dot(px, py, C.line);
          continue;
        }
        const fill = clamp(auth / AUTH.seg - (s - 1), 0, 1), full = fill >= 1, y0 = top + (s === 2 ? 0 : 8), level = top + 30 - fill * (top + 30 - y0) + Math.sin(px * 0.9 + t * 0.9) * (full ? 0 : 0.8);
        const side = at(px - 1, py) !== s || at(px, py - 1) !== s, under = at(px + 1, py) !== s || at(px, py + 1) !== s;
        if (hot && full) { dot(px, py, side || under ? C.tip : C.lit); continue; }
        if (fill > 0 && py >= level) {
          if (!full && py < level + 1.2) dot(px, py, C.lit);
          else dot(px, py, side ? (full ? C.lit : C.edge) : under ? C.wisp : Math.sin(px * 0.7 + Math.sin(py * 0.5 - t * 0.5) * 2) > 0.62 ? C.wisp : C.dark);
        } else dot(px, py, side ? C.steel : under ? C.low : C.in);
        if (py === top + 26 && px === [11, 29, 47][s - 1] + (s === 1 ? 1 : 0)) dot(px, py, full ? C.gem : C.low);
      }
    });
  }
  stamp(CROWN.pic, x, y);
}

// ---------------------------------------------------------------- portraits

// A shadow's face, cut from its own sprite, seen from the front. 30 pixels square.
// Where each face is on its sprite: across and down, 0 to 1.
const PORTRAIT_AT = {
  toller: [0.5, 0.34], fangling: [0.5, 0.42], ridgeback: [0.5, 0.4], ashfang: [0.5, 0.48], oathblade: [0.5, 0.3], oathlance: [0.5, 0.3], thrall: [0.5, 0.3], acolyte: [0.5, 0.26], warden: [0.5, 0.32], hookman: [0.5, 0.26], prentice: [0.5, 0.34],
  thole: [0.5, 0.26], watchman: [0.6, 0.24], bearer: [0.5, 0.42], clutch: [0.5, 0.24],
  weaver: [0.5, 0.5], matron: [0.5, 0.67], spiderling: [0.5, 0.52], leaper: [0.5, 0.56], imp: [0.5, 0.48], golem: [0.5, 0.5], stormling: [0.5, 0.42], eel: [0.5, 0.3],
};
const portraits = {}, portraitSprites = {};
// (Vorn's and the Ronin General's own kits are only their art: their bodies are their shadows' kinds)
const PORTRAIT_AS = { demon: 'vorn', ronin: 'rnGeneral' };
function portraitSprite(type) {
  if (type in portraitSprites) return portraitSprites[type];
  const as = PORTRAIT_AS[type] && (WOLF[PORTRAIT_AS[type]] || (KITS[PORTRAIT_AS[type]] || {}).def) ? PORTRAIT_AS[type] : type;
  if (!WOLF[as] && !(KITS[as] && KITS[as].def)) return (portraitSprites[type] = null);
  const w = makeMob(as, 0, 0, 'ally'), kit = w.kit;
  w.state = 'chase'; w.t = 0; w.flairCd = 99; w.ang = w.rig.ang = w.lastAng = Math.PI / 2;
  w.rig.reset(0, 0, Math.PI / 2);
  if (kit) { w.hidden = false; w.z = kit.hover || 0; w.burst = w.up = true; if (w.pool) { w.pool.k = 1; w.rig.c.rise = w.rig.sp.pose.rise; } }
  for (let i = 0; i < 40; i++) w.animate(STEP, 0, 0, null);
  w.lit = {};
  w.draw(document.createElement('canvas').getContext('2d'), 1);
  const st = w.rig.spr;
  return (portraitSprites[type] = st && st.w ? st : null);
}
function portrait(type) {
  if (portraits[type]) return portraits[type];
  const st = portraitSprite(type), N = 30, c = document.createElement('canvas');
  c.width = c.height = N;
  if (st) {
    // centred on its head, unless there is a better place for it
    const A = st.at, [u, v] = PORTRAIT_AT[type] || (A ? [(A.hx - st.ox) / st.w, (A.hy - st.oy) / st.h] : [0.5, 0.35]);
    c.getContext('2d').drawImage(st.c, 0, 0, st.w, st.h, Math.round(N / 2 - st.w * u), Math.round(N / 2 - st.h * v), st.w, st.h);
  }
  return (portraits[type] = c);
}
const portraitPlate = look => uiArt('plate' + look, 36, 36, (R, g) => {
  const [line, light, tones] = { normal: ['#5a3cc0', '#8a6ce8', ['#241a58', '#171040', '#0d0828']], pick: ['#f4ecff', '#ffffff', ['#6a48d8', '#4a2ea8', '#2c1870']], dim: ['#343a58', '#464e70', ['#151a30', '#10142a', '#0c1020']] }[look];
  R(2, 0, 32, 36, '#03040f'); R(0, 2, 36, 32, '#03040f'); R(1, 1, 34, 34, '#03040f');
  R(2, 1, 32, 34, line); R(1, 2, 34, 32, line);
  shadeArea(g, 2, 2, 32, 32, tones);
  R(3, 2, 30, 1, light); R(2, 3, 1, 30, light);
});
// (x, y): its top left corner. 72 logical pixels square.
function drawPortrait(type, x, y, look = 'normal') {
  stamp(portraitPlate(look), x, y);
  const a = ctx.globalAlpha;
  if (look === 'dim') ctx.globalAlpha = a * 0.4;
  stamp(portrait(type), x + 6, y + 6);
  ctx.globalAlpha = a;
}

// ---------------------------------------------------------------- the signature wheel

function drawWheel() {
  const W = G.wheel, n = W.list.length, grow = easeOut(clamp(W.t / 0.14, 0, 1)), R = W.R * (0.6 + 0.4 * grow), auth = G.player.auth;
  box(0, 0, VW, VH, 'rgba(6,2,24,0.38)');
  // a broken ring, and a spoke to the one picked
  const steps = Math.round(R * 1.1);
  for (let i = 0; i < steps; i++) {
    if (i % 9 > 5) continue;
    const a = i / steps * TAU;
    box(W.cx + Math.cos(a) * R - 1, W.cy + Math.sin(a) * R - 1, 2, 2, i % 9 ? '#6a48d8' : '#c8b4ff');
  }
  const at = i => { const a = i / n * TAU - Math.PI / 2; return [W.cx + Math.cos(a) * R, W.cy + Math.sin(a) * R]; };
  if (W.sel >= 0) {
    const [x, y] = at(W.sel);
    for (let q = 22; q < R - 36; q += 6) box(W.cx + (x - W.cx) / R * q - 1, W.cy + (y - W.cy) / R * q - 1, 4, 4, q % 12 < 6 ? '#f4ecff' : '#8a6ce8');
  }
  W.list.forEach((e, i) => {
    const [x, y] = at(i), up = e.w && !e.w.dead, pick = i === W.sel;
    const X = Math.round((x - 36) / 2) * 2, Y = Math.round((y - 36) / 2) * 2;
    drawPortrait(e.type, X, Y, !up ? 'dim' : pick ? 'pick' : 'normal');
    if (up) bar(X + 8, Y + 62, 56, 4, e.w.hp / e.w.maxHp, '#8a6cff');
    else if (e.pool) bar(X + 8, Y + 62, 56, 4, e.pool.t / REFORM.time, '#5c6490');
  });
  diamond(W.cx, W.cy, 6, '#8a6ce8', '#04050f', auth >= AUTH.seg ? 1 : (auth % AUTH.seg) / AUTH.seg, '#140c36');
  // what it would do, above or below the wheel
  const e = W.list[W.sel];
  if (!e) return;
  const ok = canFire(e, W.target), name = SIGS[e.type].name.toUpperCase(), who = SHADOW_DEFS[e.type].name.toUpperCase(), wide = Math.max(txtWidth(name, 18, 3), txtWidth(who, 11, 2)) + 48;
  const py = W.cy + W.R + 46 < VH - 110 ? W.cy + W.R + 46 : W.cy - W.R - 96;
  slab(Math.round((W.cx - wide / 2) / 2) * 2, py, Math.ceil(wide / 2) * 2, 50);
  txt(name, W.cx, py + 24, 18, ok ? '#f4ecff' : '#7c7898', 'center', 800, 3);
  txt(who, W.cx, py + 41, 11, ok ? '#b49cff' : '#5c5878', 'center', 700, 2);
}

// ---------------------------------------------------------------- tooltips

// A tooltip for an area of the screen, if the mouse is in it. make() returns its lines:
// [text, 'title' | 'text' | 'num'] each. The last one asked for in a frame is the one shown.
const Tip = { lines: null };
function tipFor(x, y, w, h, make) {
  const m = Input.mouse;
  if (m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h) Tip.lines = make();
}
function drawTip() {
  const lines = Tip.lines, m = Input.mouse;
  Tip.lines = null;
  if (!lines) return;
  const k = textK(), z = n => Math.round(n * k), LOOK = { title: [z(14), '#e4f2ff', z(22)], text: [z(12), '#c4d8f8', z(18)], num: [z(12), '#7fe0ff', z(18)] }, W = z(330), rows = [];
  for (const [s, kind] of lines) {
    const [size, color, step] = LOOK[kind || 'text'];
    let cur = '';
    for (const word of s.split(' ')) {
      const next = cur ? cur + ' ' + word : word;
      if (cur && txtWidth(next, size) > W - 28) { rows.push([cur, size, color, step]); cur = word; } else cur = next;
    }
    rows.push([cur, size, color, step]);
  }
  const w = Math.ceil(Math.max(...rows.map(r => txtWidth(r[0], r[1]))) / 2) * 2 + 28, h = Math.ceil((rows.reduce((a, r) => a + r[3], 0) + 18) / 2) * 2;
  const x = Math.round(clamp(m.x + 22, 6, VW - w - 6) / 2) * 2, y = Math.round((m.y + 22 + h > VH - 6 ? Math.max(6, m.y - h - 12) : m.y + 22) / 2) * 2;
  box(x + 2, y + 2, w - 4, h - 4, '#060a1e');
  slab(x, y, w, h);
  let ty = y + 7;
  for (const [s, size, color, step] of rows) { ty += step; txt(s, x + 14, ty - 4, size, color, 'left', 600); }
}
