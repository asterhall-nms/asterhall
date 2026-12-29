<img src="icone/icone.svg" width="96" alt="">

# Asterhall

**Le lanceur des Stargiciels, nos outils pour No Man's Sky**

[English](README.md) | **Français**

Installe, ouvre et mets à jour tous nos outils depuis une seule fenêtre.

![L'accueil d'Asterhall](docs/accueil.webp)

**[Télécharger la dernière version](https://github.com/asterhall-nms/asterhall/releases/latest)** (Windows, gratuit, sans installation)

## Ce qu'il fait

- **Il réunit les trois outils.** [Starwright](https://github.com/asterhall-nms/starwright) modifie ta partie, [Startuner](https://github.com/asterhall-nms/startuner) règle tes mods, [Stardex](https://github.com/asterhall-nms/stardex) explique le jeu. Installe seulement ceux qui te servent.
- **Il les tient à jour.** Le bouton *Actualiser* relit ce qui est installé et cherche les nouvelles versions. Chaque téléchargement est contrôlé avant d'être mis en place, et rien ne change en cas de problème.
- **Il te ressemble.** Ton avatar a la tête de ton personnage en jeu et le suit quand tu changes de tenue, ou choisis l'une des 24 autres. Ton pseudo est celui de Steam, celui que tu écris, ou un nom inventé.
- **Il pose nos petits mods** dans le jeu en un clic. Un mod installé à la main ou avec Vortex n'est jamais touché.
- **Il se règle à ton goût** : cinq jeux de couleurs, clair ou sombre, textures et mouvements.

![Le profil](docs/profil.webp)

Asterhall lit ta dernière sauvegarde pour dessiner ton avatar, et n'y écrit jamais. Ton profil reste sur ton PC. Il est facultatif : chaque outil marche aussi sans lui.

## Pour commencer

1. Télécharge `Asterhall.zip` et décompresse-le où tu veux.
2. Ouvre `Asterhall.exe`. Si Windows affiche un avertissement, choisis « Informations complémentaires », puis « Exécuter quand même » : le programme n'est pas signé.
3. Tu as déjà un de nos outils ? Ouvre-le une fois, puis clique sur *Actualiser*.

## Vérifier ton téléchargement

Les versions publiées après la 1.0.0 portent une **attestation GitHub**. C'est une preuve d'origine : elle montre que GitHub a fabriqué le fichier à partir du code de cette page, et que personne ne l'a modifié depuis. Elle ne dit pas que le programme est sans défaut ni sans danger : pour en juger, le code est ici, ouvert à la lecture.

C'est facultatif. Pour vérifier, installe [GitHub CLI](https://cli.github.com), un outil gratuit de GitHub, et connecte-toi avec `gh auth login`. Puis ouvre un terminal dans le dossier du téléchargement et tape :

```
gh attestation verify Asterhall.zip --repo asterhall-nms/asterhall
```

Si le fichier est bien celui d'origine, la commande affiche `Verification succeeded!`. La même commande marche avec `Asterhall.exe`, le programme contenu dans l'archive. Toutes les attestations sont aussi [listées sur GitHub](https://github.com/asterhall-nms/asterhall/attestations).

## Bon à savoir

- L'avatar tiré de ta partie marche avec la version Steam du jeu. Avec le Game Pass, choisis une tête dans la sélection.
- Les outils installés par Asterhall sont dans `%LOCALAPPDATA%\Programs\Asterhall`. Le menu « … » de chaque outil permet de le retirer. Tes sauvegardes et tes réglages restent.
- Les mods marqués « En essai » n'ont pas encore été entièrement vérifiés en jeu.

Tu crées un outil pour No Man's Sky ? Il peut afficher le même pseudo et le même avatar : voir [le format du profil](docs/PROFIL.md).

## Licence

Tu peux utiliser, étudier, modifier et partager Asterhall pour tout usage non commercial, sous la licence [PolyForm Noncommercial 1.0.0](LICENSE). Vendre Asterhall, ou un programme qui en est tiré, n'est pas permis. La version 1.0.0 garde sa licence, l'AGPL 3.

Cette licence ne couvre pas ce qui appartient à d'autres : le contenu de No Man's Sky et les éléments cités dans [LICENCES-TIERS.md](LICENCES-TIERS.md).

Projet non officiel. No Man's Sky, ses images et ses modèles 3D appartiennent à Hello Games, qui n'est pas lié à ce projet.
