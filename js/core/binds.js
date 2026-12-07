'use strict';
// Every action the hunter can take, and the keys it is on. Nothing else in the game names a key: it asks Bind.
//
// Keys are stored by where they sit on the keyboard (event.code), so the defaults are in the same place on every
// layout; what is printed on them (Bind.label) follows the player's own keyboard where the browser can say.
// Mouse buttons count as keys: Mouse0 left, Mouse1 middle, Mouse2 right, Mouse3 and Mouse4 the side buttons.
// Each action has two slots. Bindings are saved with the settings, one action at a time over the defaults, so a later
// build can add an action without touching anyone's keys. Escape is never bound: it is always the way out.

// [id, group, name, default slots, what it does (shown in the menu)]
const ACTIONS = [
  ['up', 'MOVE', 'Move up', ['KeyW', 'ArrowUp'], 'Walk up the screen.'],
  ['left', 'MOVE', 'Move left', ['KeyA', 'ArrowLeft'], 'Walk to the left.'],
  ['down', 'MOVE', 'Move down', ['KeyS', 'ArrowDown'], 'Walk down the screen.'],
  ['right', 'MOVE', 'Move right', ['KeyD', 'ArrowRight'], 'Walk to the right.'],
  ['light', 'FIGHT', 'Light attack', ['Mouse0', null], 'A light attack. Hold it to keep swinging (see GAME). Each one fills a pip for your heavy attack.'],
  ['heavy', 'FIGHT', 'Heavy attack', ['Mouse2', null], 'A heavy attack. It uses all your pips: more pips, a stronger blow.'],
  ['dash', 'FIGHT', 'Dash', ['Space', null], 'Dash. Dodge just as a blow lands for a perfect dodge.'],
  ['potion', 'FIGHT', 'Potion', ['Digit1', null], 'Drink a potion.'],
  ['skill1', 'SKILLS', 'Skill 1', ['KeyQ', null], 'The skill in your first slot (choose them at home, under SKILLS).'],
  ['skill2', 'SKILLS', 'Skill 2', ['KeyE', null], 'The skill in your second slot.'],
  ['skill3', 'SKILLS', 'Skill 3', ['KeyR', null], 'The skill in your third slot.'],
  ['skill4', 'SKILLS', 'Skill 4', ['KeyT', null], 'The skill in your fourth slot.'],
  ['skill5', 'SKILLS', 'Skill 5', ['KeyV', null], 'The skill in your fifth slot (it opens with the Fifth Seal talent, in Umbra).'],
  ['command', 'SHADOWS', 'Command', ['KeyF', null], 'Tap to send your shadows at what you aim at. Hold to slow time and pick a signature. Hold near a soul, a fallen shadow or something to take, to raise, re-form or take it. Hold over a fallen boss to Arise.'],
  ['pair', 'SHADOWS', 'Pair skill', ['KeyG', null], 'With the Pair bar full, you and your lead boss shadow do a move together.'],
  ['map', 'OTHER', 'Map', ['KeyM', 'Tab'], 'Open or close the map of a dungeon floor.'],
  ['status', 'OTHER', 'Status', ['KeyC', null], 'The status and level-up screen.'],
  ['keys', 'OTHER', 'Controls window', ['KeyH', null], 'Fold or open the controls window in the corner.'],
];
const ACT = Object.fromEntries(ACTIONS.map(([id, group, name, def, say]) => [id, { id, group, name, def, say }]));
const SKILL_ACTS = ['skill1', 'skill2', 'skill3', 'skill4'];
// Actions that must always have a key
const NEEDED = new Set(ACTIONS.map(a => a[0]).filter(id => id !== 'keys'));

