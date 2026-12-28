/* Langues. Le français écrit dans le code sert de clé : $t`${n} mises à jour` cherche « {0} mises à jour » dans langues/<code>.json.
   Un texte absent reste en français, et son nom va dans MANQUE pour que les essais le signalent. */
let LG='fr',DICO={};const MANQUE=window.MANQUE=new Set;
const LANGUES={fr:'Français',en:'English',es:'Español',pt:'Português',de:'Deutsch'};
function $t(s,...a){const k=Array.isArray(s)?s.map((x,i)=>x+(i<a.length?'{'+i+'}':'')).join(''):s;if(!k)return k;const r=LG==='fr'?k:DICO[k]??(MANQUE.add(k),k);return a.length?r.replace(/\{(\d)\}/g,(_,i)=>a[i]):r}
/* Un message du programme : le même texte, où {0} remplace un nom ou une explication de Windows. */
function $m(m){m=m.replace(/'/g,'’');if(LG==='fr')return m;if(DICO[m])return DICO[m];
 for(const k in DICO)if(k.includes('{0}')){const r=m.match(new RegExp('^'+k.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{\d\}/g,'(.+?)')+'$','s'));if(r)return DICO[k].replace(/\{(\d)\}/g,(_,i)=>r[+i+1])}
 MANQUE.add(m);return m}
async function chargerLangue(choix){const w=(navigator.language||'').slice(0,2);LG=LANGUES[choix]?choix:LANGUES[w]?w:'en';document.documentElement.lang=LG;if(LG==='fr'){DICO={};return}
 try{const r=await fetch('langues/'+LG+'.json');if(!r.ok)throw 0;DICO=await r.json()}catch{LG='fr';DICO={};document.documentElement.lang='fr'}}
const heure=d=>new Date(d).toLocaleTimeString(LG,{hour:'2-digit',minute:'2-digit'}),jour=d=>new Date(d).toLocaleDateString(LG,{day:'numeric',month:'long',year:'numeric'});
