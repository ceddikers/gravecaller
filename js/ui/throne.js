'use strict';
// The Throne: the talent screen, opened from the hub. Each tree has a tab and a layout of its own, and
// there is a card for whichever talent is picked. Rules and numbers are in data/talents.js.
//
// To add a talent: give it to its branch or line there, and put it in that tree's layout here (at, and
// links if it has any). No other tree changes. tools/talents.html checks that they all have a place.

// Small pictures, 9 pixels square. w: bright, c: the branch's colour, d: dark.
const GLYPHS = {
  gEmber: ['....c....', '...ccc...', '..cc.cc..', '..c.w.c..', '.c.www.c.', '.c.www.c.', '..c.w.c..', '.wwwwwww.', 'w.......w'],
  gArm: ['wwww.....', 'w..ww....', '.w...ww..', '..w...ww.', '...c...ww', '...cc..w.', '..c.cc...', '.c...c...', 'c.....c..'],
  gBlack: ['..c...c..', '.cc..cc..', '.c.c.c.c.', 'c..ccc..c', 'c...c...c', '.c.....c.', '..ccccc..', '.........', 'wwwwwwwww'],
  gAnswer: ['w.......c', '.w.....cc', '..w...c.c', '...w.c...', '....c....', '...c.w...', '..c...w..', '.c.....w.', 'c.......w'],
  gTwin: ['....w....', '...wcw...', '...wcw...', '..wc.cw..', '..wc.cw..', '.c.w.w.c.', '.c..w..c.', '..ccccc..', '....w....'],
  gSixth: ['.w.w.w...', '.........', '.w.w.w...', '.........', '......c..', '.....ccc.', '....c.c.c', '......c..', '......c..'],
  gTide: ['ccccccccc', 'c.......c', 'c.wwwww.c', 'c.w...w.c', 'c.w.c.w.c', 'c.w...w.c', 'c.wwwww.c', 'c.......c', 'ccccccccc'],
  gSun: ['c...c...c', '.c.www.c.', '..wcccw..', '.wc...cw.', 'cwc...cwc', '.wc...cw.', '..wcccw..', '.c.www.c.', 'c...c...c'],
  mPuppet: ['w........', '.w.......', '..w......', '...c.....', '....c....', '.....c...', '......w..', '.......w.', '........w'],
  mKept: ['...www...', '..w...w..', '.w.c.c.w.', '.w.....w.', '.w..c..w.', '.w.....w.', '.w.w.w.w.', '..w.w.w..', '.........'],
  mTug: ['c........', '.c.......', '..c......', '...cccc..', '......c..', '......c..', '..wwww.c.', '.w....w..', 'w......w.'],
  mLast: ['..www....', '.w...w...', 'w.....w..', '....c.w..', '...ccc...', '..c.c.c..', '....c....', '....c....', '....c....'],
  mPall: ['w...w...w', '.w..w..w.', '..w.w.w..', '...www...', 'ccccccccc', '.c.....c.', '.c.....c.', '.c.....c.', '.c.....c.'],
  mKnot: ['c.......c', '.c.....c.', '..c...c..', '...www...', '..ww.ww..', '...www...', '..c...c..', '.c.....c.', 'c.......c'],
  mMourn: ['....w....', '...www...', '....w....', '.........', '..c...c..', '.c.c.c.c.', 'c...c...c', '.........', 'ccccccccc'],
  mCortege: ['....w....', '.c..w..c.', '..c.w.c..', '....w....', 'cc.www.cc', '....w....', '..c.w.c..', '.c..w..c.', '....w....'],
  whet: ['.......ww', '......wwc', '.....wwc.', '....wwc..', '...wwc...', 'c.wwc....', '.cwc.....', 'c.cc.....', '.c..c....'],
  moving: ['..w......', '..ww.....', 'c.wcw....', '..w.cw...', 'cc..w....', '...ww.c..', 'c.w..w.c.', '.w....w..', 'ww....ww.'],
  launcher: ['....w....', '...www...', '..wwcww..', '....c....', '....c....', '..w.c.w..', '.w..c..w.', '....c....', '.ccccccc.'],
  roll: ['..wwww...', '.w....w..', 'w......w.', 'w.....www', 'w......w.', 'c........', 'c.....c..', '.c...c...', '..ccc....'],
  fifth: ['....w....', '...www...', '....w....', '.w.....w.', 'www...www', '.w.....w.', '...c.c...', '..ccccc..', '...c.c...'],
  aftercut: ['......ww.', '.....ww.c', '....ww.c.', '...ww.c..', '..ww.c...', '.ww.c....', 'ww.c.....', 'w.c......', '.c.......'],
  reach: ['..www....', '....www..', '.....cww.', '......cww', 'c.c.c.cww', '......cww', '.....cww.', '....www..', '..www....'],
  rhythm: ['w...w...w', 'w...w...w', 'ww..ww..w', 'w...w...w', '.........', '....c....', '..ccwcc..', '...cwc...', '..c...c..'],
  unbroken: ['..www....', '.w...w...', '.w...w...', '..wwcwcc.', '...cw..c.', '...c.w.c.', '....cc.w.', '....w...w', '.....www.'],
  keen: ['....w....', '...w.w...', '..w...w..', '.w..c..w.', 'w..ccc..w', '.w..c..w.', '..w...w..', '...w.w...', '....w....'],
  slip: ['c...ww...', '.c..ww...', 'c..www.w.', '.cw.ww.w.', 'c...www..', '.c..w.w..', 'c..ww..w.', '.c.w...w.', 'c.ww...ww'],
  wind: ['.w....c..', '.ww...cc.', '.www..ccc', '.wwww.ccc', '.wwwwwccc', '.wwww.ccc', '.www..ccc', '.ww...cc.', '.w....c..'],
  ghost: ['..wwwww..', '.ww...ww.', '.w.c.c.w.', '.w.....w.', '.ww...ww.', '..c.c.c..', '.c.c.c.c.', '..c.c.c..', '.c.c...c.'],
  twin: ['w.......c', 'ww.....cc', '.ww...cc.', '..ww.cc..', '...wcc...', '..ccww...', '.cc..ww..', 'cw....wc.', 'c......c.'],
  blink: ['.......w.', '......ww.', 'ccc..ww..', '....ww...', 'cc.wwwwww', '....ww...', 'ccc..ww..', '......ww.', '.......w.'],
  predator: ['ww.....ww', 'w.......w', '...ccc...', '..c.w.c..', '..cwwwc..', '..c.w.c..', '...ccc...', 'w.......w', 'ww.....ww'],
  tempo: ['w...w....', 'ww..ww...', '.ww..ww..', '..ww..ww.', '...cc..cc', '..ww..ww.', '.ww..ww..', 'ww..ww...', 'w...w....'],
  after: ['.ww....c.', '.ww...c.c', 'www...c.c', '.www.c...', '.ww.c.c.c', '.www...c.', '.w.w..c.c', 'ww.w.c..c', 'w..ww.c.c'],
  rWolf: ['w.......w', 'ww.....ww', 'wcwwwwwcw', 'wwwwwwwww', 'wwcwwwcww', '.wwwwwww.', '..wwdww..', '..wdddw..', '...www...'],
  rMirror: ['w...w...w', '.w..w..w.', '..wcccw..', '..c.d.c..', 'wwcd.dcww', '..c.d.c..', '..wcccw..', '.w..w..w.', 'w...w...w'],
  rSilk: ['w...w...w', '.w..w..w.', '..wcwcw..', '..c.w.c..', 'wwwwcwwww', '..c.w.c..', '..wcwcw..', '.w..w..w.', 'w...w...w'],
  rSentence: ['..ww.....', '.wwwc....', 'wwww.c...', '.ww...c..', '.......c.', 'dddddd..c', 'dccccd...', 'dccccd...', 'dddddd...'],
  rCrossed: ['w.......w', '.w.....w.', '..w...w..', '...w.w...', '....c....', '...w.w...', '..d...d..', '.d.....d.', 'c.......c'],
  rHold: ['..w.w.w..', '..w.w.w..', '.ww.w.ww.', '.wwwwwww.', '.wcwwwcw.', '..wwwww..', '...www...', '..dcccd..', '..ddddd..'],
  rResonance: ['....w....', '...www...', '..wwcww..', '..wccww..', '.wwcwwww.', 'wwwwwwwww', '....d....', 'c.ccccc.c', '.cc...cc.'],
  sunder1: ['.......ww', '......wwc', '...c.wwc.', '..cc.wc..', '.ccc.w...', 'cccc..c..', 'ccccc.cc.', '.ccc...c.', '..c......'],
  sunder2: ['.......ww', 'cc...wwwc', 'ccc..wwc.', '.ccc.w...', '..cc...cc', '.....cccc', '.cc.c.ccc', 'cccc...cc', '.cc..c...'],
  footing1: ['.........', '...www...', '...wcw...', '...wcw...', '...wccw..', '..wccccw.', '.wcccccw.', '.wwwwwww.', 'c.c.c.c.c'],
  footing2: ['ww.......', 'wcw..www.', 'wcw..wcw.', 'wccw.wcw.', 'wcccwwccw', 'wcccwcccw', 'wwwwwcccw', '.....wwww', 'c.c.c.c.c'],
  sunder3: ['c..w...cc', 'cc..w.ccc', '.c..ww.c.', '...ww....', 'wwwwwwwww', '....ww...', '.c..ww.c.', 'ccc..w.cc', 'cc...w..c'],
  // Sovereign
  roster1: ['....w....', '...wcw...', '....w....', '.w.....w.', 'wcw...wcw', '.w..w..w.', '...wcw...', '..c.w.c..', '.c.....c.'],
  kin: ['c...w...c', 'cc.www.cc', 'ccccccccc', '.ccccccc.', '.........', '..w...w..', '.www.www.', '..w...w..', '.w.w.w.w.'],
  order: ['w........', '.w.......', '..w......', '...wcccc.', '....c...c', '...c.www.', '..c..wcw.', '.....www.', '.........'],
  fury: ['w...c...w', '.w..c..w.', '..w.c.w..', '...www...', 'ccwwcwwcc', '...www...', '..w.c.w..', '.w..c..w.', 'w...c...w'],
  rearise: ['....w....', '...www...', '..w.w.w..', '....w....', '..ccccc..', '.cc...cc.', '.c..w..c.', '.cc...cc.', '..ccccc..'],
  quick: ['.ww...cc.', 'w..w.c..c', 'w..wwc..c', '.ww.cc.c.', '...wwc...', '.c.cc.ww.', 'c..cww..w', 'c..c.w..w', '.cc...ww.'],
  ranks: ['.........', '.c..w..c.', 'ccc.w.ccc', '.c.www.c.', '...www...', '.c..w..c.', 'ccc...ccc', '.c.....c.', '.........'],
  exchange: ['ww.......', 'w.w....cc', '.w.w..c.c', '..w.wc...', '...wcw...', '...cw.w..', 'c.c..w.w.', 'cc....w.w', '.......ww'],
  second: ['.wwwwwww.', 'w.......w', 'w..ccc..w', 'w.c...c.w', 'w.....c.w', 'w...cc..w', 'w..c....w', 'w.ccccc.w', '.wwwwwww.'],
  encore: ['...www...', '..w...w..', '.w.c.c.w.', '.w.....w.', '.w.ccc.w.', '..w...w..', '...www...', '.c.....c.', 'c.......c'],
  first: ['c...c...c', 'cc.ccc.cc', 'ccccccccc', 'ccccwcccc', '.ccwwwcc.', '.cccwccc.', '.........', '.ccccccc.', '.........'],
  legion: ['c.c.c.c.c', '.........', 'w.w.w.w.w', 'wwwwwwwww', 'w.w.w.w.w', '.........', 'c.c.c.c.c', 'ccccccccc', 'c.c.c.c.c'],
  // Umbra and Vessel
  well: ['.wwwwwww.', 'w.......w', 'wcccccccw', 'wc.c.c.cw', 'wcccccccw', '.wcccccw.', '..wcccw..', '...www...', '....c....'],
  overflow: ['...c.c...', '..c.c.c..', '.wwwwwww.', 'w.cccccdw', 'wcccccccw', 'wcccccccw', '.wcccccw.', '..wwwww..', '.........'],
  long: ['w........', '.ww......', '..cww....', '...ccww..', '....cccww', '...ccww..', '..cww....', '.ww......', 'w........'],
  echo: ['..www....', '....ww...', '.....ww..', '..c...w..', '.c.c..w..', '..c...w..', '.....ww..', '....ww...', '..www....'],
  sigil: ['...www...', '.ww...ww.', 'w..c.c..w', 'w.c.w.c.w', 'w..cwc..w', 'w.c.w.c.w', 'w..c.c..w', '.ww...ww.', '...www...'],
  cold: ['....w....', '.w..w..w.', '..w.w.w..', '...www...', 'wwwwcwwww', '...www...', '..w.w.w..', '.w..w..w.', '....w....'],
  chainSp: ['ww.......', 'w.w......', '.wcc.....', '..c.cc...', '....c.cc.', '......c.w', '.......ww', '.........', '.........'],
  ublade: ['.......ww', '......wwc', '.....wwc.', '....wwc..', '.c.wwc.c.', '..wwc.c..', '.wwc.c...', 'wwc.c....', '.c.c.....'],
  burn: ['....w....', '...wcw...', '..wc.cw..', '..wc.cw..', '.wcc.ccw.', '.wc.w.cw.', '.wcwwwcw.', '..wcccw..', '...www...'],
  twinVer: ['ww.....cc', 'w.w...c.c', '.w.w.c.c.', '..w.wc.c.', '...wwc...', '..c.cw.w.', '.c.c..w.w', 'c.c....ww', 'cc.......'],
  seal5: ['wwwwwwwww', 'w.......w', 'w.ccccc.w', 'w.c.....w', 'w.cccc..w', 'w.....c.w', 'w.cccc..w', 'w.......w', 'wwwwwwwww'],
  price: ['....c....', '...ccc...', '..ccccc..', '.ccwcccc.', '.cwccccc.', '.ccccccc.', '..ccccc..', '...ccc...', '.........'],
  hardy: ['.wwwwwww.', 'wcccccccw', 'wcccwcccw', 'wccwwwccw', 'wcccwcccw', '.wcccccw.', '..wcccw..', '...wcw...', '....w....'],
  devour: ['ww.....ww', '.ww...ww.', '..wwcww..', '...ccc...', '..ccccc..', '.ccc.ccc.', '.cc...cc.', '..c...c..', '.........'],
  scar: ['.cc...cc.', 'ccccccccc', 'cccwccccc', 'ccccwcccc', '.ccccwcc.', '..ccccw..', '...ccc...', '....c....', '.........'],
  stone: ['...www...', '..wcccw..', '.wcccccw.', '.wccdccw.', '.wcccccw.', '..wcccw..', '.wwwwwww.', 'wcccccccw', 'wwwwwwwww'],
  rally: ['.cc...cc.', 'ccccccccc', 'ccccccccc', '.ccccccc.', '..ccccc..', '...ccc...', '.w..c..w.', 'ww.....ww', '.w.....w.'],
  grit: ['....w....', '...www...', '..wcccw..', '..wcccw..', '..wcccw..', '.wcccccw.', '.wcccccw.', '.wwwwwww.', 'c.c.c.c.c'],
  alch: ['...www...', '....w....', '...wcw...', '..wc.cw..', '.wcccccw.', '.wcccccw.', '.wcccccw.', '..wwwww..', '.........'],
  charge: ['...ww....', '..w..w...', '..wccw...', '.wccccw..', '.wcwwcw.c', '.wccccw.c', '..wccw.c.', '...ww..c.', '......c..'],
  iron: ['wwwwwwwww', 'w.......w', 'w.ccccc.w', 'w...c...w', 'w...c...w', 'w...c...w', 'w.ccccc.w', 'w.......w', 'wwwwwwwww'],
  gasp: ['.........', '..w...w..', '.www.www.', 'wcccwcccw', 'wcccccccw', '.wcccccw.', '..wcwcw..', '...w.w...', '....c....'],
  berserk: ['c...w...c', '.c.www.c.', '..wwcww..', '.wwcccww.', 'wwccwccww', '.wwcccww.', '..wwcww..', '.c.www.c.', 'c...w...c'],
  lone: ['..c.c.c..', '..ccccc..', '...www...', '..wwwww..', '...www...', '..ccccc..', '.ccccccc.', '.ccccccc.', '.ccccccc.'],
  // sockets, and what is still sealed
  rend: ['..www....', '....ww...', '.....ww..', '......wc.', '......wc.', '......wc.', '.....ww..', '....ww...', '..www....'],
  cyclone: ['..wwwww..', '.w.....w.', 'w..ccc..w', 'w.c...c.w', 'w.c.w...w', 'w.c..www.', '.w.c.....', '..w.ccc..', '...www...'],
  shade: ['..c..www.', '.ccc.www.', '.ccc.www.', 'ccccc.w..', 'cc.ccwww.', 'ccccc.ww.', '.ccc..ww.', '.c.c..w.w', '.......w.'],
  vital: ['......www', '.......ww', '......w.w', '.....w...', '.c..w..c.', '...w.....', '.cw...c..', '.cc......', 'cc.c.....'],
  veil: ['..wwwww..', '.wc...cw.', '.wc....w.', '.w..c..w.', '.w.....w.', '..wwwww..', '....w....', '....w....', '...www...'],
  howl: ['w......c.', 'ww....c..', 'www..c..c', 'wwww...c.', 'wwwww.c..', 'wwww...c.', 'www..c..c', 'ww....c..', 'w......c.'],
  grave: ['...www...', '..w...w..', '.w..c..w.', '.w.ccc.w.', '.w..c..w.', '.w..c..w.', '.w.....w.', 'wwwwwwwww', 'c.c.c.c.c'],
  lunge: ['.........', 'c....w...', '.....ww..', 'cc.wwwww.', '...wwwwww', 'cc.wwwww.', '.....ww..', 'c....w...', '.........'],
  toll: ['....w....', '...www...', '..wcccw..', '..wcccw..', '.wcccccw.', '.wcccccw.', 'wwwwwwwww', '....w....', 'c..www..c'],
  trap: ['c...c...c', '.c..c..c.', '..wwwww..', '.cw.c.wc.', 'ccccwcccc', '.cw.c.wc.', '..wwwww..', '.c..c..c.', 'c...c...c'],
  outcry: ['..ww.....', '.wwww....', 'wwdww....', 'wwww.cccc', 'www.wwwww', 'wwww.cccc', '.www.....', '..ww.....', '.........'],
  headsman: ['....ww...', '.ccccw...', 'cccccw...', 'cccccw...', '.ccccw...', '....ww...', '....w....', '....w....', '....w....'],
  gallows: ['...www...', '....w....', '....w....', '....c....', '....c....', '.c..c....', '.cc.c....', '..ccc....', '.........'],
  moonline: ['...www...', '..ww.....', '.ww......', '.ww......', 'cwwcccccc', '.ww......', '.ww......', '..ww.....', '...www...'],
  foursword: ['.w.w.w.w.', '.w.w.w.w.', '.w.w.w.w.', '.w.w.w.w.', '.w.w.w.w.', 'ccccccccc', '.c.c.c.c.', '.c.c.c.c.', '.........'],
  odraw: ['.........', '......ww.', '.....ww..', '....ww...', '...ww....', '..cww....', '.ccc.....', 'ccc......', 'cc.......'],
  deadaim: ['.........', 'wwwwwww..', 'wwwwwww.c', '.wwc.....', '.ww...c..', '.ww......', 'www....c.', '.........', '.........'],
  bloodwing: ['c........', 'cc.......', 'ccc......', 'cwcc.....', 'cwwcc....', 'cwwwcc...', '.cwwwccc.', '..cwwwwcc', '...ccccc.'],
  sheathe: ['....w....', '...www...', '....w....', '..wwwww..', '...ccc...', '...ccc...', '...ccc...', '...ccc...', '....c....'],
  sky: ['....w....', '..wwwww..', '....w....', '....w....', '....w....', 'c...w...c', '.c..w..c.', '..c.w.c..', 'ccccccccc'],
  cuts: ['w.w.w....', '.w.w.w...', 'w.w.w.w..', '.w.w.w.w.', '..w.w.w.c', '...w.w.cc', '....w.ccc', '......ccc', '.......cc'],
  grasp: ['.c..c..c.', '.c..c..c.', '.cc.c.cc.', '.ccccccc.', '..ccccc..', '.........', '...www...', '..wwwww..', '...www...'],
  quick: ['.....ww..', '....ww...', '...ww....', '..wwwww..', '....ww...', '...ww....', '..ww.....', 'c.c.c.c..', '.........'],
  millstone: ['..cwcwc..', '.c.....c.', 'w.......w', 'c...w...c', 'w..www..w', 'c...w...c', 'w.......w', '.c.....c.', '..cwcwc..'],
  charged: ['....w....', '...www...', '...wcw...', '..wcccw..', '..wcccw..', '...wcw...', '....w....', '...ccc...', '..ccccc..'],
  cross: ['w.......w', '.w.....w.', '..w...w..', '...w.w...', '....c....', '...w.w...', '..w...w..', '.w.....w.', 'w.......w'],
  whetstone: ['.......w.', '......w..', '.....w...', '....w....', '...w.....', '.........', 'ccccccccc', 'cwcwcwcwc', 'ccccccccc'],
  answer: ['w...c....', '.w..c....', '..w.c....', '...wc....', 'ccccwcccc', '....cw...', '....c.w..', '....c..w.', '....c...w'],
  read: ['.........', '..ccccc..', '.c.....c.', 'c..www..c', 'c..wcw..c', 'c..www..c', '.c.....c.', '..ccccc..', '.........'],
  backstep: ['....w....', '...ww....', '..wwwwwww', '...ww....', '....w..c.', '......cc.', '.....ccc.', '....cccc.', '...ccccc.'],
  tSunder: ['.......ww', '......wwc', '...c.wwc.', '..cc.wc..', '.ccc.w...', 'cccc..c..', 'ccccc.cc.', '.ccc...c.', '..c......'],
  tFoot1: ['.........', '...www...', '...wcw...', '...wcw...', '...wccw..', '..wccccw.', '.wcccccw.', '.wwwwwww.', 'c.c.c.c.c'],
  tFoot2: ['...www...', '...wcw...', '...wccw..', '..wccccw.', '.wwwwwww.', '.........', 'ccccccccc', '.........', 'c.c.c.c.c'],
  tPockets: ['...www...', '....w....', '...wcw...', '..wcccw..', '..wcccw..', '..wcccw..', '...www...', '.........', '.........'],
  tSalt: ['....w....', '...www...', '..wwcww..', '.wwcccww.', '..wwcww..', '...www...', '....w....', '.........', 'c.c.c.c.c'],
  tTrophy: ['.c.....c.', '.cc...cc.', '..ccccc..', '..cwcwc..', '..ccccc..', '...ccc...', '....w....', '...www...', '..wwwww..'],
  tHands: ['..w.w.w..', '..w.w.w..', '.ww.w.ww.', '.wwwwwww.', '.wwwwwww.', '..wwwww..', '...ccc...', '..ccccc..', '...ccc...'],
  tTempered: ['.wwwwwww.', '.wwwwwww.', '....w....', '....w....', '....w....', 'ccccccccc', '.ccccccc.', '...ccc...', '.ccccccc.'],
  lock: ['...ccc...', '..c...c..', '..c...c..', '.ccccccc.', '.cccdccc.', '.ccdddcc.', '.cccdccc.', '.ccccccc.', '.........'],
};
const SEALED_GLYPH = {
  sovereign: ['.........', 'c...c...c', 'cc.ccc.cc', 'ccccccccc', 'ccccccccc', '.ccccccc.', '.........', '.ccccccc.', '.........'],
  umbra: ['...ccc...', '..cc.....', '.cc....c.', '.cc......', '.cc...c..', '.cc......', '..cc...c.', '...cccc..', '.........'],
  vessel: ['.........', '.cc...cc.', 'cccc.cccc', 'ccccccccc', 'ccccccccc', '.ccccccc.', '..ccccc..', '...ccc...', '....c....'],
};

