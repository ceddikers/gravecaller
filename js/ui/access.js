'use strict';
// ACCESSIBILITY (plan 21, build 8h): an options page of its own, and what its two new settings do.
//  - TEXT SIZE: large makes tips, notes and the words that come up under the mouse a quarter bigger.
//  - ASSIST: less damage taken (100%, 75% or 50%), and wider windows for a perfect dodge and a counter (half as long
//    again). Assist never changes what a fight pays. A fight fought with any of it on shows ASSIST under its grade.

const ASSIST = { win: 1.5 };
const textK = () => (G.settings.textSize === 'large' ? 1.25 : 1);
const assistDmg = () => (G.settings.assistDmg || 100) / 100;
const assistWin = () => (G.settings.assistWin === 'on' ? ASSIST.win : 1);
const assistOn = () => assistDmg() < 1 || assistWin() > 1;

{
  // what reaches him, less by the assist (and the fight remembers it was on)
  const hit0 = Player.prototype.takeHit;
  Player.prototype.takeHit = function (dmg, src, opts) {
    if (assistOn() && G.run && G.state === 'run') G.run.assist = 1;
    return hit0.call(this, typeof dmg === 'number' ? dmg * assistDmg() : dmg, src, opts);
  };
  // a perfect dodge's window, wider with the assist
  const perfect0 = Player.prototype.memPerfectK;
  Player.prototype.memPerfectK = function () { return perfect0.call(this) * assistWin(); };
}
