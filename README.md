<img src="icone/icone.svg" width="96" alt="">

# Asterhall

**The launcher for our No Man's Sky tools**

**English** | [Français](README.fr.md)

Install, open and update all our tools from a single window.

![Asterhall's home page](docs/accueil.webp)

**[Download the latest version](https://github.com/asterhall-nms/asterhall/releases/latest)** (Windows, free, nothing to install)

## What it does

- **It brings the three tools together.** [Starwright](https://github.com/asterhall-nms/starwright) edits your save, [Startuner](https://github.com/asterhall-nms/startuner) adjusts your mods, [Stardex](https://github.com/asterhall-nms/stardex) explains the game. Install only the ones you need.
- **It keeps them up to date.** The *Refresh* button checks what is installed and looks for new versions. Every download is checked before it is put in place, and nothing changes if something goes wrong.
- **It looks like you.** Your avatar wears your character's head and follows it when you change outfits, or pick one of 24 others. Your nickname is the one from Steam, one you type, or an invented name.
- **It adds our small mods** to the game in one click. A mod installed by hand or with Vortex is never touched.
- **It adapts to your taste**: five colour sets, light or dark, textures and motion.

![The profile](docs/profil.webp)

Asterhall reads your last save to draw your avatar, and never writes to it. Your profile stays on your PC. It is optional: every tool also works without it.

## Getting started

1. Download `Asterhall.zip` and unzip it wherever you like.
2. Open `Asterhall.exe`. If Windows shows a warning, choose "More info", then "Run anyway": the program is not signed.
3. Already have one of our tools? Open it once, then click *Refresh*.

## Check your download

Versions published after 1.0.0 carry a **GitHub attestation**. It is a proof of origin: it shows that GitHub built the file from the code on this page, and that nobody has changed it since. It doesn't say the program is free of flaws or danger: to judge that, the code is here for anyone to read.

This is optional. To check, install [GitHub CLI](https://cli.github.com), a free tool from GitHub, and sign in with `gh auth login`. Then open a terminal in your download folder and type:

```
gh attestation verify Asterhall.zip --repo asterhall-nms/asterhall
```

If the file is the original one, the command shows `Verification succeeded!`. The same command works with `Asterhall.exe`, the program inside the archive. All attestations are also [listed on GitHub](https://github.com/asterhall-nms/asterhall/attestations).

## Good to know

- The avatar taken from your save works with the Steam version of the game. On Game Pass, pick a head from the selection.
- Tools installed by Asterhall are in `%LOCALAPPDATA%\Programs\Asterhall`. The "…" menu of each tool lets you remove it. Your saves and settings stay.
- Mods marked as being tested have not been fully checked in game yet.

Making a tool for No Man's Sky? It can show the same nickname and avatar: see [the profile format](docs/PROFIL.md).

## License

Free to use, study, change and share for any noncommercial purpose, under the [PolyForm Noncommercial 1.0.0](LICENSE) license. Selling Asterhall, or a program made from it, is not allowed. Version 1.0.0 keeps its own license, the AGPL 3.

This license does not cover what belongs to others: the content of No Man's Sky, and the items listed in [LICENCES-TIERS.md](LICENCES-TIERS.md).

Unofficial project. No Man's Sky, its images and its 3D models belong to Hello Games, which is not affiliated with this project.