// Where a tree starts on the screen and how big it can be, its talents' rows (from the bottom up, so
// the further up, the more points it takes), and the tabs in order.
const THRONE = {
  x: 38, y: 178, w: 792, h: 486, rows: [424, 328, 234, 140, 50],
  // (the Path tree, for the job he walks, comes after the two first branches; with no job there is no tab for it)
  get tabs() { return this.tabsFor(G.save); },
  // only the trees he has reached (data/shown.js, plan 21): two at first, the rest as he goes
  tabsFor(s) { const j = s && jobOf(s); return ['blade', 'phantom', ...(j ? [j] : []), 'skills', 'tempering', 'shadows', 'sovereign', 'umbra', 'vessel'].filter(id => !s || id === j || Shown.tree(s, id)); },
  pick: 'whet', last: {}, over: null, armed: 0, flash: null,
};
// at: each talent's place, from the tree's corner. links: the ways between them (only for show: what a
// talent needs is its row). shape(x, y): whether a pixel of the picture behind it is filled, x from the
// middle (-195 to 195) and y from the top (0 to 242).
const inPoly = (x, y, P) => { let on = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on; return on; };
const inRound = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;
const TREES = {
  // a longsword, point up
  blade: {
    at: {
      whet: [246, 424], moving: [396, 436], charged: [546, 424],
      launcher: [276, 328], roll: [396, 340], cross: [516, 328],
      aftercut: [166, 240], fifth: [322, 228], reach: [470, 228], whetstone: [626, 240],
      rhythm: [396, 140], unbroken: [396, 46],
    },
    links: ['whet launcher', 'moving roll', 'charged cross', 'launcher aftercut', 'launcher fifth', 'roll fifth', 'roll reach', 'cross reach', 'cross whetstone', 'fifth rhythm', 'reach rhythm', 'rhythm unbroken'],
    shape: (x, y) => { const d = Math.abs(x); return y > 6 && y < 176 && d < Math.min(26, (y - 6) * 0.8) && (d > 2 || y < 30) || y >= 176 && y < 188 && d < 116 - Math.abs(y - 182) * 3 || y >= 188 && y < 226 && d < 9 && y % 8 < 6 || inRound(x, y, 0, 232, 10); },
  },
  // three crescents, each further on than the last: it bends away and back
  phantom: {
    at: {
      keen: [150, 424], slip: [300, 436], answer: [450, 430],
      wind: [222, 334], ghost: [380, 340], read: [540, 328],
      twin: [256, 240], blink: [400, 246], predator: [548, 234], backstep: [694, 222],
      tempo: [610, 134], after: [450, 48],
    },
    links: ['keen wind', 'slip wind', 'slip ghost', 'answer read', 'wind twin', 'ghost twin', 'ghost blink', 'read predator', 'read backstep', 'blink predator', 'predator tempo', 'backstep tempo', 'tempo after'],
    shape: (x, y) => [-70, -8, 54].some(c => inRound(x, y, c + 24, 121, 112) && !inRound(x, y, c - 8, 112, 114)),
  },
  // a hammer over an anvil: the tree of mixed bonuses any build can take
  tempering: {
    at: {
      tSunder: [246, 424], tFoot1: [396, 436], tPockets: [546, 424],
      tFoot2: [296, 328], tSalt: [496, 328],
      tTrophy: [296, 234], tHands: [496, 234],
      tTempered: [396, 140],
    },
    links: ['tSunder tFoot2', 'tFoot1 tFoot2', 'tFoot1 tSalt', 'tPockets tSalt', 'tFoot2 tTrophy', 'tSalt tHands', 'tTrophy tTempered', 'tHands tTempered'],
    shape: (x, y) => inPoly(x, y, [[-150, 150], [150, 150], [120, 176], [60, 184], [70, 230], [-70, 230], [-60, 184], [-120, 176]]) || y > 20 && y < 70 && Math.abs(x) < 70 || Math.abs(x) < 9 && y >= 70 && y < 140,
  },
  // the skill book: one socket per skill with versions, no rows. The left page has the level skills and Gravecall (room
  // for the four still to come), the right page the boss skills
  skills: {
    at: {
      sRend: [78, 88], sShade: [198, 88], sVital: [318, 88], sCyclone: [78, 168], sVeil: [198, 168], sHowl: [318, 168], sSky: [78, 248], sCuts: [318, 248], sGrasp: [78, 328], sQuick: [318, 328], sGrave: [198, 408],
      sLunge: [470, 88], sToll: [594, 88], sTrap: [718, 88], sOutcry: [470, 168], sHeadsman: [594, 168], sGallows: [718, 168],
      sMoonline: [470, 248], sFoursword: [594, 248], sDraw: [718, 248], sAim: [470, 328], sWing: [594, 328], sSheathe: [718, 328], sMill: [594, 408],
    },
    links: ['sRend sShade', 'sShade sVital', 'sCyclone sVeil', 'sVeil sHowl', 'sSky sCuts', 'sGrasp sQuick', 'sLunge sToll', 'sToll sTrap', 'sOutcry sHeadsman', 'sHeadsman sGallows', 'sMoonline sFoursword', 'sFoursword sDraw', 'sAim sWing', 'sWing sSheathe'],
    shape: (x, y) => inPoly(x, y, [[-194, 40], [-14, 60], [-14, 222], [-194, 202]]) || inPoly(x, y, [[194, 40], [14, 60], [14, 222], [194, 202]]),
  },
  // a ring of sockets round the crown
  shadows: {
    plain: true, seal: true, name: 'Shadow Sockets', col: '#b49cff', say: 'Each one opens when you raise that boss as a shadow.',
    get at() { return Object.fromEntries(RING.map((n, i) => { const a = (i / RING.length - 0.25) * TAU; return [n.id, [Math.round(396 + Math.cos(a) * 286), Math.round(244 + Math.sin(a) * 186)]]; })); },
    links: [],
  },
  // a crown
  sovereign: {
    at: {
      roster1: [246, 424], kin: [396, 436], order: [546, 424],
      fury: [226, 334], rearise: [396, 340], quick: [566, 334],
      ranks: [150, 240], exchange: [300, 246], second: [492, 246], encore: [642, 240],
      first: [396, 142], legion: [396, 48],
    },
    links: ['roster1 fury', 'kin rearise', 'order quick', 'fury ranks', 'fury exchange', 'rearise exchange', 'rearise second', 'quick second', 'quick encore', 'exchange first', 'second first', 'first legion'],
    shape: (x, y) => inPoly(x, y, [[-160, 62], [-92, 132], [-54, 92], [0, 14], [54, 92], [92, 132], [160, 62], [128, 190], [-128, 190]]) || y > 198 && y < 214 && Math.abs(x) < 128,
  },
  // a crescent moon
  umbra: {
    at: {
      well: [250, 436], overflow: [400, 430], long: [550, 424],
      echo: [200, 340], sigil: [350, 336], cold: [500, 330],
      chainSp: [130, 242], ublade: [276, 238], burn: [422, 234], twinVer: [568, 230],
      seal5: [270, 142], price: [430, 50],
    },
    links: ['well echo', 'well sigil', 'overflow sigil', 'long cold', 'echo chainSp', 'echo ublade', 'sigil ublade', 'sigil burn', 'cold burn', 'cold twinVer', 'chainSp seal5', 'ublade seal5', 'seal5 price'],
    shape: (x, y) => inRound(x, y, -18, 121, 114) && !inRound(x, y, 34, 98, 96) || [[92, 60], [126, 108], [84, 150], [150, 44]].some(([a, c]) => Math.abs(x - a) + Math.abs(y - c) < 4),
  },
  // a tongue of black fire
  gloam: {
    at: {
      gEmber: [296, 424], gArm: [496, 424],
      gBlack: [276, 328], gAnswer: [516, 328],
      gTwin: [306, 234], gSixth: [486, 234],
      gTide: [306, 140], gSun: [486, 140],
    },
    links: ['gEmber gBlack', 'gArm gAnswer', 'gBlack gTwin', 'gAnswer gSixth', 'gTwin gTide', 'gSixth gSun', 'gTide gSun'],
    shape: (x, y) => { const c = 168, r = 64; if (inRound(x, y, 0, c, r)) return true; if (y >= c || y < 4) return false; const k = (c - y) / (c - 4), w = r * (1 - k) ** 0.7, bend = Math.sin(k * 3.2) * 34 * k; return Math.abs(x - bend) < w; },
  },
  // a scythe: the blade's curve over a long haft
  mourn: {
    at: {
      mPuppet: [296, 424], mKept: [496, 424],
      mTug: [256, 328], mLast: [456, 328],
      mPall: [226, 234], mKnot: [436, 234],
      mMourn: [256, 140], mCortege: [456, 140],
    },
    links: ['mPuppet mTug', 'mKept mLast', 'mTug mPall', 'mLast mKnot', 'mPall mMourn', 'mKnot mCortege', 'mMourn mCortege'],
    shape: (x, y) => Math.abs(x - 40 + y * 0.18) < 6 && y > 20 && y < 236 || inRound(x, y, -40, 150, 136) && !inRound(x, y, -62, 172, 138) && y < 110 && x > -180 && x < 44,
  },
  // a heart
  vessel: {
    at: {
      hardy: [256, 416], devour: [396, 440], scar: [536, 416],
      stone: [196, 328], rally: [396, 344], grit: [596, 328],
      alch: [130, 234], charge: [294, 244], iron: [478, 244], gasp: [642, 234],
      berserk: [300, 140], lone: [492, 56],
    },
    links: ['hardy stone', 'devour rally', 'scar grit', 'stone alch', 'rally charge', 'rally iron', 'grit gasp', 'alch berserk', 'charge berserk', 'iron berserk', 'berserk lone'],
    shape: (x, y) => { const a = x / 100, c = (124 - y) / 94; return (a * a + c * c - 1) ** 3 - a * a * c ** 3 < 0; },
  },
};
const treeOf = id => { const n = TALENTS[id]; return n.kind === 'shadow' ? 'shadows' : n.line || n.branch; };
const treeInfo = id => BRANCHES[id] || LINES[id] || TREES[id];
// Only the sockets of bosses he has beaten are shown, spread evenly round the ring, so it never tells how many
// bosses there are or who (the user, 2026-12-05).
const ringShown = () => RING.filter(n => n.boss && bossBeaten(G.save, n.boss));
const ringAt = () => Object.fromEntries(ringShown().map((n, i, L) => { const a = (i / L.length - 0.25) * TAU; return [n.id, [Math.round((THRONE.x + 396 + Math.cos(a) * 286) / 2) * 2, Math.round((THRONE.y + 244 + Math.sin(a) * 186) / 2) * 2]]; }));
const treeNodes = id => (id === 'shadows' ? ringShown() : treeInfo(id).nodes);
const treeSealed = id => !!BRANCHES[id] && !BRANCHES[id].open;
// Where every talent is on the screen when its tree is the one shown, worked out once.
function thronePlaces() {
  if (THRONE.at) return THRONE.at;
  THRONE.at = {};
  for (const id in TREES) { const at = TREES[id].at; for (const n in at) THRONE.at[n] = [Math.round((THRONE.x + at[n][0]) / 2) * 2, Math.round((THRONE.y + at[n][1]) / 2) * 2]; }
  return THRONE.at;
}
// The picture behind a tree: faint, so that nothing on it is hard to read.
const treeArt = id => uiArt(`tree${id}`, 396, 243, R => {
  const on = (x, y) => TREES[id].shape(x - 198, y), col = treeInfo(id).col || '#34549c', sealed = treeSealed(id);
  const rim = sealed ? '#2c3966' : toneOf(col, 0.34, 24), fill = sealed ? '#101a40' : toneOf(col, 0.1, 22);
  for (let y = 0; y < 243; y++) for (let x = 0; x < 396; x++) {
    if (!on(x, y)) continue;
    if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) R(x, y, 1, 1, rim);
    else if (bayer(x, y) * 0.5 + y / 243 < 0.62) R(x, y, 1, 1, fill);
  }
});
const NODE_R = { node: 8, socket: 9, notable: 10, key: 11, shadow: 9 };

