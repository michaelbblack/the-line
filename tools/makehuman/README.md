# Yousef: a face for close quarters

`build.py` makes one invented man, the protocol officer before the Governor's House, twice: for close by and for far off.

    python3 build.py --mh <makehuman/data> --rocketbox <clone of microsoft-rocketbox> [--out folder] [--debug folder]

Needs Python 3, numpy and Pillow; takes about a minute and always gives the same files. `--mh` is the `data` folder of MakeHuman 1.2 or later (Debian: package `makehuman-data`). Neither source is kept in this repository, only the result.

| file | triangles | for |
|---|---|---|
| `assets/people/Yousef.glb` | 91 k, of it head 33 k | nearer than about 7 m, one at a time |
| `assets/people/Yousef_far.glb` | 8.3 k, three sheets of 512 | everywhere else; same parts and sheets as the crowd's figures |

The library's thobe is open over the shoulders, where its own cloth hides it; `yoke` in `build.py` closes it and carries the collar round the neck.
The light in his eyes is not painted: host-figure.js adds it.

The far man is thinned from the near one and painted from the same sheets, so he stays himself when they change places.

**Parts of the near one.** `host_head`, `host_hair` (beard, brows, lashes: cards, drawn with BLEND, should cast no shadow), `host_mouth` (teeth, tongue), `host_eyes`, `host_ghutra`, `host_agal`, `host_body`. All hang on the crowd's 80 bones, so `assets/people/anims.glb` moves him. Head: `Bip01 Neck`, `Bip01 Head`. Eyes: `Bip01 LEye`, `Bip01 REye`; here these two bones stand in the middle of his own eyeballs, so turning them turns the eye.

**Expressions.** `host_head`, `host_hair` and `host_mouth` have the same 20 morph targets in the same order; set all three together:
blinkLeft, blinkRight, squint, wide, browInnerUp, browOuterUp, browDown, smile, smirk, lipsClosed, jawOpen, viseme_aa, viseme_E, viseme_I, viseme_O, viseme_U, viseme_PP, viseme_FF, viseme_TH, viseme_SS.
He looks best between .3 and .7. Keep both brow-raisers together under about 1.2 in sum, or the forehead touches the cloth. The far one has none.

**Who does what.** `build.py` who he is (shares of MakeHuman's targets) and what his face can do (mixes of its face pose units); `man.py` reads MakeHuman's data; `paintskin.py` paints skin and hair; `near.py` cloth, eyes, mouth, cards, file; `far.py` the thinning; `mesh.py` geometry and GLB.

**Rights.** This is not MakeHuman itself but the same sums done on its data: base mesh, targets, face pose units, rig weights, teeth, tongue, lashes. MakeHuman's own LICENSE.md (github.com/makehumancommunity/makehuman) releases its assets as CC0 1.0 and names them: base mesh and proxies, targets and modifiers, textures, clothes, poses and expressions. Debian's package notes, which list the data under other terms, describe an older state. The program itself is AGPL-3; none of its code is used here. No MakeHuman source file is in this repository.
