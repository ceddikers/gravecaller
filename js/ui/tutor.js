'use strict';
// The tutorial (the user, 2026-12-04): "tutorials should come as you experience things, not all at once". The Ashen
// Kennel is the tutorial level and home is the second: each tip waits for the first time he meets what it explains,
// then stops the game under a see-through black sheet with that part of the screen left lit, and says it in a line or
// two. One at a time, each once (kept in the save as s.tut), and OPTIONS > GAME > TUTORIAL turns them off or brings
// them all back.
//
// at: the part of the screen to leave lit, [x, y, w, h] in logical pixels (or a function giving one), or nothing.
// when(c): true once it should show. c is { s: the save, p: the hunter, b: the boss, r: the room, run, t: seconds
// played in this run, home }.

const SLOT_AT = i => [334 + i * 66 - 4, VH - 82, 68, 62];
const TUT_FIGHT = {
  move: { title: 'MOVING', at: null, when: c => c.t > 0.5,
    say: () => [`${Bind.move()} to walk. He faces the cursor, and that is where he swings.`, 'Out of a fight he breaks into a run on his own.'] },
  light: { title: 'LIGHT ATTACK', at: () => SLOT_AT(0), when: c => c.near(460),
    say: () => [`${keyWords('light')} to cut. Hold it to keep cutting.`, 'Every light attack that lands fills a pip.'] },
  heavy: { title: 'HEAVY ATTACK', at: () => [392, VH - 148, 376, 130], when: c => c.p.pips >= 1 && c.seen('light'),
    say: () => [`${keyWords('heavy')} for a heavy attack. It spends your pips, and more pips make a different, stronger blow.`, 'The line over the bar names the one you would throw now.'] },
  dash: { title: 'DASH', at: () => SLOT_AT(2), when: c => c.run.hits > 0 || (c.seen('heavy') && c.near(300) && c.t > 14),
    say: () => [`${keyWords('dash')} to dash. Red on the floor is about to hurt: leave it.`, 'Dash just as a blow would land for a PERFECT DODGE: time slows, your pips are kept, and your next hits strike harder.'] },
  skill: { title: 'SKILLS', at: () => [334 + 3 * 66 - 4, VH - 82, 4 * 66 + 2, 62], when: c => c.seen('heavy') && c.near(520) && c.t > 22,
    say: () => ['Skills cost mana (the blue bar), then need time to come back: the dark on their key shows how long. Mana comes back as you land hits.', 'You win more of them from bosses, and choose four at home.'] },
  potion: { title: 'POTIONS', at: () => SLOT_AT(4 + SLOT_KEYS.length), when: c => c.p.hp < c.p.maxHp * 0.55 && c.p.potions > 0,
    say: () => [`${keyWords('potion')} to drink. Three per run: they come back when you go home.`] },
  // (Fifth Seal, in Umbra: the fifth key, the first time something is on it)
  seal5: { title: 'A FIFTH SKILL', at: () => SLOT_AT(7), when: c => tal('seal5') && !!c.s.loadout[4] && c.near(600),
    say: () => [`${Bind.label('skill5')} uses the skill in your fifth slot. Fifth Seal gave you this key; it can be changed under CONTROLS.`] },
  level: { title: 'LEVEL UP', at: [20, VH - 104, 300, 34], when: c => c.s.points > 0,
    say: () => [`${keyWords('status')} to open the System window and spend the points. It stops the fight while it's open.`, 'Strength hits harder, Agility is speed and crits, Vitality is health, Intellect is mana and skills.'] },
  map: { title: 'THE FLOOR', at: [1020, 200, 244, 204], when: c => !!c.r.floor && c.t > 3 && c.seen('move'),
    say: () => [`This floor is a maze of rooms. The map draws itself as you walk, and ${Bind.both('map')} makes it big.`, 'Find the portal down. Three floors, then the boss.'] },
  // the first time an unlit grave light (world/run.js) is close by: the window is round the flame itself
  glight: { title: 'A GRAVE LIGHT', at: () => { const t = graveLightNear(); if (!t) return null; const [sx, sy] = tutScreen(t.x, t.y, 20); return [sx - 70, sy - 80, 140, 120]; },
    when: c => !!c.r.floor && !c.run.red && !!graveLightNear(380),
    say: () => ['A pale flame. Every floor hides one off the main way. Walk into it to light it.', `Light all three in one run and the boss pays more: +${LIGHTS.arise} to the Arise roll, or its keepsake for sure if you have its shadow.`] },
  squad: { title: 'YOUR SHADOWS', at: [20, 70, 262, 130], when: c => G.allies.length > 0 && c.t > 2,
    say: () => ['The dead you have raised fight beside you. Each one\'s health is here, and a fallen one comes back by itself.', `${Bind.label('command')} sends them all at whatever is under the cursor.`] },
  soul: { title: 'A SOUL', at: null, when: c => G.souls.length > 0 && c.s.ariseUnlocked,
    say: () => [`Something you killed left its soul, a violet light. Stand by it and hold ${Bind.label('command')} to raise it as your shadow.`, 'A kind you already have feeds that shadow a share of a level in place of a second one.'] },
  crown: { title: 'AUTHORITY', at: [998, VH - 96, 132, 84], when: c => hasCrown(c.s) && c.p.auth >= AUTH.seg,
    say: () => ['Heavy attacks, perfect dodges and counters fill the crown. A full piece pays for one shadow\'s signature.', `Hold ${Bind.label('command')}: time slows, pick a shadow, let go.`] },
  boss: { title: 'A BOSS', at: [280, 12, 720, 92], when: c => !!c.b && c.b.state !== 'intro' && !c.b.dead && !G.exam,
    say: () => ['Red is its health. The bar under it is STAGGER: your hits fill it, heavy attacks most of all, and a full bar knocks it down, open to your hits.', 'The diamonds are three parts of it you can break.'] },
  mech: { title: 'A MECHANIC', at: [280, 12, 720, 92], when: c => !!c.b && !!c.b.mech && !c.b.dead,
    say: () => ["Its bars went grey: a MECHANIC. Until it ends the boss can't be hurt or staggered.", "It gives you a job instead: do it, or take a huge hit. Pair skills and dodges won't save you."] },
  twins: { title: 'TWO BODIES, ONE LIFE', at: [280, 12, 720, 92], when: c => !!c.b && c.b.type === 'twins' && c.seen('boss') && c.b.state !== 'intro' && !c.b.dead && c.bossT > 4,
    say: () => ['One bar for both. Hurting Hale burns it from the left, hurting Hollow from the right. Each has his own stagger bar under it.', 'Left alone, Hale sharpens his axe and Hollow ties a noose. Any hit stops them.'] },
  // Vorn (plan 16): his iai stance, and flight
  stance: { title: 'HAND ON THE HILT', at: null, when: c => !!c.b && c.b.type === 'demon' && c.b.body && c.b.body.id === 'iai' && c.b.body.t > 0.95 && c.b.body.t < 2.1 && !c.b.body.drew,
    say: () => ['His sword is sheathed. Attack or dash inside the pale ring and he draws first, straight through you.', 'Stay out of the ring, or stand still. When he draws, a red line crosses the hall: step off it.'] },
  aloft: { title: 'IN THE AIR', at: null, when: c => !!c.b && c.b.type === 'demon' && (c.b.z || 0) > 70 && !c.b.dead,
    say: () => ["He is flying: your sword can't reach him. Skills that fly or land at range still hit.", 'His shadow on the floor shows where he is. When he lands he stays crouched a moment: hit him then.'] },
  sentence: { title: 'SENTENCED', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.hp !== undefined && !h.fell),
    say: () => ['A red line rings your neck. Until it fades, anything that hits you brings his big blade down on you.', 'Dodge everything until it fades. The small cuts count too.'] },
  thorns: { title: 'THORNS', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).filter(h => h.thorn).length > 4 && c.b.body.id !== 'thorn',
    say: () => ['The thorns stay, and they hurt to touch. They wall off the floor until they wither.', 'Your attacks break them.'] },
  mirror: { title: 'THE MIRROR', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && !!c.b.body.fx.mirror,
    say: () => ['While the mirror stands, every attack he makes comes twice: once more, reflected across its line.', 'Get to it and hit it to break it.'] },
  maw: { title: 'THE JAW', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.p && !h.thorn && h.life < 4),
    say: () => ['He left the jaw open on the floor. Walk into it and it bites.', 'Go round it, or dash over it.'] },
  watched: { title: 'WATCHED', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.pts && !h.ran),
    say: () => ["The eye is watching you. When it stops, the blade runs the exact path you took.", "Don't walk back over your own trail."] },
  coffin: { title: 'THE COFFIN', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.coffin && h.inn),
    say: () => ['The walls hold you in, and it shuts soon.', 'Hit the narrow end (the lid) until it breaks, then get out that way.'] },
  thread: { title: 'THE THREAD', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.tether),
    say: () => ['Your shadow is held on a thread. Go past the pale ring and it pulls you back into a cut.', 'Dodge inside the ring.'] },
  vornCrown: { title: 'THE CROWN', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.crown && h.t > 0.6),
    say: () => ["While any of those swords stands, he can't be hurt, and he heals.", 'Each breaks to one hit.'] },
  hole: { title: 'THE HOLE', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.hole),
    say: () => ['The hole pulls you in, then slams shut.', 'Walk away from it, or dash.'] },
  dark: { title: 'IN THE DARK', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.dark),
    say: () => ['His warnings only show inside the strips of moonlight.', 'Stay in the light.'] },
  unseen: { title: 'NO WARNING', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.unseen),
    say: () => ['This one gives no red warning. Watch the dark shadow of the blade on the floor:', 'it swings back first, then through.'] },
  spiral: { title: 'THE SPIRAL', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.spiral && h.t > 1),
    say: () => ['The blades turn, so the gaps between them move.', 'Stay in a gap and move with it.'] },
  wake: { title: 'HIS PATH', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && !!c.b.body.wake && c.b.body.wake.blades.length > 6,
    say: () => ['He leaves blades standing where he dashed. They all cut up at once.', 'Get off his path before they do.'] },
  mirage: { title: 'EIGHT OF HIM', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && !!c.b.body.mirage && c.b.body.mirage.t > 1,
    say: () => ['Each of them cuts the way its sword points. Two swords point away from you, and glow.', 'Stand just inside one of those two.'] },
  abyss: { title: 'THE PULL', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.abyss && h.t > 1),
    say: () => ['It drags you to the middle; the spikes are at the edge.', 'Stay between them. At the very end the pull is too strong to walk: dash.'] },
  slice: { title: 'ONE SLICE', at: null, when: c => !!c.b && c.b.type === 'demon' && !!c.b.body && (c.b.body.fx.live || []).some(h => h.slice),
    say: () => ['Only the pale slice of the floor is safe. He does it twice,', 'and the second slice is somewhere else.'] },
  blue: { title: 'A BLUE FLASH', at: null, when: c => !!c.b && bossBlue(c.b) && dist(c.p, c.b) < 520,
    say: () => ['It flashed BLUE: one light attack, then a heavy attack, started while it shows, COUNTERS it and knocks it flat.', 'A blue diamond on a key marks a skill that can counter too.'] },
  knocked: { title: 'KNOCKED DOWN', at: null, when: c => c.p.state === 'knock' && !!c.p.kn && c.p.kn.down,
    say: () => ['The biggest hits throw you off your feet. Nothing can hit you while you are down.', `You get up by yourself, or press ${Bind.label('dash')} to GET UP at once. GET UP is on your action bar and can be used every ${KNOCK.cd} seconds.`] },
  steady: { title: 'STEADY', at: null, when: c => c.seen('knocked') && c.p.state !== 'knock' && (c.p.kdGuard || 0) > 0,
    say: () => [`After you get up you can't be knocked down again for ${KNOCK.guard} seconds: STEADY, over your health bar.`, 'Hits still hurt and push you.'] },
  held: { title: 'HELD', at: () => [VW / 2 - 230, VH - 214, 460, 62], when: c => !!c.p.wrap,
    say: () => ['Something has hold of you. Press any attack, quickly, to break out: each press is one of the diamonds.', 'A shadow that hits whatever holds you frees you at once.'] },
  parts: { title: 'BREAKING PARTS', at: [560, 76, 160, 34], when: c => c.seen('boss') && !!c.b && !c.b.dead && c.b.state !== 'intro' && c.bossT > (tutorialFight(c.b) ? 5 : 14),
    say: () => ['Stand on a part\'s side of the boss and aim at it. Gold corners mean your hits are wearing it down.', 'A broken part interrupts the boss, and what it drops can be forged into gear.', ...(tutorialFight(G.boss) ? ['Break the fang: it holds a skill you can learn.'] : [])] },
  // the first time a broken part teaches him a skill (the user, 2026-12-05)
  link: { title: 'A LINK SKILL', at: null, when: c => !!c.run.learned && !!SKILLS[c.run.learned],
    say: () => { const S = SKILLS[G.run.learned]; return [`You learned ${S.name} from the broken part.`, 'Some parts of every boss carry one of its moves. Break the right one and you learn it, once.', 'It goes on a free key if there is one. If not, put it on a key under Skills at home.']; } },

  // ---- v0.52.1: everything else that matters, the first time it's met (the user, 2026-12-05: "make sure theres a
  // tutorial for basically everything ... anything important missing would be bad")
  charges: { title: 'DASH CHARGES', at: () => { const d = dashDialAt(); return [d.x - 26, d.y - 26, 52, 70]; }, when: c => c.p.dashN === 0 && c.seen('dash'),
    say: () => [`You have ${dashMax()} dashes in a row. The dial by your head shows them, one slice per charge; an empty slice fills round again by itself.`, 'A perfect dodge gives one back at once.'] },
  anchor: { title: 'AN ANCHOR', at: () => { const a = anchorNear(); if (!a) return null; const [sx, sy] = tutScreen(a.x, a.y, 60); return [sx - 90, sy - 110, 180, 170]; },
    when: c => !!c.r.floor && !c.r.active && !!anchorNear(460),
    say: () => [`An anchor of the gate. Strike it: its room shuts and sets you a task, written at the top. Finish it and the anchor breaks.`, `The diamonds after the floor number show how many must break before the way ${G.room.n === 2 ? 'to the boss' : 'down'} opens.`] },
  hall: { title: 'SHUT IN', at: [VW / 2 - 200, 28, 400, 28], when: c => { const r = c.r; if (!r.floor || !r.places) return false; const q = r.places[Floor.regionAt(c.p.x, c.p.y)]; return !!q && !!q.flow && r.locked.has(q.i) && Floor.stirs(q); },
    say: () => ['The ways out of this hall are shut until it is cleared. More climb out of the cracks as the first ones fall.', 'The number at the top is how many are still to come.'] },
  fire: { title: 'A FIRE', at: () => { const f = G.room.fire; if (!f) return null; const [sx, sy] = tutScreen(f.x, f.y - 120, 20); return [sx - 130, sy - 120, 260, 190]; }, when: c => !!c.r.floor && !!c.r.fire,
    say: () => ['If you die on this floor you wake here, with the potions you had when you lit it, and your fallen shadows come back.', 'It also marks the fallen hunter and grave light on your map. Take one boon beside it.'] },
  fallen: { title: 'A FALLEN HUNTER', at: () => { const h = thingNear(FallenHunter, 420); if (!h) return null; const [sx, sy] = tutScreen(h.x, h.y, 50); return [sx - 110, sy - 120, 220, 170]; },
    when: c => !!thingNear(FallenHunter, 420, h => !h.used && h.ready()),
    say: () => [`Hold ${Bind.label('command')} by them to take one of their MEMORIES: a power that lasts until you go home.`, 'What you carry lines up under your shadows, top left. Rest the mouse on one to read it.'] },
  mems: { title: 'MEMORIES AND BOONS', at: () => RunUI.rowAt || null, when: c => !!RunUI.rowAt && (c.run.mems.length + c.run.deals.length) > 0,
    say: () => ['Everything you carry this run. Rest the mouse on one to see what it does; a bar under one shows it getting ready again.', 'All of it is gone when you go home, so every run builds something new.'] },
  shop: { title: 'THE UNDERTAKER', at: () => { const u = thingNear(Undertaker, 420); if (!u) return null; const [sx, sy] = tutScreen(u.x, u.y, 60); return [sx - 110, sy - 140, 220, 190]; },
    when: c => !!thingNear(Undertaker, 420),
    say: () => [`Hold ${Bind.label('command')} by him to see his BOONS: bigger powers for this run. One is free; a second costs Grave Salt.`] },
  hazard: { title: 'A HAZARD ROOM', at: null, when: c => !!c.r.active && c.r.active.goal === 'traps' && c.r.active.on,
    say: () => ['The floor here is a trap. Each plate glows before it strikes: be somewhere else when it does.', 'Clear the room and you choose a memory.'] },
  finds: { title: 'FINDS', at: null, when: c => Object.values(FIND_HELP).some(F => F.near()),
    say: () => [`Some floors hide a FIND. Walk up to it and press ${Bind.label('command')}.`, 'Each one you meet is explained under HELP, in the System window.'] },
  champion: { title: 'A MARKED ENEMY', at: null, when: c => !!markedNear(560),
    say: () => { const e = markedNear(900), T = e && TRAITS_M[e.marked.trait]; return [`One of them is marked: ${Math.round((MARK.size - 1) * 100)}% bigger, ${Math.round((MARK.dmg - 1) * 100)}% harder hitting, ${MARK.steady}× harder to stagger, and it pays more.`, ...(T ? [`${T.name}: ${T.say}.`] : []), 'Rest the mouse on its bar at the top to read what it does.']; } },
  statuses: { title: 'BUFFS AND DEBUFFS', at: () => statusRect(), when: c => !!statusRect(),
    say: () => ['These marks are what is on you and on the boss: a gold edge helps, a red edge hurts. The dark growing over one is its time running out.', 'Rest the mouse on one to read it.'] },
  enrage: { title: 'ENRAGED', at: [VW / 2 - 330, 14, 716, 60], when: c => !!c.b && c.b.rageStage > 0 && !c.b.dead,
    say: () => ['The fight has gone on long: the boss is ENRAGED. It moves and hits harder, and more every 30 seconds.', 'Later it goes into a FRENZY. Rest the mouse on the diamond right of its bar to see when.'] },
  red: { title: 'A RED GATE', at: null, when: c => !!c.run.red && c.t > 1.5,
    say: () => [`The same gate, crueller: one sealed floor, and every anchor must break. Its boss is stronger and has new moves.`, `You may fall to it ${RED.tries} times; the next fall throws you out. It pays 50% more.`] },
};
// What the new tips look for
const thingNear = (K, d, ok = () => true) => { const r = G.room, p = G.player; return r && r.things && p ? r.things.find(t => t instanceof K && dist(t, p) < d && ok(t)) : null; };
const anchorNear = (d = 600) => { const r = G.room, p = G.player; return r && r.anchors && p ? r.anchors.find(a => !a.broken && !a.on && dist(a, p) < d) : null; };
const markedNear = d => { const p = G.player; return p ? G.enemies.find(e => e.marked && !e.dead && !e.hidden && e.state !== 'spawn' && dist(e, p) < d) : null; };
// the boss's row of buffs and debuffs if it has one, else the hunter's
function statusRect() {
  const b = G.boss, p = G.player, w = n => n * (ST_W + ST_GAP) - ST_GAP;
  if (b && !b.dead && !['intro', 'corpse'].includes(b.state)) { const n = statusesOf('foe', b).length; if (n) return [VW / 2 - w(n) / 2 - 6, (b.parts ? 104 : 80) - 6, w(n) + 12, ST_W + 14]; }
  const n = p ? statusesOf('you', p).length : 0;
  return n ? [22, VH - 74 - 62 - 6, w(n) + 12, ST_W + 14] : null;
}
// A point in the world, on the screen (z: how high above the ground)
const tutScreen = (x, y, z = 0) => [VW / 2 + (scrX(x, y) - Cam.x) * Cam.zoom, VH / 2 + (scrY(x, y, z) - Cam.y) * Cam.zoom];
// This floor's grave light while it's still dark, if he is within d of it
const graveLightNear = (d = 600) => { const r = G.room, p = G.player; return r && r.things && p ? r.things.find(t => t instanceof GraveLight && !t.on && dist(t, p) < d) : null; };
const PLACE_TUT = { gate: 'gate', forge: 'forge', chest: 'chest', seat: 'seat', desk: 'desk', slate: 'slate', low: 'lowgate' };
const TUT_HOME = {
  home: { title: 'HOME', at: null, when: c => c.home && Hub.arrive <= 0,
    say: () => ['The hunters\' gatehouse. Everything you do between gates is in this hall, and the people here have things to say.', `Walk up to something and press ${Bind.label('command')}.`] },
  system: { title: 'THE SYSTEM', at: [6, VH - 46, 250, 30], when: c => c.home && c.seen('home') && c.homeT > 4,
    say: () => [`${Bind.label('status')} opens the System window anywhere: your status, skills and controls. More tabs appear as you earn them.`, 'A gold diamond beside it means there is something to spend or make.'] },
  gate: { title: 'THE GATE', near: 'gate', say: () => ['Every gate you have opened is through here, with your best time, best grade and challenges left in each.', 'Beating a gate\'s boss opens the next; the rank exams open the rank after.'] },
  forge: { title: 'THE FORGE', near: 'forge', say: () => ['Dagny makes weapons, armour and charms from what the gates leave. Each shows what it takes and how much of it you have.', 'A weapon changes your fourth heavy attack.'] },
  chest: { title: 'YOUR CHEST', near: 'chest', say: () => ['Everything you have gathered, where each thing comes from, and what it can be made into.'] },
  seat: { title: 'THE SEAT', near: 'seat', say: () => ['The Throne: talents, bought with the points that levels and challenges earn. Each tree has a tab.', 'You can take them all back at any time.'] },
  desk: { title: 'THE DESK', near: 'desk', say: () => ['Pell keeps your challenges and best fight grades for every boss, your boss shadows\' tiers, and FIGHT AGAIN for any boss you have beaten.'] },
  slate: { title: 'THE YARD', near: 'slate', say: () => ['Walk into the ring to hit the training post: nothing is earned there and you can\'t die.', 'The slate sets what the post does, shows every move you have, and lists Brannoch\'s drills.'] },
  lowgate: { title: 'THE LOW GATE', near: 'low', say: () => ['Shadows you don\'t take with you can be sent to work in a gate you have cleared. They bring back Grave Salt and materials after your next run.'] },
  talk: { title: 'TALKING', near: 'talk', say: () => [`${keyWords('command')} to talk. Each of them has something new most times you come home.`] },
  wStatus: { title: 'STATUS', at: [520, 340, 680, 250], win: 'status', say: () => ['Each level gives points. Rest the mouse on a stat to see exactly what one more point does.', 'They can be reset here at home for nothing.'] },
  wSkills: { title: 'SKILLS', at: [512, 136, 696, 60], win: 'skills', say: () => ['These four are on your keys. Pick a skill below to read its exact numbers, and PUT IT ON a key.', 'The lower rows explain heavy attacks, counters, flanking, parts and the crown.'] },
  wThrone: { title: 'THE THRONE', at: [32, 132, 800, 44], win: 'throne', say: () => ['A tab for each tree. A talent opens once the one before it is learned and the tree holds enough points.', 'Click one to read it, then LEARN.'] },
  // (once he walks a path, and only after the Throne's own tip)
  wPath: { title: 'YOUR PATH', at: [32, 132, 800, 44], win: 'throne', when: s => !!jobOf(s) && !!s.tut.wThrone, say: () => ['PATH is a tree for the path you walk. Changing path moves its points to the same places on the other tree.'] },
  // (the first time each of these trees is the one shown)
  // (plan 21: every tree has its first-time tip, shown the first time it is the one picked)
  wBlade: { title: 'BLADE', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'blade', say: () => ['BLADE is for your light and heavy attacks.', 'Rest the mouse on a talent to read exactly what it does.'] },
  wPhantom: { title: 'PHANTOM', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'phantom', say: () => ['PHANTOM is for dodging, where you stand, and critical hits.'] },
  wTempering: { title: 'TEMPERING', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'tempering', say: () => ['TEMPERING is for breaking boss parts, staying on your feet, your gear and the gates.'] },
  wSkillTree: { title: 'SKILL VERSIONS', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'skills', say: () => ['Each skill you know has two other versions here. A skill uses one version at a time.', 'Change versions as often as you like, here at home.'] },
  wSockets: { title: 'SOCKETS', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'shadows', say: () => ["Each boss you beat opens a socket here. Its talent grows with the tier of that boss's shadow."] },
  wUmbra: { title: 'UMBRA', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'umbra', say: () => ['UMBRA is for skills and mana: cheaper skills, more of them, and skills paid for in health.', 'Fifth Seal adds a fifth skill key. Twin Versions lets one skill use both of its versions.'] },
  wVessel: { title: 'VESSEL', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'vessel', say: () => ['VESSEL is for staying alive: less damage from the first hit and the next, health back, potions that heal more.', 'Its last talents pay off when you are low on health or fight without shadows.'] },
  wSovereign: { title: 'SOVEREIGN', at: [32, 176, 800, 486], win: 'throne', when: s => !!s.tut.wThrone && treeOf(THRONE.pick) === 'sovereign', say: () => ['SOVEREIGN is for your shadows: more Command, a stronger tier bonus, cheaper signatures and a faster Pair bar.', 'Deep Roster and Legion add Command, so more shadows can come with you.'] },
  wForge: { title: 'THE FORGE', at: [512, 130, 276, 34], win: 'forge', say: () => ['Three kinds, a tab each. A gold diamond marks something you can make now.', 'Picking a weapon or armour shows it on him before you make it.'] },
  wShadows: { title: 'SHADOWS', at: [512, 136, 696, 34], win: 'shadows', say: () => ['Each shadow costs Command to bring; the diamonds show how much you have. One can LEAD, which costs 1 and gives its bond.', 'A shadow grows with you, and learns more at levels 5, 10 and 15.'] },
  wFeats: { title: 'THE DESK', at: [520, 200, 680, 266], win: 'feats', say: () => ['Five challenges for every boss. Each is worth a stat point, and all five a talent point.', 'Every kill gets a fight grade, D to SSS. Your best of S or better with each boss adds to all your stats.'] },
  omens: { title: 'HARDER', at: () => [VW / 2 - 118, VH - 136, 236, 44], pick: true, say: () => ['A gate whose boss you have beaten can be made HARDER: OMENS are harder rules you pick before you go in.', 'Each one says exactly what it changes, and pays more XP and Grave Salt.'] },
  gates: { title: 'CHOOSING A GATE', at: null, pick: true, say: () => ['A column for each rank. The level beside a gate is what it expects of you.', "Beating a gate's boss opens the next gate."] },
  // (the first time a Red Gate is open, not before: plan 21)
  redGate: { title: 'A RED DIAMOND', at: null, pick: true, say: () => ["A red diamond means that gate's Red Gate is open: the same gate, far crueller, with its own reward.", `You may fall to its boss ${RED.tries} times. Turn it on under HARDER.`] },
};
const TUTS = { ...TUT_FIGHT, ...TUT_HOME };