// A talent's plate. look: have, can, no, sealed. Each kind has its own outline: a square stud, a
// diamond for skill sockets, an eight-sided notable, a crowned keystone and a round shadow socket.
function nodePlate(kind, look, col, pick) {
  const R0 = NODE_R[kind], N = R0 * 2 + 7, M = (N - 1) / 2;
  return uiArt(`tal${kind}${look}${col}${pick}`, N, N, (R, g) => {
    const inside = (x, y, r) => {
      const dx = Math.abs(x - M), dy = Math.abs(y - M);
      if (kind === 'socket') return dx + dy <= r * 1.35;
      if (kind === 'shadow') return dx * dx + dy * dy <= (r - 0.2) * (r - 0.2);
      if (kind === 'node') return dx <= r - 1 && dy <= r - 1 && dx + dy <= r * 2 - 4;
      if (kind === 'key') return (dx <= r - 2 && dy <= r - 2) || (dx + dy <= r + 1);
      return dx <= r - 1 && dy <= r - 1 && dx + dy <= r * 1.5;
    };
    const tone = (f, up = 0) => toneOf(col, f, up);
    const [rim, hi, top, low] = { have: [tone(1), tone(0.6, 110), tone(0.42), tone(0.2)], can: ['#7cc0ff', '#e4f4ff', '#1c3880', '#0f2050'], no: ['#34508c', '#4668a8', '#101c48', '#0a1230'], sealed: ['#3a4468', '#465280', '#0e1430', '#090e22'] }[look];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (pick && inside(x, y, R0 + 3) && !inside(x, y, R0 + 2)) { R(x, y, 1, 1, '#ffffff'); continue; }
      if (!inside(x, y, R0 + 1)) continue;
      const edge = !inside(x, y, R0), line = !edge && (!inside(x - 1, y, R0) || !inside(x + 1, y, R0) || !inside(x, y - 1, R0) || !inside(x, y + 1, R0));
      R(x, y, 1, 1, edge ? '#03040f' : line ? (y < M - 1 ? hi : rim) : (y - M) / R0 + bayer(x, y) * 0.5 < 0.2 ? top : low);
    }
  });
}
function glyphArt(id, look, col) {
  const rows = GLYPHS[id] || SEALED_GLYPH[id] || GLYPHS.lock;
  return uiArt(`glyph${id}${look}${col}`, 9, 9, R => {
    const C = { have: ['#ffffff', toneOf(col, 0.75, 70), '#05060f'], can: ['#ffffff', '#8cc8ff', '#0a1638'], no: ['#8296c4', '#4c649c', '#0a1230'], sealed: ['#6c7aa4', '#505c86', '#0a0d1c'] }[look];
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') R(x, y, 1, 1, C['wcd'.indexOf(ch)]); }));
  });
}
const nodeCol = n => (n.kind === 'shadow' ? '#8a6cff' : talentHome(n).col);
const nodeLook = (s, n) => (s.talents[n.id] ? 'have' : talentSealed(n) ? 'sealed' : talentBlock(s, n.id) ? 'no' : 'can');
const nodeGlyph = n => (GLYPHS[n.id] ? n.id : talentSealed(n) ? (n.kind === 'node' || n.kind === 'notable' || n.kind === 'key' ? n.branch : 'lock') : veiled(n) ? 'lock' : n.skill);
// the name shown for it: a socket for a skill he doesn't know yet has none
// (a socket for a skill that isn't in the game yet, too)
const veiled = n => socketHidden(G.save, n) || (n.kind === 'socket' && talentSealed(n) && !!n.skill && !/^(link|free)$/.test(n.skill));
const nodeName = n => (veiled(n) ? '???' : n.name);