// Names for keys whose code doesn't say what is printed on them
const KEY_NAMES = {
  Space: 'SPACE', Tab: 'TAB', Enter: 'ENTER', NumpadEnter: 'ENTER', Backspace: 'BKSP', CapsLock: 'CAPS',
  ShiftLeft: 'SHIFT', ShiftRight: 'R SHIFT', ControlLeft: 'CTRL', ControlRight: 'R CTRL', AltLeft: 'ALT', AltRight: 'ALT GR',
  MetaLeft: 'WIN', MetaRight: 'R WIN', ContextMenu: 'MENU',
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  Insert: 'INS', Delete: 'DEL', Home: 'HOME', End: 'END', PageUp: 'PG UP', PageDown: 'PG DN',
  Backquote: 'TILDE', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: 'BSLASH', IntlBackslash: 'BSLASH',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  NumpadAdd: 'NUM +', NumpadSubtract: 'NUM -', NumpadMultiply: 'NUM *', NumpadDivide: 'NUM /', NumpadDecimal: 'NUM .',
  Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Mouse3: 'MB4', Mouse4: 'MB5',
};
// Long names, for the menu's explaining line
const KEY_LONG = { Mouse0: 'the left mouse button', Mouse1: 'the middle mouse button', Mouse2: 'the right mouse button', Mouse3: 'the back side button', Mouse4: 'the front side button' };

