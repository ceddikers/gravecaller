'use strict';
// What the people at home say (docs/plan/09, section 5.5). Lines are picked, not scripted: each group has a speaker,
// a condition and a weight. Talking to someone gives the heaviest group he hasn't heard whose condition is true, and
// that it was heard is saved (save.said). Each person tells him one new thing each time he comes home; after that,
// or when nothing is new, they have a few idle groups that take turns.
//
// The tone was set by ten sample lines the user saw (2026-12-04). Nothing here says what happens at home after each
// boss beyond the person's own few words, nor anything a boss does in its fight (the spoilers file keeps that).
// Every new boss needs a kill group and a shadow group from at least two people.

const TALK_PITCH = { dagny: 210, pell: 330, brannoch: 150, quill: 420 };

// a boss's record, the exams' too (they keep theirs in save.bosses without a BOSSES entry's help)
const bossRec = (s, b) => (BOSSES[b] && BOSSES[b].record ? BOSSES[b].record(s) : s.bosses[b] || { clears: 0, best: null });

// conditions
const Tk = {
  first: c => c.homes <= 1,
  kill: b => c => bossRec(c.s, b).clears > 0,
  shadow: b => c => c.s.shadows.some(x => x.type === b),
  rank: n => c => (c.s.rank || 0) >= n,
  died: b => c => !!(c.news && c.news.died === b),
  diedAny: c => !!(c.news && c.news.died),
  grudge: b => c => (c.s.grudge[b] || 0) > 0,
  job: j => c => jobOf(c.s) === j,
  wears: b => c => wornFrom(c.s, b),
  wearsAny: c => ['ashfang', 'bell', 'matron', 'vael', 'thole', 'chiyo', 'serpent', 'twins', 'demon'].some(b => wornFrom(c.s, b)),
  red: c => Object.values(c.s.bosses).some(r => r && r.red && r.red.clears),
  level: n => c => c.s.level >= n,
  shadows: n => c => c.s.shadows.length >= n,
  all: (...f) => c => f.every(q => q(c)),
};
// Whether anything he wears was made from what a boss left
function wornFrom(s, boss) {
  if (typeof ITEMS === 'undefined' || typeof MATS === 'undefined' || !s.worn) return false;
  return Object.values(s.worn).some(id => id && ITEMS[id] && Object.keys(ITEMS[id].cost || {}).some(m => MATS[m] && MATS[m].boss === boss));
}