// The seal under the shadow sockets: rings, and a crown in the middle.
const sealArt = () => uiArt('seal', 400, 280, (R, g, W, H) => {
  const cx = W / 2, cy = H / 2, kx = 1.42;
  const ring = (r, col, on = 1, off = 0) => { const n = Math.round(TAU * r * kx); for (let i = 0; i < n; i++) if (i % (on + off) < on) R(Math.round(cx + Math.cos(i / n * TAU) * r * kx), Math.round(cy + Math.sin(i / n * TAU) * r), 1, 1, col); };
  ring(28, '#4a6cb8'); ring(30, '#1c2f68'); ring(98, '#203672', 3, 2); ring(119, '#1c2f68'); ring(121, '#34549c', 8, 3);
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = i % 5 ? 112 : 107; for (let r = b; r < 116; r++) R(Math.round(cx + Math.cos(a) * r * kx), Math.round(cy + Math.sin(a) * r), 1, 1, i % 5 ? '#1c2f68' : '#34549c'); }
  const K = ['.w.......w.......w.', '.ww.....www.....ww.', '.wcw....wcw....wcw.', '.wccw..wcccw..wccw.', '.wcccwwccdccwwcccw.', '.wccccccdddccccccw.', '.wcccccccdcccccccw.', '..wccccccccccccccw.', '..wwwwwwwwwwwwwwww.', '...yyyyyyyyyyyyy...', '...YYYYYYYYYYYYY...'];
  K.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') R(Math.round(cx) - 9 + x, Math.round(cy) - 5 + y, 1, 1, { w: '#b49cff', c: '#1c1248', d: '#f0e6ff', y: '#ffe08a', Y: '#a8743c' }[ch]); }));
});