const Bind = {
  layout: null,      // what the player's keyboard has printed on each key, where the browser can say
  listen: null,      // { act, slot } while the menu waits for a key
  flash: {},         // action -> when its row last changed because of another one
  latch: {},         // HOLDS: PRESS: action -> on

  init() {
    try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { this.layout = m; textCache.clear(); }).catch(() => {}); } catch (e) { /* not offered */ }
  },

  // The two keys of an action
  slots(a) {
    const B = G.settings && G.settings.binds, b = B && B[a];
    return Array.isArray(b) && b.length === 2 ? b : ACT[a].def;
  },
  codes(a) { return this.slots(a).filter(Boolean); },

  // Held, pressed this step, and taking the press so nothing else sees it
  isDown(code) { const m = Input.mouse; return code === 'Mouse0' ? m.l : code === 'Mouse2' ? m.r : !!Input.keys[code]; },
  isPressed(code) { const m = Input.mouse; return code === 'Mouse0' ? m.lp : code === 'Mouse2' ? m.rp : !!Input.pressed[code]; },
  down(a) { return this.codes(a).some(c => this.isDown(c)); },
  pressed(a) { return this.codes(a).some(c => this.isPressed(c)); },
  eat(a) { const m = Input.mouse; for (const c of this.codes(a)) { if (c === 'Mouse0') m.lp = false; else if (c === 'Mouse2') m.rp = false; else Input.pressed[c] = false; } },
  // HOLDS: HOLD, or PRESS to start and again to stop. In the second, on is the latch, toggled by the caller's press.
  toggles() { return !!(G.settings && G.settings.holds === 'toggle'); },
  holding(a) { return this.toggles() ? !!this.latch[a] : this.down(a); },
  holdWord() { return this.toggles() ? 'PRESS' : 'HOLD'; },

  // Menus are steered with the arrows, Enter and Escape whatever the bindings are, and with the moving keys too
  menu(dir, arrowsOnly) {
    const P = Input.pressed;
    if (dir === 'ok') return !!(P.Enter || P.NumpadEnter || (!arrowsOnly && P.Space));
    if (dir === 'back') return !!P.Escape;
    if (dir === 'erase') return !!P.Backspace;
    return !!P[{ up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir]] || (!arrowsOnly && this.codes(dir).some(c => !c.startsWith('Mouse') && P[c]));
  },
  eatMenu(dir) { if (dir === 'back') Input.pressed.Escape = false; },

  // What is printed on a key
  name(code) {
    if (!code) return '---';
    if (this.layout && /^(Key|Digit)|^(Minus|Equal|Bracket|Backslash|Semicolon|Quote|Comma|Period|Slash|Backquote|IntlBackslash)/.test(code)) {
      const ch = this.layout.get(code);
      if (ch && ch.length === 1) { const up = ch.toUpperCase(); if (FONT_S.g[up] || FONT_S.g[ch]) return up; }
    }
    if (KEY_NAMES[code]) return KEY_NAMES[code];
    let m;
    if ((m = /^Key(.)$/.exec(code)) || (m = /^Digit(.)$/.exec(code))) return m[1];
    if ((m = /^Numpad(\d)$/.exec(code))) return 'NUM ' + m[1];
    if (/^F\d+$/.test(code)) return code;
    return code.replace(/(Left|Right)$/, '').toUpperCase().slice(0, 8);
  },
  long(code) { return KEY_LONG[code] || this.name(code); },
  // An action's key for a prompt: its first, or its second if the first is empty
  label(a) { return this.name(this.codes(a)[0]); },
  // Both of them, for a list
  both(a) { return this.codes(a).map(c => this.name(c)).join(' / ') || '---'; },
  // The four moving keys, as WASD when they read as one word
  move() { const n = ['up', 'left', 'down', 'right'].map(a => this.label(a)); return n.every(x => x.length === 1) ? n.join('') : n.join(' '); },
  skills() { return SKILL_ACTS.map(a => this.label(a)).join(' '); },

  // Who has a key
  owner(code) {
    for (const [id] of ACTIONS) { const i = this.slots(id).indexOf(code); if (i >= 0) return { act: id, slot: i }; }
    return null;
  },

  // Puts a key in a slot. A key already in use swaps: the other action takes the key this one had, and both rows
  // flash. Returns null, or why it can't (an action that needs a key would be left with none).
  set(a, slot, code) {
    const mine = [...this.slots(a)], had = mine[slot], o = this.owner(code);
    if (had === code) return null;
    if (o && o.act === a) { mine[o.slot] = had; mine[slot] = code; this.write({ [a]: mine }); return null; }
    if (o) {
      const theirs = [...this.slots(o.act)];
      theirs[o.slot] = had || null;
      if (NEEDED.has(o.act) && !theirs.some(Boolean)) return `${this.name(code)} is ${ACT[o.act].name}'s only key. Give ${ACT[o.act].name} another key first.`;
      mine[slot] = code;
      this.flash[o.act] = this.flash[a] = G.time;
      this.write({ [a]: mine, [o.act]: theirs });
      return null;
    }
    mine[slot] = code;
    this.write({ [a]: mine });
    return null;
  },
  clear(a, slot) {
    const mine = [...this.slots(a)];
    if (!mine[slot]) return null;
    mine[slot] = null;
    if (NEEDED.has(a) && !mine.some(Boolean)) return `${ACT[a].name} needs a key.`;
    this.write({ [a]: mine });
    return null;
  },
  reset(a) {
    const B = G.settings.binds || {};
    if (a) delete B[a]; else for (const k of Object.keys(B)) delete B[k];
    G.settings.binds = B; writeSettings();
  },
  write(changes) {
    const B = G.settings.binds || (G.settings.binds = {});
    for (const [a, v] of Object.entries(changes)) {
      if (v.every((c, i) => c === ACT[a].def[i])) delete B[a]; else B[a] = [v[0] || null, v[1] || null];
    }
    writeSettings();
  },
  changed() { return Object.keys((G.settings && G.settings.binds) || {}).length > 0; },

  // The menu is waiting for a key: the next key or button takes the slot, and Escape gives up
  take(code) {
    const L = this.listen;
    this.listen = null;
    if (!L || code === 'Escape') { Sfx.play('unlearn'); return; }
    const why = this.set(L.act, L.slot, code);
    if (why) { Sfx.play('deny'); Options.say(why); } else Sfx.play('learn');
  },

  // Keys the browser must not act on: everything bound, and Tab and Space always
  blocks(code) { return code === 'Tab' || code === 'Space' || !!this.owner(code); },
};