// Plan 21 build 4: calmer teaching.
// NOTE tips never stop the game: a small card at the left edge for a few seconds.
const TUT_NOTE = new Set(['finds', 'map', 'level', 'hall', 'glight', 'fire', 'champion', 'statuses', 'shop', 'enrage', 'steady', 'charges', 'squad']);
// these always stop the game, however soon after another tip: missing them gets you killed
const TUT_MUST = new Set(['move', 'light', 'heavy', 'dash', 'skill', 'potion', 'blue', 'knocked', 'held', 'mech', 'boss', 'red', 'anchor', 'mems', 'fallen', 'soul']);
// not before his first boss fight: the first run teaches fighting, the rest can wait
const TUT_LATER = new Set(['finds', 'glight', 'fire', 'champion', 'statuses', 'hazard', 'shop']);
const TUT_GAP = 25;      // seconds between two tips that stop the game; one due sooner shows as a note instead
const TUT_NOTE_T = 7;    // how long a note stays

const Tut = {
  on: null, t: 0, bossT: 0, homeT: 0,
  // (off in the automated checks, which drive the game with ?step, unless they ask for it with ?tut)
  off() { return G.settings.tutor === 'off' || (/[?&]step/.test(location.search) && !/[?&]tut/.test(location.search)); },
  seen(id) { return !!(G.save.tut && G.save.tut[id]); },
  // A save from before the tutorial has fought already: only what is new to it is explained.
  ready(s) { if (!s.tut) s.tut = s.clears > 0 || s.level > 3 ? Object.fromEntries(Object.keys(TUT_FIGHT).map(k => [k, 1])) : {};
    // v0.98.2: Vorn's crown tip shared the key 'crown' with AUTHORITY and overwrote it, so 'crown' in an old save meant
    // Vorn's. Move it across once, so AUTHORITY is finally shown.
    if (!s.tut.crownFix) { if (s.tut.crown) { s.tut.vornCrown = 1; delete s.tut.crown; } s.tut.crownFix = 1; }
  },
  reset() { G.save.tut = {}; writeSave(); },
  show(id) { this.on = id; this.t = 0; G.save.tut[id] = 1; writeSave(); Sfx.play('ui', 0.6); },
  clock: 0, lastPause: -1e9, note: null,
  must: id => TUT_MUST.has(id) || /c\.b\.type|rn\(c\)/.test(String(TUTS[id].when)),
  // whether a tip that is due shows as a note (never at home: nothing is in a hurry there)
  asNote(id) { return G.state === 'run' && (TUT_NOTE.has(id) || (!this.must(id) && this.clock - this.lastPause < TUT_GAP)); },

  // Called every frame before anything else is updated. True while a tip is up: nothing under it moves.
  step(rdt) {
    this.clock += rdt;
    if (this.note && (this.note.t += rdt) > TUT_NOTE_T) this.note = null;
    if (this.on) {
      this.t += rdt;
      const m = Input.mouse;
      if (this.t > 0.45 && (Bind.pressed('command') || Bind.menu('ok', true) || Bind.menu('back') || m.lp)) { this.on = null; Sfx.play('ui', 0.4); }
      // (the press that closed it does nothing else)
      Bind.eat('command'); Bind.eatMenu('back'); for (const a of FIGHT_ACTS) Bind.eat(a);
      m.lp = m.rp = false; Input.pressed.Enter = false; Input.pressed.Space = false;
      return true;
    }
    if (G.settings.tutor === 'again') { G.settings.tutor = 'on'; writeSettings(); if (G.save) this.reset(); }
    if (this.off() || !G.save || !G.player) return false;
    const id = this.due();
    if (!id) return false;
    if (this.asNote(id)) {
      if (this.note) return false;   // (one note at a time: the next waits, unseen, for its moment to come again)
      this.note = { id, t: 0 }; G.save.tut[id] = 1; writeSave(); Sfx.play('ui', 0.35);
      return false;
    }
    this.show(id); this.lastPause = this.clock;
    return true;
  },
  // The first tip whose moment has come
  due() {
    const s = G.save;
    this.ready(s);
    if (G.state === 'run') {
      if (G.sub !== 'play' || G.trial || G.yard || G.again || G.watch || G.lab || G.lockInput || G.trans || !G.run || !G.room) return null;
      const p = G.player, b = G.boss;
      if (p.dead) return null;
      this.bossT = b && b.state !== 'intro' ? this.bossT + 1 / 60 : 0;
      if (this.runRef !== G.run) { this.runRef = G.run; this.runT = 0; }
      this.runT += 1 / 60;   // (his own time in this run: the run's clock only counts fights)
      const c = { s, p, b, r: G.room, run: G.run, t: this.runT, seen: k => this.seen(k), bossT: this.bossT, near: d => G.enemies.some(e => !e.dead && !e.hidden && dist(e, p) < d) };
      noteFinds(s);   // (ui/help.js)
      const early = !s.clears && !s.bossMet;   // (before his first boss fight: plan 21)
      for (const k in TUT_FIGHT) if (!s.tut[k] && !(early && TUT_LATER.has(k)) && TUT_FIGHT[k].when(c)) return k;
      return null;
    }
    if (G.state !== 'hub' || !Hub.on) return null;
    if (GatePicker.on) {
      if (!s.tut.gates) return 'gates';
      if (!s.tut.redGate && Object.keys(GATES).some(id => redOpen(s, id))) return 'redGate';
      const g = GatePicker.sel;
      return !s.tut.omens && !GatePicker.omens && g && g.kind === 'gate' && !GatePicker.red(g) && GatePicker.can(g) && Omens.open(s, g.id) ? 'omens' : null;
    }
    if (Hub.win) { const k = Object.keys(TUT_HOME).find(q => TUT_HOME[q].win === G.hubTab && !s.tut[q] && (!TUT_HOME[q].when || TUT_HOME[q].when(s))); return k || null; }
    if (Talk.on || LowGate.on || Slate.on || Chest.on || JobPick.wanted(s) || (Hub.haul && Hub.haul.length) || Hub.arrive > 0) return null;
    this.homeT += 1 / 60;
    const c = { s, home: true, homeT: this.homeT, seen: k => this.seen(k) };
    for (const k of ['home', 'system']) if (!s.tut[k] && TUT_HOME[k].when(c)) return k;
    // what he has just walked up to, the first time
    const q = Hub.near, k = q && (q.kind === 'talk' ? 'talk' : PLACE_TUT[q.id]);
    return k && s.tut.home && !s.tut[k] ? k : null;
  },
  // where its lit part is on the screen (a place at home: the words over it)
  rect(T) {
    if (T.near && Hub.near) {
      const q = Hub.near, x = q.kind === 'talk' ? q.P.x : q.x, y = q.kind === 'talk' ? q.P.y : q.y, z = q.kind === 'talk' ? 104 : q.id === 'gate' ? 150 : q.id === 'seat' ? 140 : 90;
      const sx = VW / 2 + (scrX(x, y) - Cam.x) * Cam.zoom, sy = VH / 2 + (scrY(x, y, z) - Cam.y) * Cam.zoom;
      return [sx - 190, sy - 26, 380, 56];
    }
    return typeof T.at === 'function' ? T.at() : T.at;
  },

  // A note: the tip's words in a small card at the left edge, over the game, which goes on
  drawNote() {
    const N = this.note; if (!N || this.on) return;
    const K = textK(), FS = Math.round(11 * K), LS = Math.round(15 * K);
    const T = TUTS[N.id], a = Math.min(1, N.t / 0.2, (TUT_NOTE_T - N.t) / 0.5), PW = Math.round(340 * K);
    if (!T || a <= 0) return;
    const wrap = l => { const out = []; for (const word of l.split(' ')) { const i = out.length - 1; if (i >= 0 && txtWidth(out[i] + ' ' + word, FS, 0) <= PW - 40) out[i] += ' ' + word; else out.push(word); } return out; };
    let rows; try { rows = T.say().map(wrap); } catch (e) { this.note = null; return; }
    const n = rows.reduce((q, r) => q + r.length, 0), PH = 70 + n * LS + (rows.length - 1) * 6;
    const px = 20, py = Math.round(VH / 2 - PH / 2 + 30);
    ctx.globalAlpha = a;
    panel(px, py, PW, PH, T.title);
    let yy = py + 74;
    for (const r of rows) { for (const l of r) { txt(l, px + 20, yy, FS, '#e4f2ff', 'left', 600, 0); yy += LS; } yy += 6; }
    ctx.globalAlpha = 1;
  },

  draw() {
    this.drawNote();
    if (!this.on) return;
    const T = TUTS[this.on], R = this.rect(T), k = clamp(this.t / 0.18, 0, 1), dark = `rgba(0,0,0,${0.68 * k})`;
    // the black sheet, with a window left in it
    if (R) {
      const [x, y, w, h] = R.map(Math.round);
      box(0, 0, VW, y, dark); box(0, y + h, VW, VH - y - h, dark); box(0, y, x, h, dark); box(x + w, y, VW - x - w, h, dark);
      box(x - 2, y - 2, w + 4, 2, '#ffd75a'); box(x - 2, y + h, w + 4, 2, '#ffd75a'); box(x - 2, y, 2, h, '#ffd75a'); box(x + w, y, 2, h, '#ffd75a');
    } else box(0, 0, VW, VH, dark);
    // the words: beside the window, on whichever side has the room
    const K = textK(), FS = Math.round(12 * K), LS = Math.round(17 * K);   // (TEXT SIZE: ui/access.js)
    const lines = T.say(), PW = Math.round(520 * K), wrap = l => { const out = []; for (const word of l.split(' ')) { const i = out.length - 1; if (i >= 0 && txtWidth(out[i] + ' ' + word, FS, 0) <= PW - 56) out[i] += ' ' + word; else out.push(word); } return out; };
    const rows = lines.map(wrap), n = rows.reduce((a, r) => a + r.length, 0), PH = 78 + n * LS + (rows.length - 1) * 8 + 30;
    let px = (VW - PW) / 2, py = (VH - PH) / 2 - 40;
    if (R) {
      const [x, y, w, h] = R;
      px = clamp(x + w / 2 - PW / 2, 20, VW - PW - 20);
      py = y + h + 16 + PH < VH - 10 ? y + h + 16 : y - 16 - PH > 10 ? y - 16 - PH : clamp(y, 10, VH - PH - 10);
      if (py === clamp(y, 10, VH - PH - 10) && !(y + h + 16 + PH < VH - 10) && !(y - 16 - PH > 10)) px = x + w + 16 + PW < VW ? x + w + 16 : Math.max(20, x - 16 - PW);
    }
    ctx.globalAlpha = k;
    panel(px, py, PW, PH, T.title);
    let yy = py + 84;
    for (const r of rows) { for (const l of r) { txt(l, px + 28, yy, FS, '#e4f2ff', 'left', 600, 0); yy += LS; } yy += 8; }
    txt(`[${Bind.label('command')}]  OR CLICK:  GO ON`, px + PW - 26, py + PH - 16, 10, this.t > 0.45 ? '#ffd75a' : '#66749c', 'right', 700, 2);
    ctx.globalAlpha = 1;
  },
};