function drawThronePanel() {
  const s = G.save, x = 24, y = 70, w = 1232, h = 606, T = THRONE, m = Input.mouse, at = { ...thronePlaces(), ...ringAt() };
  panel(x, y, w, h, 'THE THRONE');
  if (!throneOpen(s)) {
    stamp(sealArt(), x + w / 2 - 400, 428 - 280);
    slab(x + w / 2 - 250, y + 450, 500, 94);
    txt('THE THRONE SLEEPS', x + w / 2, y + 484, 18, '#c8b4ff', 'center', 800, 4);
    txt('Defeat Ashfang to wake it.', x + w / 2, y + 508, 12, '#c4d8f8', 'center');
    txt(`Until then, each level you gain saves up its points: ${TP_EARLY.each} a level up to level ${TP_EARLY.upTo}, then 1.`, x + w / 2, y + 528, 12, '#c4d8f8', 'center');
    return;
  }

  // a tab for each tree, with the points spent in it
  // (each tab as wide as its name needs, sharing out what is left, so long names fit)
  if (!T.tabs.includes(treeOf(T.pick))) T.pick = treeNodes(T.tabs[0])[0].id;   // (a tree not open yet: plan 21)
  const now = treeOf(T.pick), gap = 4, tabName = id => (id === 'shadows' ? 'Sockets' : BRANCHES[id] && BRANCHES[id].job ? 'Path' : treeInfo(id).name).toUpperCase();
  const need = T.tabs.map(id => txtWidth(tabName(id), 10) + 14), spare = (T.w - gap * (T.tabs.length - 1) - need.reduce((a, b) => a + b, 0)) / T.tabs.length;
  const tws = need.map(q => Math.floor((q + spare) / 2) * 2);
  let tx = T.x;
  T.tabs.forEach((id, i) => {
    const tw = tws[i], bx = tx, name = tabName(id), n = treeNodes(id).filter(q => s.talents[q.id]).length, sealed = treeSealed(id);
    tx += tw + gap;
    if (btn(bx, y + 66, tw, 30, name, { size: txtWidth(name, 10) > tw - 12 ? (txtWidth(name, 9) > tw - 10 ? 8 : 9) : 10, gap: 0, active: id === now }) && id !== now) { T.last[now] = T.pick; T.pick = T.last[id] || treeNodes(id)[0].id; T.over = null; T.armed = 0; }
    if (!sealed) box(bx + 8, y + 98, tw - 16, 2, id === now ? treeInfo(id).col : toneOf(treeInfo(id).col, 0.45));
    if (n) {
      const bw = Math.ceil(txtWidth(String(n), 10) / 2) * 2 + 8, cx = bx + tw - bw;
      box(cx, y + 58, bw, 16, treeInfo(id).col); box(cx + 2, y + 60, bw - 4, 12, '#0a1230');
      txt(String(n), cx + bw / 2, y + 70, 10, '#ffffff', 'center', 700);
    }
  });
  const id = treeOf(T.pick), tree = TREES[id], info = treeInfo(id), nodes = treeNodes(id), sealed = treeSealed(id), got = nodes.filter(n => s.talents[n.id]).length;
  if (tree.seal) stamp(sealArt(), T.x + 396 - 400, T.y + 244 - 280); else stamp(treeArt(id), T.x, T.y);

  // its name, what it is for, and how many points each row needs
  txt(info.name.toUpperCase(), T.x + 4, T.y + 14, 16, sealed ? '#8290bc' : info.col, 'left', 800, 3, 'line');
  txtWrap(sealed ? 'Sealed for now' : tree.say || info.line, T.x + 4, T.y + 34, tree.seal ? 150 : 190, 11, sealed ? '#8290bc' : '#c4d8f8', 'left', 0, 15);
  if (!tree.plain) T.rows.forEach((ry, i) => {
    if (!nodes.some(n => n.ring === i)) return;   // (a Path tree has no 8-point row)
    const need = RING_NEED[i], met = got >= need && !sealed;
    if (i < 4) txt(i ? `${need} POINTS` : 'START', T.x + 4, T.y + ry + 4, 10, met ? info.col : '#8290bc', 'left', 700, 0, 'line');
    else txt(`${need} POINTS`, T.x + T.w - 8, T.y + ry + 4, 10, met ? info.col : '#8290bc', 'right', 700, 0, 'line');
  });

  // the ways between them, lit as far as he has gone
  for (const l of tree.links) {
    const [p, q] = l.split(' '), a = at[p], b = at[q], on = s.talents[p] && s.talents[q], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(d / 6);
    for (let i = 4; i < n - 3; i++) box(Math.round((a[0] + (b[0] - a[0]) * i / n) / 2) * 2 - 1, Math.round((a[1] + (b[1] - a[1]) * i / n) / 2) * 2 - 1, 2, 2, on ? info.col : sealed ? '#34426e' : i % 2 ? '#2a4080' : '#3c5cac');
  }

  // every talent in it
  T.over = null;
  for (const n of nodes) {
    const [nx, ny] = at[n.id], r = NODE_R[n.kind] + 1;
    if (Math.max(Math.abs(m.x - nx), Math.abs(m.y - ny)) < r * 2) T.over = n.id;
  }
  if (T.over && m.lp) { m.lp = false; T.pick = T.over; T.armed = 0; Sfx.play('ui'); }
  for (const n of nodes) {
    const [nx, ny] = at[n.id], look = nodeLook(s, n), col = nodeCol(n), half = NODE_R[n.kind] * 2 + 6, on = T.pick === n.id || T.over === n.id;
    stamp(nodePlate(n.kind, look, col, on ? 1 : 0), nx - half, ny - half);
    stamp(glyphArt(nodeGlyph(n), look, col), nx - 8, ny - 8);
    // its name on a dark plate, so the tree's lines and emblem never run through the letters
    const nm = nodeName(n);
    if (nm) { const lw = txtWidth(nm.toUpperCase(), 10, 0); box(Math.round((nx - lw / 2 - 6) / 2) * 2, ny + half + 1, Math.round((lw + 12) / 2) * 2, 16, 'rgba(5,9,28,0.86)'); }
    if (nm) txt(nm.toUpperCase(), nx, ny + half + 12, 10, on ? '#ffffff' : { have: toneOf(col, 0.8, 50), can: '#d7e8ff', no: '#8296c4', sealed: '#8290bc' }[look], 'center', 700, 0, 'line');
    if (T.flash && T.flash.id === n.id) {
      const k = (G.time - T.flash.t) / 0.45;
      if (k >= 1) T.flash = null;
      else for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = half + easeOut(k) * 26; box(nx + Math.cos(a) * r - 1, ny + Math.sin(a) * r - 1, k < 0.6 ? 4 : 2, k < 0.6 ? 4 : 2, i % 2 ? '#ffffff' : col); }
    }
  }
  // (a Path tab: the pick of heavy attacks, in the space beside the tree: jobs/heavies.js)
  if (BRANCHES[id] && BRANCHES[id].job && typeof drawHeavyPick === 'function') drawHeavyPick(T.x + 612, T.y + 128, 176);
  drawTalentCard(T.over || T.pick, 846, y + 74, 390, h - 92);
}

