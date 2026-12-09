'use strict';
// How many times he has used each skill (plan 21 build 8d): a skill's two versions show at the Seat only after
// VER_USES uses of it (data/talents.js socketHidden), so the Skills tree grows with what he really uses.
// Loaded after every file that changes useSkill, so a use is counted once whichever of them runs it.
{
  const P = Player.prototype, use0 = P.useSkill;
  P.useSkill = function (slot, moving) {
    const s = G.save, id = s && s.loadout[slot], cd = id ? this.cd[id] || 0 : 0, mp = this.mp, n = this.shadeN;
    const r = use0.call(this, slot, moving);
    if (!id || !SKILLS[id] || ((this.cd[id] || 0) <= cd && this.mp >= mp && this.shadeN === n)) return r;   // (nothing happened)
    const used = s.used || (s.used = {});
    used[id] = (used[id] || 0) + 1;
    if (used[id] === VER_USES && !s.usedOld && MUTS[id] && SOCKETS[id] && !s.talents[SOCKETS[id]] && Shown.tree(s, 'skills')) {
      (s.verNew || (s.verNew = [])).push(id);
      FX.text(this.x, this.y - 70, `${SKILLS[id].name.toUpperCase()}: VERSIONS AT THE SEAT`, '#6ac8ff', 13, 140);
    }
    return r;
  };
}
