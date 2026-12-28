# The shared profile / Le profil partagé

**English.** Asterhall keeps the player's nickname and avatar in `%LOCALAPPDATA%\NMS Tools`. Any tool may read them. Only Asterhall writes `profil.json` and `avatar.png`. These names will not change.

**Français.** Asterhall range le pseudo et l'avatar du joueur dans `%LOCALAPPDATA%\NMS Tools`. Tout outil peut les lire. Asterhall est le seul à écrire `profil.json` et `avatar.png`. Ces noms ne changeront pas.

## `profil.json`

UTF-8. The file may be missing: show nothing then. / Le fichier peut manquer : dans ce cas, ne rien afficher.

| Name / Nom | Value / Valeur |
|---|---|
| `format` | `1`. Ignore the file if the number is higher. / Ignorer le fichier si le nombre est plus grand. |
| `pseudo` | Nickname, 32 characters at most. Any character: escape it before display. / Pseudo, 32 caractères au plus. Tout caractère est possible : l'échapper avant de l'afficher. |
| `origine` | `steam`, `hasard` (random) or / ou `choisi` (typed) |
| `avatar` | `personnage` (in-game character), `starwright`, or a head from the selection / ou une tête de la sélection |
| `suivre` | `true`: the avatar follows the character in game / l'avatar suit le personnage en jeu |
| `fond` | Background colour, `#rrggbb` / Couleur du fond |
| `version` | Grows each time `avatar.png` changes / Augmente chaque fois que `avatar.png` change |
| `modifie` | Date, ISO 8601 |

## `avatar.png`

512 × 512, background included, ready to display in a square or a circle. / 512 × 512, avec son fond, à afficher dans un carré ou un cercle.

## `launcher.txt`

Full path of `Asterhall.exe`. `Asterhall.exe --page profil` opens the profile, or brings the open window to the front. Pages: `accueil`, `mods`, `profil`, `reglages`. / Chemin complet d'`Asterhall.exe`. `Asterhall.exe --page profil` ouvre le profil, ou ramène devant la fenêtre déjà ouverte.

## `avatar-propose.json`

A tool can offer an avatar: write the file next to it under another name, then rename it. Asterhall takes it, draws it and deletes it. / Un outil peut proposer un avatar : écrire le fichier à côté sous un autre nom, puis le renommer. Asterhall le prend, le dessine et l'efface.

```json
{"format": 1, "de": "Starwright", "apparence": {"g": ["GEK", "GEK_HEAD_2"], "t": {}, "c": {"Paint Primary": [0.8, 0.2, 0.1]}, "o": {}, "s": 1}}
```

`apparence` uses the game's own names: `g` parts, `t` textures by group, `c` colours by palette, `o` body shapes from 0 to 1, `s` height. / `apparence` reprend les noms du jeu : `g` pièces, `t` motifs par groupe, `c` couleurs par palette, `o` formes de 0 à 1, `s` taille.