function drawTalentCard(id, x, y, w, h) {
  const s = G.save, n = TALENTS[id], p = G.player, T = THRONE, sealed = talentSealed(n), have = !!s.talents[id], look = nodeLook(s, n), left = talentsLeft(s), why = talentBlock(s, id);
  rowPlate(x, y, w, h, n.kind === 'shadow' ? 'violet' : 'blue');
  txt(`${left} ${left === 1 ? 'POINT' : 'POINTS'} LEFT`, x + 18, y + 30, 16, left > 0 ? '#ffe08a' : '#8fa4d0', 'left', 800, 2);
  const armed = T.armed > G.time;
  if (btn(x + w - 150, y + 8, 134, 28, armed ? 'SURE? CLICK AGAIN' : 'TAKE ALL BACK', { size: 10, gap: 0, disabled: !talentsSpent(s) })) {
    if (armed) { s.talents = {}; T.armed = 0; talentChanged(); Sfx.play('unlearn'); } else T.armed = G.time + 3;
  }
  tipFor(x + 10, y + 8, w - 170, 30, () => [['Points', 'title'], [`${talentsSpent(s)} of ${talentPoints(s)} spent`, 'num'], [`${levelPoints(s.level)} from your level (${TP_EARLY.each} a level up to level ${TP_EARLY.upTo}, then 1)`, 'num'], [`${talentPoints(s) - levelPoints(s.level)} from bosses whose five challenges are all done`, 'num'], ['Every talent costs one. Taking them back is free.']]);
  box(x + 14, y + 42, w - 28, 2, '#2f66cc');

  const half = NODE_R[n.kind] * 2 + 6, ny = y + 78;
  stamp(nodePlate(n.kind, look, nodeCol(n), 0), x + 42 - half, ny - half);
  stamp(glyphArt(nodeGlyph(n), look, nodeCol(n)), x + 34, ny - 8);
  const hidden = veiled(n), name = (hidden ? 'Unknown Socket' : n.name || 'Sealed Socket').toUpperCase(), kind = { node: 'TALENT', socket: 'SKILL SOCKET', notable: 'NOTABLE', key: 'KEYSTONE', shadow: 'SHADOW SOCKET' }[n.kind];
  txt(name, x + 78, ny - 2, txtWidth(name, 17, 1) > w - 94 ? 13 : 17, sealed ? '#8a94b4' : '#ffffff', 'left', 800, 1);
  txt(n.kind === 'shadow' ? kind : `${talentHome(n).name.toUpperCase()}   ${kind}`, x + 78, ny + 16, 11, sealed ? '#8290bc' : nodeCol(n), 'left', 700, 1);

  let yy = y + 126;
  yy += txtWrap(hidden ? 'It holds a skill you have not learned yet.' : n.kind === 'socket' && have ? 'Use one version at a time.' : n.say ? n.say(p) : 'It answers to a shadow you haven\'t met.', x + 18, yy, w - 36, 13, sealed ? '#8a94b4' : '#d7e8ff', 'left', 0, 19) * 19 + 10;
  const list = n.kind === 'socket' && !hidden && MUTS[n.skill];
  if (list) {
    if (!ownsSkill(s, n.skill)) yy += txtWrap(`You learn ${n.name} at level ${SKILLS[n.skill].lvl}.`, x + 18, yy, w - 36, 12, '#ffd75a') * 18 + 4;
    for (const M of list) {
      const on = have && (mutOf(n.skill) === M.id || twinOf(n.skill));
      txt(M.name.toUpperCase(), x + 18, yy, 12, on ? '#ffe08a' : '#8ff0ff', 'left', 800, 1);
      if (on) txt('IN USE', x + w - 18, yy, 11, '#ffe08a', 'right', 800, 1);
      yy += 18;
      yy += txtWrap(M.line, x + 18, yy, w - 36, 12, '#d7e8ff', 'left', 0, 17) * 17 + 2;
      for (const [k, v] of M.say(p)) { txt(k, x + 18, yy, 11, '#8fb4e8', 'left', 700, 0); yy += txtWrap(v, x + 142, yy, w - 156, 12, '#ffffff', 'left', 0, 16) * 16; }
      yy += 10;
    }
    if (have) drawVersions(n.skill, x + 18, y + h - 94, w - 36);
  }
  if (id === 'lone' && have) drawLonePick(x + 18, y + h - 94, w - 36);

  // what can be done with it (only for the one picked: the pointer is on another talent otherwise)
  const by = y + h - 52;
  if (have) {
    const can = canDropTalent(s, id);
    if (!can) txtWrap('HOLDS UP TALENTS FURTHER OUT', x + 18, by + 12, w - 180, 11, '#8fa4d0', 'left', 0, 16);
    if (btn(x + w - 142, by, 124, 36, 'TAKE BACK', { size: 12, gap: 1, disabled: !can }) && dropTalent(s, id)) { talentChanged(); Sfx.play('unlearn'); }
  } else if (why) txtWrap(why, x + 18, by + 23, w - 36, 13, sealed ? '#8a94b4' : '#ffd75a');
  else if (btn(x + 18, by, w - 36, 36, 'LEARN', { size: 15 }) && learnTalent(s, id)) { talentChanged(); T.flash = { id, t: G.time }; Sfx.play('learn'); }
}
function talentChanged() { G.player.recalc(); G.player.resetTalents(); writeSave(); }

