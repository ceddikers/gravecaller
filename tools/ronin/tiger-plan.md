# The spirit tiger, from zero

The old tiger was flat brush shapes. The new one is drawn the way the game's wolves are: a real four-legged
skeleton, a body sculpted out of rounded muscles that are lit and shaded, and fur put on strand by strand.
It keeps the ink-spirit look from the reference sheets in `ref/`.

## How it looks

- **Build:** a big cat, not a dog. Long and low with a deep chest and a heavy front end. The shoulders are higher
  than the hips. It has a thick neck, a short round head with a short broad muzzle, and small round ears set wide.
  Its paws are huge and its forearms are thick. Its tail is long and heavy, about as long as its body.
- **Colour (ink on paper):**
  - The coat is pale grey, shaded from soft grey on the shadow side to warm paper-white where the light hits.
  - The chest, belly, inner legs, paws, muzzle and cheek ruff are white.
  - Only the stripes, the tail rings, the ear backs, the eye rims and the outline are black ink.
  - The eye and mouth are vermilion.
- **Stripes:** painted on the body's surface, not stuck on top.
  - They wrap round the body, so they follow its shape as it turns, bends and gallops.
  - They start at the spine, run down the flanks, slant back as they go down, and taper to a point before the
    white belly.
  - Each stripe has its own length, and some fork.
  - They are closer together on the haunch, and there are short bars on the upper legs.
  - Black rings run round the tail, and there are the classic marks on the face (brow, cheeks and eye lines).
- **Fur:**
  - Short fur runs over all of the coat.
  - Longer strands are drawn one by one for the white cheek ruff that sweeps back, the chin, the fringe hanging under
    the belly, and tufts at the elbows.
  - The back half of the coat sheds ink: a few black wisps rise off its back and stream behind it.
- **Light:** the same as every monster in the game. Light comes from the upper left, with a soft gloss, dark creases
  where muscles overlap, and a dark outline round the whole shape. It's pixel art at the game's own size.

## How it moves

- It uses the wolves' rig, the four-legged skeleton with real foot placement, but with tiger proportions: a longer
  body, shorter and thicker legs, and a short neck. The gallop keeps its real footfall order, and the spine gathers
  and stretches.
- **Forming:** it comes out of the blade as ink. The head and front legs are solid first, and the back half is
  still a loose wash that fills in over 0.3 s.
- **Run:** low and fast. Every paw that lands leaves a blot of ink, and ink drops are thrown off its back.
- **Pounce:**
  1. It springs off its back legs.
  2. It stretches out flat with its front paws reaching and its mouth open.
  3. It lands in a rake. Its claws tear the floor, then it bursts into ink.
- **Every facing:** it is sculpted in depth, so it turns smoothly like the wolves (32 steps). I'll check it from
  all 8 directions.

## Files

- `rn-tiger.js` (new) holds the rig settings, the sculpting and the head.
- `rn-fx.js` drives the rig from the move and places the sprite. The old `rnTigerDraw` is removed.
