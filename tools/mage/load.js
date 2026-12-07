// Loads the game's own scripts, which the Archmage's concept is built on (copied from tools/twins).
let thList = [
  'js/core/util.js',
  'js/core/audio.js',
  'js/space/ground.js',
  'js/core/camera.js',
  'js/fx/fx.js',
  'js/fx/marks.js',
  'js/data/data.js',
  'js/rig/biped.js',
  'js/rig/paint.js',
  'js/rig/quad.js',
  'js/pixel/pix.js',
  'js/pixel/lens.js',
  'js/pixel/light.js',
  'js/pixel/hunter-art.js',
  'js/pixel/hunter.js',
  'js/pixel/beasts.js',
  'js/pixel/rooms.js',
  'js/pixel/floor-art.js',
  'js/anim/player-poses.js',
  'js/combat/combat.js',
  'js/data/skills.js',
  'js/data/talents.js',
  'js/data/gear.js',
  'js/world/layouts.js',
  'js/world/dungeon-gen.js',
  'js/world/goals.js',
  'js/world/horde.js',
  'js/world/arena.js',
  'js/world/water.js',
  'js/world/web.js',
  'js/world/floor.js',
  'js/fx/crest.js',
  'js/enemies/wolf.js',
  'js/enemies/wolf-moves.js',
  'js/rig/mon.js',
  'js/pixel/sculpt.js',
  'js/monsters/chapel.js',
  'js/monsters/toller.js',
  'js/monsters/gallows.js',
  'js/monsters/silk.js',
  'js/monsters/weaver.js',
  'js/monsters/forge.js',
  'js/monsters/deeps.js',
  'js/monsters/oathsworn.js',
  'js/monsters/watch.js',
  'js/monsters/monster.js',
  'js/boss/framework.js',
  'js/boss/parts.js',
  'js/boss/ashfang.js',
  'js/boss/bell-model.js',
  'js/boss/vael-model.js',
  'js/boss/vael.js',
  'js/boss/bell.js',
  'js/boss/matron-model.js',
  'js/boss/matron.js',
  'js/boss/thole-rig.js',
  'js/boss/thole-model.js',
  'js/boss/thole-acts.js',
  'js/boss/thole-beam.js',
  'js/boss/thole-floor.js',
  'js/boss/thole-energy.js',
  'js/boss/thole-staged.js',
  'js/boss/thole.js',
  'js/boss/eschar-model.js',
  'js/boss/eschar-field.js',
  'js/boss/eschar-acts.js',
  'js/boss/eschar-fx.js',
  'js/boss/eschar-moves.js',
  'js/boss/eschar-staged.js',
  'js/boss/chiyo-cloth.js',
  'js/boss/chiyo-model.js',
  'js/boss/chiyo-acts.js',
  'js/boss/chiyo-moves.js',
  'js/boss/chiyo-fx.js',
  'js/boss/chiyo-body.js',
  'js/boss/chiyo-staged.js',
  'js/boss/chiyo-garden.js',
  'js/boss/gates.js',
  'js/boss/eschar.js',
  'js/boss/chiyo.js',
  'js/shadows/squad.js',
  'js/player/player.js',
  'js/player/kit.js',
  'js/player/talents.js',
  'js/player/gear.js',
  'js/pixel/gear-art.js',
  'js/player/grave.js',
  'js/boss/thole-shadow.js',
  'js/boss/chiyo-shadow.js',
  'js/shadows/bond.js',
  'js/boss/arise.js',
  'js/boss/exam.js',
  'js/ui/pixui.js',
  'js/ui/icons.js',
  'js/pixel/goal-art.js',
  'js/ui/ui.js',
  'js/ui/hub.js',
  'js/ui/forge.js',
  'js/ui/throne.js',
  'js/ui/title.js',
  'js/ui/bestiary.js',
  'js/game.js',
];
try {
  const r = new XMLHttpRequest(); r.open('GET', '../../index.html', false); r.send();
  const got = [...r.responseText.matchAll(/src="(js\/[^"?]+)/g)].map(m => m[1]);
  if (got.length > 20) thList = got;
} catch (e) { /* opened from a folder */ }
// (another session may be part-way through editing the talents; the viewer uses the last committed copy of them)
thList = thList.map(s => (s === 'js/data/talents.js' ? 'tools/mage/talents-head.js' : s));
// nothing here may ever write to the player's save
window.thWrites = 0;
Storage.prototype.setItem = Storage.prototype.removeItem = Storage.prototype.clear = function () { window.thWrites++; };
// Small servers turn some of them away when a page asks for this many at once. So each one is fetched by
// itself, and tried again if it fails. Opened from a folder, the browser loads them as usual.
function thLoad(list) {
  for (const s of list) {
    let code = null;
    for (let i = 0; i < 6 && code === null && location.protocol !== 'file:'; i++) {
      try { const r = new XMLHttpRequest(); r.open('GET', s + '?t=' + Date.now(), false); r.send(); if (r.status === 200) code = r.responseText; } catch (e) { /* turned away */ }
    }
    if (code === null) { document.write('<script src="' + s + '?t=' + Date.now() + '"><\/script>'); continue; }
    const el = document.createElement('script'); el.text = code + '\n//# sourceURL=' + s; document.head.append(el);
  }
}
thLoad(thList.map(s => '../../' + s));