// Lone Monarch: which boss shadow's Aspect he carries when none are deployed (shadows/aspects.js)
function drawLonePick(x, y, w) {
  const s = G.save, all = loneChoices(s);
  if (!all.length) { txtWrap('Arise a boss shadow to pick its Aspect here.', x, y + 20, w, 12, '#ffd75a'); return; }
  let i = all.findIndex(q => q.type === s.loneAsp);
  const go = d => { i = i < 0 ? (d > 0 ? 0 : all.length - 1) : (i + d + all.length) % all.length; s.loneAsp = all[i].type; talentChanged(); Sfx.play('ui'); };
  if (btn(x, y, 32, 32, '<', { size: 12, gap: 0 })) go(-1);
  if (btn(x + w - 32, y, 32, 32, '>', { size: 12, gap: 0 })) go(1);
  const q = all[i], A = q && ASPECTS[q.type];
  box(x + 38, y, w - 76, 32, 'rgba(5,9,28,0.7)');
  txt(q ? `${SHADOW_DEFS[q.type].name.toUpperCase()}: ${aspectSay(A.k, aspectOne(q))}` : 'PICK AN ASPECT', x + w / 2, y + 21, q && txtWidth(`${SHADOW_DEFS[q.type].name.toUpperCase()}: ${aspectSay(A.k, aspectOne(q))}`, 11, 0) > w - 86 ? 9 : 11, q ? '#e0c8ff' : '#ffd75a', 'center', 700, 0);
  tipFor(x + 38, y, w - 76, 32, () => [['Lone Monarch Aspect', 'title'], ['With no shadows deployed, you get this Aspect at the grade of your best one of that shadow. Not in exams.'], ...(loneAspect(s) ? [['In use now.', 'num']] : [['Not in use: a shadow is deployed.', 'text']])]);
}
// Which version of a skill to use.
function drawVersions(id, x, y, w) {
  const s = G.save, twin = twinOf(id), now = twin ? 'AB' : mutOf(id), p = G.player, all = [{ id: '', name: 'Plain', line: 'The skill as you learned it.', say: () => [] }, ...MUTS[id]];
  // (Twin Versions: both at once, for one skill at a time)
  if (tal('twinVer') && TWINABLE.includes(id)) all.push({ id: 'AB', name: 'Both', line: `${MUTS[id][0].name} and ${MUTS[id][1].name} at once (Twin Versions). Only one skill can use both.`, say: () => [] });
  const wide = all.map(M => txtWidth(M.name.toUpperCase(), 10)), spare = (w - 6 * (all.length - 1) - wide.reduce((a, b) => a + b, 0)) / all.length;
  let bx = x;
  all.forEach((M, i) => {
    const bw = Math.floor((wide[i] + spare) / 2) * 2;
    if (btn(bx, y, bw, 32, M.name.toUpperCase(), { size: 10, gap: 0, active: now === M.id }) && now !== M.id) {
      if (M.id === 'AB') { s.twinVer = id; if (!s.muts[id]) s.muts[id] = 'A'; } else { s.muts[id] = M.id; if (s.twinVer === id) s.twinVer = null; }
      talentChanged();
    }
    tipFor(bx, y, bw, 32, () => [[M.name, 'title'], [M.line], ...M.say(p).map(([k, v]) => [`${k[0] + k.slice(1).toLowerCase()}: ${v}`, 'num'])]);
    bx += bw + 6;
  });
}
