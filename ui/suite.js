/* Les outils de la suite et nos mods. Les rôles sont ceux du dossier commun : ils ne changent jamais.
   c = couleur des boutons, k = les deux faces du prisme, angle = de combien tourner le prisme pour amener cette face derrière le texte. */
const SUITE=[
 {role:'save-editor',nom:'Starwright',logo:'starwright',angle:-120,c:'#1b7a72',k:['#23a08c','#12695f'],motif:'coque',resume:()=>$t`Modifie ta partie sans risque : vaisseaux, inventaires, corvettes, personnage.`},
 {role:'mod-settings',nom:'Startuner',logo:'startuner',angle:120,c:'#33639f',k:['#4a86cb','#2a5790'],motif:'graduations',resume:()=>$t`Règle, active et ordonne tes mods, avec une explication pour chaque valeur.`},
 {role:'companion',nom:'Stardex',logo:'stardex',angle:0,c:'#7c4a8c',k:['#a86bb9','#6d4080'],motif:'rayons',resume:()=>$t`Comprends le jeu, nos mods et nos outils avec des guides à manipuler.`},
];
const outil=r=>SUITE.find(o=>o.role===r);
const MODS={
 'blocs-logiques':{nom:()=>'Asterhall Circuits',resume:()=>$t`Treize blocs électriques compacts pour tes bases : portes logiques, capteurs, minuterie et générateur infini. Une porte peut s’ouvrir toute seule à ton approche.`,note:()=>$t`Garde-le tant que tes bases utilisent ses blocs : sans lui, ils peuvent disparaître. Après l’installation, lance le jeu une fois, puis choisis « Charger en premier » pour ce mod dans Startuner.`,icone:'puzzle',guide:'wiki/blocs-logiques',essai:true},
 'chantiers-express':{nom:()=>$t`Chantiers Express`,resume:()=>$t`Les bâtiments des colonies se construisent et s’améliorent plus vite. Les coûts restent ceux du jeu.`,note:()=>'',icone:'building-community',guide:'wiki/chantiers-express',essai:true},
 'no-mans-bill':{nom:()=>'No Man’s Bill',resume:()=>$t`Choisis ce que chaque objet de ta base coûte en électricité. Au départ, la note est divisée par deux.`,note:()=>'',icone:'bolt',guide:'wiki/no-mans-bill'},
};