// [id, who, weight, condition (or 'idle'), lines]
const TALK = [
  // ---------------------------------------------------------------- Dagny, the smith
  ['d.first', 'dagny', 100, Tk.first, ["You're the one who came back from the Kennel alone?", "Put whatever you dragged out on the bench. I'll tell you if any of it's usable."]],
  ['d.ash', 'dagny', 60, Tk.kill('ashfang'), ["That's one of the alpha's teeth. Don't sell it.", "Get me a couple more and I can make you something out of them."]],
  ['d.wear', 'dagny', 55, Tk.wearsAny, ["Fits alright? Took me three nights, so it'd better."]],
  ['d.bell', 'dagny', 50, Tk.kill('bell'), ["Drowned bronze. It's gone green all the way through.", "Still good metal, though. I can work with it."]],
  ['d.matron', 'dagny', 50, Tk.kill('matron'), ["Silk that won't burn. I tried.", "I'll figure out something to do with it."]],
  ['d.vael', 'dagny', 50, Tk.kill('vael'), ["Whoever made that plate knew what they were doing.", "Probably better at it than me. Don't repeat that."]],
  ['d.thole', 'dagny', 48, Tk.kill('thole'), ["You've been down the Long Stair.", "Your boots are worn through at the toe. Leave them by the door. I'll see to them."]],
  ['d.chiyo', 'dagny', 48, Tk.kill('chiyo'), ["Where'd you get a blade like that?", "That steel's been folded more times than I can count. Good work, whoever did it."]],
  ['d.serpent', 'dagny', 48, Tk.kill('serpent'), ["You smell like a swamp.", "Those scales are tough, though. I can put an edge on them."]],
  ['d.demon', 'dagny', 48, Tk.kill('demon'), ["You brought back a sword hilt with no blade on it.", "Black steel. I've never worked anything like it. I'd like to try."]],
  ['d.twins', 'dagny', 48, Tk.kill('twins'), ["An executioner's axe. Where did you find one that size?", "Whoever owned it kept a better edge on it than I keep on mine."]],
  ['d.wearAsh', 'dagny', 40, Tk.wears('ashfang'), ["The tooth's holding up. Good.", "If it ever chips, bring it here before you try anything clever."]],
  ['d.wearBell', 'dagny', 40, Tk.wears('bell'), ["You ring a little when you walk now.", "That's the bronze. Nothing I can do about it, sorry."]],
  ['d.gloam', 'dagny', 38, Tk.job('gloam'), ["Gloamblade, then. Fine.", "Keep the sword oiled and don't hit stone with it."]],
  ['d.mourn', 'dagny', 38, Tk.job('mourn'), ["A scythe. Haven't made one since I was a kid on my mother's farm.", "Commit to the swing. Half a swing with one of those gets you hurt."]],
  ['d.dRank', 'dagny', 30, Tk.rank(1), ["D-rank. Pell wouldn't shut up about it all morning.", "Can't say I was surprised."]],
  ['d.shadowAsh', 'dagny', 34, Tk.shadow('ashfang'), ["Your wolf won't come near the fire.", "Fine by me. Keeps the fur out of the forge."]],
  ['d.died', 'dagny', 26, Tk.diedAny, ["Your armour's dented.", "Leave it with me before you go back out."]],
  ['d.salt', 'dagny', 20, Tk.level(5), ["You've been bringing back a lot of salt.", "Good. I need it to keep the gate iron from rusting. Bring me what you can spare."]],
  ['d.i1', 'dagny', 0, 'idle', ["Mind the anvil. It's older than both of us."]],
  ['d.i2', 'dagny', 0, 'idle', ["Coal's low again."]],
  ['d.i3', 'dagny', 0, 'idle', ["If you've got nothing for me, you're standing in my light."]],
  ['d.i4', 'dagny', 0, 'idle', ["Let me look at that edge sometime. You've been chipping it."]],

  // ---------------------------------------------------------------- Pell, the registrar
  ['p.first', 'pell', 100, Tk.first, ["Name? ...", "Ah, you're already on the roll. E-rank."]],
  ['p.ash', 'pell', 60, Tk.kill('ashfang'), ["The Ashen Kennel, cleared. I've written that plenty of times.", "Never for someone who went in alone, though."]],
  ['p.dRank', 'pell', 70, Tk.rank(1), ["D-rank. I moved your name up this morning.", "Not many names move. Well done."]],
  ['p.cRank', 'pell', 70, Tk.rank(2), ["C-rank. I had to start you on a new page."]],
  ['p.shadowAsh', 'pell', 62, Tk.shadow('ashfang'), ["That thing by the Low Gate.", "I didn't know what to write for it, so I just put down that it's yours."]],
  ['p.rourke', 'pell', 55, Tk.kill('rourke'), ["You passed the Hollow Street exam.", "A lot of people don't. Congratulations."]],
  ['p.bell', 'pell', 50, Tk.kill('bell'), ["The Drowned Chapel used to keep its own records, apparently.", "Water got to them. Shame. I'd have liked to read them."]],
  ['p.matron', 'pell', 48, Tk.kill('matron'), ["Silk Hollow. Three parties went in before you and didn't come back.", "I've moved their names to the other book."]],
  ['p.vael', 'pell', 50, Tk.kill('vael'), ["The Hall of Broken Oaths.", "There's an old entry with that name next to it, crossed out. No idea why."]],
  ['p.thole', 'pell', 50, Tk.kill('thole'), ["The Long Stair's listed as a watch post.", "Nobody's been posted there in years. I've marked it cleared."]],
  ['p.eschar', 'pell', 55, Tk.kill('eschar'), ["The Last Field. We don't send many people there.", "Even fewer come back. Glad you did."]],
  ['p.chiyo', 'pell', 48, Tk.kill('chiyo'), ["The Unswept Garden. Someone must have looked after it once.", "I can't find their name in any of my books."]],
  ['p.serpent', 'pell', 48, Tk.kill('serpent'), ["The Drowned Grove.", "I don't have an entry for whatever lived there. I'll start one. How do you spell it?"]],
  ['p.twins', 'pell', 48, Tk.kill('twins'), ["The Gallows Yard. Two of them, you said?", "Brothers, I'd guess. One to hold the rope and one to swing."]],
  ['p.shadowVael', 'pell', 46, Tk.shadow('vael'), ["The knight with you doesn't bow to anyone here.", "He did nod at the roll on his way past, though. I'd rather not think about that."]],
  ['p.demon', 'pell', 48, Tk.kill('demon'), ["The Moon Hall. The last C-rank gate on my list.", "I'll have to start a new page after this one."]],
  ['p.shadowVorn', 'pell', 46, Tk.shadow('vorn'), ["Your tall one stands in the corner where the lamp doesn't reach.", "Every time I look over, he's a little closer to the door."]],
  ['p.shadowTwin', 'pell', 46, c => c.s.shadows.some(x => x.type === 'twinHale' || x.type === 'twinHollow'), ["Your new shadow keeps a cut length of rope.", "I won't ask where the rest of it went."]],
  ['p.grudge', 'pell', 44, c => Object.values(c.s.grudge || {}).some(n => n > 0), ["One of the things you killed didn't rise for you.", "I've left the line blank. You can go back for it."]],
  ['p.red', 'pell', 42, Tk.red, ["A red gate. I write those in red ink.", "I haven't had to do that often."]],
  ['p.shadows', 'pell', 30, Tk.shadows(6), ["You keep coming back with more of them.", "I've stopped trying to count them at the door."]],
  ['p.died', 'pell', 24, Tk.diedAny, ["You made it back. Good.", "I hate crossing names out."]],
  ['p.i1', 'pell', 0, 'idle', ["Mind the ink. It's the last bottle until the cart comes."]],
  ['p.i2', 'pell', 0, 'idle', ["The lanterns are for parties that never came back.", "If you find any of them, I'll light one."]],
  ['p.i3', 'pell', 0, 'idle', ["Every gate gets its own page. Some of them are getting full."]],
  ['p.i4', 'pell', 0, 'idle', ["Your rank's just a line in a book.", "Still, it's your line. Keep moving it up."]],

  // ---------------------------------------------------------------- Brannoch, the yard master
  ['b.first', 'brannoch', 100, Tk.first, ["Another one from the Kennel.", "Stand up straight. We'll see if you're worth teaching."]],
  ['b.diedAsh', 'brannoch', 80, Tk.died('ashfang'), ["You went in fast and came out faster.", "Sit down a minute. Go back when your hands stop shaking."]],
  ['b.diedBell', 'brannoch', 80, Tk.died('bell'), ["The Warden doesn't chase you. It waits.", "Stop running at it. Let it come to you."]],
  ['b.diedVael', 'brannoch', 80, Tk.died('vael'), ["You fought him like he was a wolf.", "He isn't. He's a man who's done this longer than you've been alive."]],
  ['b.diedThole', 'brannoch', 80, Tk.died('thole'), ["Long way down, long way back up.", "Rest your legs, then try again."]],
  // (the yard: once, after his first death; when he has been in the ring; and when all six drills are done: world/yard.js)
  ['b.yard', 'brannoch', 66, Tk.diedAny, ["There's a ring out front with a post and a slate.", "Nothing in there can kill you. Use it."]],
  ['b.drills', 'brannoch', 45, c => (c.s.yard || 0) > 0, ["The slate by the ring has six drills on it.", "Do them or don't. Up to you."]],
  ['b.allDrills', 'brannoch', 90, c => drillsDone(c.s) >= DRILLS.length, ["All six. Nobody's done that since I put the post in.", "I'll carve your name on it. Small, mind."]],
  ['b.diedAny', 'brannoch', 64, Tk.diedAny, ["Something put you down.", "Happens. Work out what you did wrong and go again."]],
  ['b.ash', 'brannoch', 58, Tk.kill('ashfang'), ["The alpha. Took me four tries, at your age.", "Took me three more to stop telling people about it."]],
  ['b.dRank', 'brannoch', 52, Tk.rank(1), ["D-rank. The things in these gates have fought hunters before.", "They'll expect the obvious. Don't give it to them."]],
  ['b.rourke', 'brannoch', 54, Tk.kill('rourke'), ["You passed the Hollow Street.", "Never liked that exam. Someone with a gun wants you far away, so get close."]],
  ['b.vael', 'brannoch', 56, Tk.kill('vael'), ["Vael.", "I knew a knight like that once. I hope he went quicker."]],
  ['b.thole', 'brannoch', 50, Tk.kill('thole'), ["You look like that stair got to you.", "That's fine. It'll make you careful."]],
  ['b.eschar', 'brannoch', 56, Tk.kill('eschar'), ["C-rank. The Last Field.", "I got as far as the edge of that field once and turned back. You went in."]],
  ['b.grudge', 'brannoch', 46, c => Object.values(c.s.grudge || {}).some(n => n > 0), ["One of them wouldn't kneel to you.", "Happens with the proud ones. Beat it cleaner next time."]],
  ['b.red', 'brannoch', 48, Tk.red, ["A red gate. Same place, but meaner.", "It's learned from last time. Hope you have too."]],
  ['b.gloam', 'brannoch', 40, Tk.job('gloam'), ["A sword and the dark. Simple.", "Good. Simple holds up."]],
  ['b.mourn', 'brannoch', 40, Tk.job('mourn'), ["A scythe. Long reach, long recovery.", "Don't swing it at anything you aren't sure of."]],
  ['b.shadows', 'brannoch', 34, Tk.shadows(4), ["Your shadows stand in ranks like soldiers.", "Someone should drill them properly. Maybe me."]],
  ['b.i1', 'brannoch', 0, 'idle', ["I went through that gate forty-one times.", "After that my knees decided I was done."]],
  ['b.i2', 'brannoch', 0, 'idle', ["That post has taken hits from better than you.", "Not many better. A few."]],
  ['b.i3', 'brannoch', 0, 'idle', ["Dodge late. Not slow, late. Learn the difference."]],
  ['b.i4', 'brannoch', 0, 'idle', ["Hm.", "You're standing better than you did."]],

  // ---------------------------------------------------------------- Quill, another hunter
  ['q.first', 'quill', 100, Tk.first, ["Same week, same rank, same terrible gate.", "I got out with a cut on my arm. What did you get?"]],
  ['q.ash', 'quill', 60, Tk.kill('ashfang'), ["You brought the alpha back with you.", "...I'm not jealous. I'm going back in tonight, that's all."]],
  ['q.shadowAsh', 'quill', 56, Tk.shadow('ashfang'), ["Does it follow you everywhere?", "...Can I touch it? No. Forget I asked."]],
  ['q.shadowTwin', 'quill', 50, c => c.s.shadows.some(x => x.type === 'twinHale' || x.type === 'twinHollow'), ["Is that one of the brothers from the yard?", "He's quieter than I expected. Than both of them were, I mean."]],
  ['q.dRank', 'quill', 58, Tk.rank(1), ["D-rank. Congratulations.", "I took the exam last month. I'm taking it again next week. Don't ask."]],
  ['q.cRank', 'quill', 58, Tk.rank(2), ["C-rank.", "People at the other gatehouses are starting to talk about you. Not all of it's nice, but still."]],
  ['q.bell', 'quill', 48, Tk.kill('bell'), ["The Chapel. I couldn't even find the way in.", "Don't tell me. I want to find it myself."]],
  ['q.matron', 'quill', 48, Tk.kill('matron'), ["Silk Hollow. I hate spiders.", "Don't look at me like that. Everyone hates spiders."]],
  ['q.vael', 'quill', 50, Tk.kill('vael'), ["Vael. I stood outside that hall's door for an hour once.", "Then I went home. You actually went in."]],
  ['q.chiyo', 'quill', 50, Tk.kill('chiyo'), ["They say she was faster than anyone in the gates.", "Was she faster than you? ...Don't answer that."]],
  ['q.serpent', 'quill', 48, Tk.kill('serpent'), ["The Drowned Grove.", "One day I'm going to come home with a story you haven't already got."]],
  ['q.demon', 'quill', 48, Tk.kill('demon'), ["They're saying you beat the swordsman in the Moon Hall.", "...I'm not going to ask how. I'm going to find out myself."]],
  ['q.shadowVorn', 'quill', 50, Tk.shadow('vorn'), ["The one with the wings looked at me and laughed.", "Not out loud. I could still tell."]],
  ['q.twins', 'quill', 48, Tk.kill('twins'), ["Two at once? You could have brought me.", "...I'd have taken the small one. Probably."]],
  ['q.gloam', 'quill', 44, Tk.job('gloam'), ["A sword. Boring.", "...It suits you."]],
  ['q.mourn', 'quill', 44, Tk.job('mourn'), ["A scythe? Who fights with a scythe?", "...Show me how sometime."]],
  ['q.red', 'quill', 44, Tk.red, ["You went back into a cleared gate and it was worse?", "And you went in anyway. Of course you did."]],
  ['q.died', 'quill', 30, Tk.diedAny, ["You look terrible.", "Here. It's water. Mostly water."]],
  ['q.shadows', 'quill', 28, Tk.shadows(6), ["How many of those do you have now?", "I've got a spear and a sash. Hardly fair."]],
  ['q.i1', 'quill', 0, 'idle', ["I'm only here for the table. Brannoch's cooking is better than mine."]],
  ['q.i2', 'quill', 0, 'idle', ["One day I'll beat you to a gate."]],
  ['q.i3', 'quill', 0, 'idle', ["Don't tell Pell I've been gone three days. He gets that look."]],
  ['q.i4', 'quill', 0, 'idle', ["You're staring at the gate again.", "Go on, then. I'll be here."]],
].map(([id, who, w, cond, lines]) => ({ id, who, w, idle: cond === 'idle', cond: cond === 'idle' ? null : cond, lines }));

const Talky = {
  done: {},          // this visit: who has already told him something new
  turn: {},          // whose idle line is next

  ctx() { return { s: G.save, news: Home.news, homes: G.save.homes || 1 }; },
  said(id) { return !!(G.save.said && G.save.said[id]); },
  // The new thing someone has to say, if they've not said one this visit
  fresh(who) {
    if (this.done[who]) return null;
    const c = this.ctx();
    return TALK.filter(t => t.who === who && !t.idle && !this.said(t.id) && t.cond(c)).sort((a, b) => b.w - a.w)[0] || null;
  },
  // What they say now: the new thing, or their next idle line
  pick(who) {
    const f = this.fresh(who);
    if (f) { this.done[who] = true; (G.save.said || (G.save.said = {}))[f.id] = 1; writeSave(); return f.lines; }
    const idle = TALK.filter(t => t.who === who && t.idle), k = (this.turn[who] = ((this.turn[who] ?? Math.floor(Math.random() * idle.length)) + 1) % idle.length);
    return idle[k].lines;
  },
};
