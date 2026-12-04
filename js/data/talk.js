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
  wearsAny: c => ['ashfang', 'bell', 'matron', 'vael', 'thole', 'chiyo', 'serpent'].some(b => wornFrom(c.s, b)),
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
  ['d.first', 'dagny', 100, Tk.first, ["You're the one who came back from the Kennel alone?", "Put whatever you dragged out on the bench. I'll tell you if it's worth the coal."]],
  ['d.ash', 'dagny', 60, Tk.kill('ashfang'), ["That's a fang off the alpha. Don't sell it.", "Bring me two more like it and I'll make you something that bites back."]],
  ['d.wear', 'dagny', 55, Tk.wearsAny, ["It sits right on you. Took me three nights.", "Don't scratch it on the first day."]],
  ['d.bell', 'dagny', 50, Tk.kill('bell'), ["Drowned bronze. Green all through.", "Bells are the hardest thing to cast. Whoever made that one meant it to ring for a long time."]],
  ['d.matron', 'dagny', 50, Tk.kill('matron'), ["Silk that doesn't burn. I tried.", "I'll find a use for it. I always do."]],
  ['d.vael', 'dagny', 50, Tk.kill('vael'), ["That plate was made by someone who knew the trade.", "Better than me, maybe. Don't tell anyone I said so."]],
  ['d.thole', 'dagny', 48, Tk.kill('thole'), ["You've been down the Long Stair.", "Your boots are worn through at the toe. Leave them by the door. I'll see to them."]],
  ['d.chiyo', 'dagny', 48, Tk.kill('chiyo'), ["A blade like that doesn't come out of a gate by accident.", "Somebody folded that steel a thousand times. I'd give a year to watch them do it."]],
  ['d.serpent', 'dagny', 48, Tk.kill('serpent'), ["You smell of mud and old water.", "Whatever you killed down there, it left you scales. They take an edge."]],
  ['d.wearAsh', 'dagny', 40, Tk.wears('ashfang'), ["The tooth's holding up. Good.", "If it ever chips, bring it here before you try anything clever."]],
  ['d.wearBell', 'dagny', 40, Tk.wears('bell'), ["You ring when you walk now.", "That's the bronze. It wants to be a bell again. Don't let it."]],
  ['d.gloam', 'dagny', 38, Tk.job('gloam'), ["Gloamblade, then. A sword's a sword.", "Keep it oiled and keep it out of stone and you'll be fine."]],
  ['d.mourn', 'dagny', 38, Tk.job('mourn'), ["A scythe. I haven't made one since my mother's farm.", "Swing it like you mean it. They don't forgive half a stroke."]],
  ['d.dRank', 'dagny', 30, Tk.rank(1), ["D-rank. Pell was smug about it all morning.", "I wasn't. I knew you'd come back."]],
  ['d.shadowAsh', 'dagny', 34, Tk.shadow('ashfang'), ["Your wolf won't come near the fire.", "Smart animal. Smarter than most of the hunters I shoe."]],
  ['d.died', 'dagny', 26, Tk.diedAny, ["Your gear's dented. You're dented.", "One of those I can fix."]],
  ['d.salt', 'dagny', 20, Tk.level(5), ["You carry salt like it's nothing.", "It's the only thing that keeps the gate's iron from rotting. Bring me all you can spare."]],
  ['d.i1', 'dagny', 0, 'idle', ["Mind the anvil. It's older than both of us."]],
  ['d.i2', 'dagny', 0, 'idle', ["Coal's low. It's always low."]],
  ['d.i3', 'dagny', 0, 'idle', ["If you're not bringing me something, you're standing in my light."]],
  ['d.i4', 'dagny', 0, 'idle', ["Every hunter thinks their blade is special.", "Yours actually might be. Don't let it go to your head."]],

  // ---------------------------------------------------------------- Pell, the registrar
  ['p.first', 'pell', 100, Tk.first, ["Name? ...", "It's already on the roll. E-rank. The lowest line on the page, but it's on the page."]],
  ['p.ash', 'pell', 60, Tk.kill('ashfang'), ["The Ashen Kennel. Cleared.", "I've written that line for other hunters. Never one who went in alone."]],
  ['p.dRank', 'pell', 70, Tk.rank(1), ["D-rank. I moved your name up a line this morning.", "You'd be surprised how few names move."]],
  ['p.cRank', 'pell', 70, Tk.rank(2), ["C-rank. I had to start a new page.", "The old one was full of names that stopped."]],
  ['p.shadowAsh', 'pell', 62, Tk.shadow('ashfang'), ["That thing by the Low Gate.", "I'm not going to write down what it is. I'm going to write down that it's yours."]],
  ['p.rourke', 'pell', 55, Tk.kill('rourke'), ["The Hollow Street. That exam has a reputation.", "It's mostly made of people who didn't pass it."]],
  ['p.bell', 'pell', 50, Tk.kill('bell'), ["The Drowned Chapel kept a register too, you know.", "Water got into it. I'd have liked to read it."]],
  ['p.matron', 'pell', 48, Tk.kill('matron'), ["Silk Hollow. Three parties went in before you.", "I've moved their names to the other book."]],
  ['p.vael', 'pell', 50, Tk.kill('vael'), ["The Hall of Broken Oaths.", "There's an old entry in the roll with that name beside it. Struck through. I never knew why."]],
  ['p.thole', 'pell', 50, Tk.kill('thole'), ["The Long Stair is in the roll as a watch post.", "It was manned once. I've marked it relieved."]],
  ['p.eschar', 'pell', 55, Tk.kill('eschar'), ["The Last Field. They don't send many there.", "They send fewer back."]],
  ['p.chiyo', 'pell', 48, Tk.kill('chiyo'), ["The Unswept Garden. Somebody kept it once.", "There's no name for them in any book I have."]],
  ['p.serpent', 'pell', 48, Tk.kill('serpent'), ["The Drowned Grove.", "I've no entry for what lived there. I'll start one. Spell it for me."]],
  ['p.shadowVael', 'pell', 46, Tk.shadow('vael'), ["The knight by your side. He bows to nobody here.", "He nodded at the roll as he passed. I'm choosing not to think about it."]],
  ['p.grudge', 'pell', 44, c => Object.values(c.s.grudge || {}).some(n => n > 0), ["Something you killed didn't get up for you.", "I've left a space in the column. Spaces get filled."]],
  ['p.red', 'pell', 42, Tk.red, ["A red gate. I write those in red ink.", "I've written very few."]],
  ['p.shadows', 'pell', 30, Tk.shadows(6), ["You came in with more of them than you went out with.", "I've stopped counting at the door. I count at the desk."]],
  ['p.died', 'pell', 24, Tk.diedAny, ["You came back. That goes in the roll too.", "It's the most common entry, and the best one."]],
  ['p.i1', 'pell', 0, 'idle', ["Mind the ink. It's the last bottle until the cart comes."]],
  ['p.i2', 'pell', 0, 'idle', ["The lanterns are for parties that never came back.", "If you find one of them, I'll light one."]],
  ['p.i3', 'pell', 0, 'idle', ["Every gate has a page. Most pages end in the middle."]],
  ['p.i4', 'pell', 0, 'idle', ["Your rank is a line in a book.", "That isn't nothing. Lines in books outlast everyone who writes them."]],

  // ---------------------------------------------------------------- Brannoch, the yard master
  ['b.first', 'brannoch', 100, Tk.first, ["Another one from the Kennel.", "Stand up straight. You'll find out soon enough if you're worth teaching."]],
  ['b.diedAsh', 'brannoch', 80, Tk.died('ashfang'), ["You went in fast and came out faster.", "Sit a minute. The gate will still be there when your hands stop shaking."]],
  ['b.diedBell', 'brannoch', 80, Tk.died('bell'), ["The Warden doesn't chase. It waits.", "Stop going to it. Make it come to you."]],
  ['b.diedVael', 'brannoch', 80, Tk.died('vael'), ["You fought him like he was a wolf.", "He isn't. He's a man who's done this longer than you've been alive."]],
  ['b.diedThole', 'brannoch', 80, Tk.died('thole'), ["Long way down, long way back.", "Rest your legs. Then go down again."]],
  // (the yard: once, after his first death; when he has been in the ring; and when all six drills are done: world/yard.js)
  ['b.yard', 'brannoch', 66, Tk.diedAny, ["There's a ring out front. Sand, a post, a slate.", "Nothing in it can kill you. That's what it's for."]],
  ['b.drills', 'brannoch', 45, c => (c.s.yard || 0) > 0, ["The slate by the ring has six drills on it.", "Do them or don't. The post doesn't care either way."]],
  ['b.allDrills', 'brannoch', 90, c => drillsDone(c.s) >= DRILLS.length, ["All six. Nobody's done all six since I put that post in.", "I'll cut your name in it. Small. Somewhere you won't see it."]],
  ['b.diedAny', 'brannoch', 64, Tk.diedAny,["Something put you on the floor.", "Good. Now you know what the floor feels like. Don't get used to it."]],
  ['b.ash', 'brannoch', 58, Tk.kill('ashfang'), ["The alpha. Took me four tries, at your age.", "Took me three more to stop telling people about it."]],
  ['b.dRank', 'brannoch', 52, Tk.rank(1), ["D-rank. You'll meet things now that have met hunters before.", "They'll know what you're going to do. Do something else."]],
  ['b.rourke', 'brannoch', 54, Tk.kill('rourke'), ["You passed the Hollow Street.", "Never liked that exam. A man with a gun is a man who doesn't want to get close. So get close."]],
  ['b.vael', 'brannoch', 56, Tk.kill('vael'), ["Vael.", "I knew a knight like that once. I'd like to think he went quicker."]],
  ['b.thole', 'brannoch', 50, Tk.kill('thole'), ["You look like you've seen something you didn't like on that stair.", "Keep it. It'll make you careful."]],
  ['b.eschar', 'brannoch', 56, Tk.kill('eschar'), ["C-rank. The Last Field.", "I stood on the edge of that field once. I didn't go in. You did."]],
  ['b.grudge', 'brannoch', 46, c => Object.values(c.s.grudge || {}).some(n => n > 0), ["One of them wouldn't kneel to you.", "The proud ones never do the first time. Beat it cleaner."]],
  ['b.red', 'brannoch', 48, Tk.red, ["A red gate. Same place, angrier.", "Now you know the gate can learn. So can you."]],
  ['b.gloam', 'brannoch', 40, Tk.job('gloam'), ["A sword and the dark. Simple.", "Simple's good. Simple doesn't break."]],
  ['b.mourn', 'brannoch', 40, Tk.job('mourn'), ["A scythe. Long reach, long recovery.", "Don't swing it at anything you aren't sure of."]],
  ['b.shadows', 'brannoch', 34, Tk.shadows(4), ["Your shadows stand like soldiers.", "Who taught them that? Not me. Not yet."]],
  ['b.i1', 'brannoch', 0, 'idle', ["I went through that gate forty-one times.", "The forty-second I watched from here. Somebody has to."]],
  ['b.i2', 'brannoch', 0, 'idle', ["That post has been hit by better than you.", "Not many better. A few."]],
  ['b.i3', 'brannoch', 0, 'idle', ["Dodge late. Late, not slow. There's a difference and it'll keep you alive."]],
  ['b.i4', 'brannoch', 0, 'idle', ["Hm.", "You're standing better than you did."]],

  // ---------------------------------------------------------------- Quill, another hunter
  ['q.first', 'quill', 100, Tk.first, ["Same week, same rank, same terrible gate.", "I got out with a cut on my arm. What did you get?"]],
  ['q.ash', 'quill', 60, Tk.kill('ashfang'), ["You brought the alpha back with you.", "...I'm not jealous. I'm going back in tonight, that's all."]],
  ['q.shadowAsh', 'quill', 56, Tk.shadow('ashfang'), ["Does it follow you everywhere?", "...Can I touch it? No. Forget I asked."]],
  ['q.dRank', 'quill', 58, Tk.rank(1), ["D-rank. Congratulations.", "I took the exam last month. I'm taking it again next week. Don't ask."]],
  ['q.cRank', 'quill', 58, Tk.rank(2), ["C-rank.", "You know people are starting to say your name at the other gatehouses? Badly. But they're saying it."]],
  ['q.bell', 'quill', 48, Tk.kill('bell'), ["The Chapel. I couldn't even find the way in.", "Don't tell me. I want to find it myself."]],
  ['q.matron', 'quill', 48, Tk.kill('matron'), ["Silk Hollow. I hate spiders.", "Don't look at me like that. Everyone hates spiders."]],
  ['q.vael', 'quill', 50, Tk.kill('vael'), ["Vael. I watched the hall's door for an hour once.", "Then I came home. You went in."]],
  ['q.chiyo', 'quill', 50, Tk.kill('chiyo'), ["They say she was faster than anyone in the gates.", "Was she faster than you? ...Don't answer that."]],
  ['q.serpent', 'quill', 48, Tk.kill('serpent'), ["The Drowned Grove.", "One day I'm going to come home with a story you haven't already got."]],
  ['q.gloam', 'quill', 44, Tk.job('gloam'), ["A sword. Boring.", "...It suits you."]],
  ['q.mourn', 'quill', 44, Tk.job('mourn'), ["A scythe? Who fights with a scythe?", "...Show me how sometime."]],
  ['q.red', 'quill', 44, Tk.red, ["You went back into a cleared gate and it was worse?", "And you went in anyway. Of course you did."]],
  ['q.died', 'quill', 30, Tk.diedAny, ["You look terrible.", "Here. It's water. Mostly water."]],
  ['q.shadows', 'quill', 28, Tk.shadows(6), ["How many of them do you have now?", "I've got a spear and a sash. Fair's fair, I suppose."]],
  ['q.i1', 'quill', 0, 'idle', ["I'm only here for the table. Brannoch's cooking is better than mine."]],
  ['q.i2', 'quill', 0, 'idle', ["One day I'll beat you to a gate."]],
  ['q.i3', 'quill', 0, 'idle', ["Don't tell Pell I've been gone three days. He gets that look."]],
  ['q.i4', 'quill', 0, 'idle', ["You're doing that thing where you stare at the gate.", "Go on, then. I'll still be here. Probably."]],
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
