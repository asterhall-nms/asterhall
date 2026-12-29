// La page : navigation, accueil, mods, réglages, et le lien avec le petit serveur d'Asterhall.
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${TRAITS[n]||''}</svg>`;
let nl=0;const logo=n=>{const u='l'+ ++nl;return LOGOS[n].replace('<svg ','<svg class="logo" aria-hidden="true" ').replace(/id="(\w+)"/g,`id="${u}$1"`).replace(/url\(#(\w+)\)/g,`url(#${u}$1)`)};
/* Ne touche à l'écran que si le contenu a changé : ni clignotement, ni bouton qui perd le clavier. */
const vus=new WeakMap;function poser(e,h){const k=h.replace(/l\d+(?=\w*["')])/g,'');if(vus.get(e)===k)return false;vus.set(e,k);const f=e.contains(document.activeElement)&&document.activeElement,s=f&&(f.id?'#'+f.id:Object.entries(f.dataset).filter(([k])=>k!=='lum').map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join('')),v=f?.matches?.('input:not([type=checkbox])')?[f.value,f.selectionStart]:null;e.innerHTML=h;if(s){const n=e.querySelector(s);n?.focus({preventScroll:true});if(v&&n&&n.value!==v[0]&&n.id!=='pseudo')n.value=v[0]}return true}

// L'adresse de départ porte la clé secrète, puis parfois une page : #<clé>,<page>. La clé quitte aussitôt la barre d'adresse.
let cle=sessionStorage.getItem('cle')||'';
{const m=location.hash.match(/^#([0-9A-Za-z]{20,})(?:,([a-z]+))?$/);if(m){cle=m[1];sessionStorage.setItem('cle',cle);history.replaceState(null,'','#'+(m[2]||'accueil'))}}
let etat={version:'',reglages:{},profil:{},personnage:null,outils:[],mods:[],jeu:{}},versions=null,cherche='',verifie=0;const cours={};
async function api(p,corps){let r,j;try{r=await fetch('/api/'+p,{method:corps?'POST':'GET',headers:{'X-Cle':cle},body:corps&&JSON.stringify(corps)});j=await r.json()}catch{throw Error($t`Asterhall ne répond pas. Ferme cette fenêtre, puis relance-le.`)}if(!r.ok)throw Error($m(j.erreur||'Demande incomprise.'));return j}
let effacer=0;function dire(t){const b=$('bulle');b.textContent='';void b.offsetWidth;b.innerHTML=t;clearTimeout(effacer);effacer=setTimeout(()=>b.textContent='',6500)}

const etatDe=r=>etat.outils.find(o=>o.role===r)||{present:false,version:''},nombre=v=>v.split('.').reduce((a,x)=>a*1e5+ +x,0);
/* La version publiée d'un outil, si elle est plus récente que celle du PC. « launcher » : Asterhall lui-même. */
const nouvelle=r=>{const v=versions?.[r],a=r==='launcher'?etat.version:etatDe(r).present&&etatDe(r).version;return v&&a&&nombre(v.version)>nombre(a)?v:null};
const aJour=()=>[...SUITE.map(o=>o.role),'launcher'].filter(nouvelle),nomDe=r=>r==='launcher'?'Asterhall':outil(r).nom;

/* ---- Accueil ---- */
function dAnnonce(){
 const pres=SUITE.filter(o=>etatDe(o.role).present),m=aJour(),occ=Object.keys(cours).length,p=esc(etat.profil.pseudo||''),h=new Date().getHours();
 const jouer=etat.jeu.dossier&&!etat.jeu.ouvert?c=>`<button class="btn ${c}" data-a="jouer">${ic('player-play')}${$t`Lancer No Man’s Sky`}</button>`:()=>'';let t,s,b;
 if(!pres.length)[t,s,b]=[p?$t`Bienvenue, ${p}`:$t`Bienvenue`,$t`Installe seulement ce qui t’est utile : chaque outil marche seul. Tu en as déjà un ? Ouvre-le une fois, puis actualise.`,`<button class="btn or" data-a="tout" ${occ?'disabled':''}>${ic('download')}${$t`Installer les trois outils`}</button>`+jouer('')];
 else if(m.length)[t,s,b]=[m.length>1?$t`${m.length} mises à jour sont prêtes`:$t`${nomDe(m[0])} a une nouvelle version`,m.length>1?m.map(nomDe).join(', ')+'.':$t`La ${nouvelle(m[0]).version} s’installe en gardant tes réglages.`,`<button class="btn or" data-a="toutmaj" ${occ?'disabled':''}>${ic('refresh')}${m.length>1?$t`Tout mettre à jour`:$t`Mettre à jour`}</button><button class="btn" data-notes="${m[0]}">${$t`Voir les nouveautés`}</button>`+jouer('')];
 else[t,s,b]=[etat.jeu.ouvert?p?$t`Bon voyage, ${p}`:$t`Bon voyage`:h<5||h>=18?p?$t`Bonsoir, ${p}`:$t`Bonsoir`:p?$t`Bonjour, ${p}`:$t`Bonjour`,etat.jeu.ouvert?$t`No Man’s Sky est ouvert. Tes outils restent à portée de main.`:versions?$t`Tout est à jour. Tes outils sont prêts.`:$t`Tes outils sont prêts.`,jouer('or')];
 poser($('annonce'),`<h1>${t}</h1><p>${s}</p>${b?`<div class="ligne">${b}</div>`:''}`)}
const charge=(r,t)=>`<button class="btn charge" data-avance="${r}" style="--p:${cours[r].p}%" disabled><span>${t||texteAvance(cours[r].p)}</span></button>`,texteAvance=p=>p>=100?$t`Mise en place…`:p?$t`Téléchargement, ${p} %`:$t`Préparation…`;
function dOutils(){
 const l=[...SUITE].sort((a,b)=>(b.role===etat.reglages.premier)-(a.role===etat.reglages.premier));
 const v=verifie?`<span class="hint">${cherche?esc(cherche):$t`Vérifié à ${heure(verifie)}`}</span>`:'';
 poser($('a_outils'),`<div class="ligne tete"><h2>${$t`Les Stargiciels`}</h2>${v}</div><div class="cartes">${l.map(o=>{const e=etatDe(o.role),n=nouvelle(o.role),pub=versions&&!versions[o.role]&&!cherche;
  return`<article class="outil vif penche ${e.present?'':'absent'}" data-role="${o.role}" style="--c:${o.c};--k1:${o.k[0]};--k2:${o.k[1]};--m:var(--m-${o.motif});view-transition-name:${o.role}"><div class="plaque"></div><span class="tuile">${logo(o.logo)}</span>${e.present?`<button class="plus" data-plus="${o.role}" aria-label="${$t`Autres actions pour ${o.nom}`}" aria-haspopup="menu">${ic('dots')}</button>`:''}
  <div class="corps"><h3>${o.nom}</h3><p>${o.resume()}</p><span class="etat ${n?'neuf':e.present?'bon':''}">${!e.present?pub?$t`Bientôt disponible`:$t`Pas installé`:n?$t`Version ${e.version}, la ${n.version} est prête`:e.version?$t`Version ${e.version}`:$t`Installé`}</span>
  <div class="actes">${cours[o.role]?charge(o.role):!e.present?`<button class="btn go" data-inst="${o.role}" ${pub?'disabled':''}>${ic('download')}${$t`Installer`}</button>`:`<button class="btn ${n?'':'go'}" data-ouvre="${o.role}">${$t`Ouvrir`}</button>${n?`<button class="btn go" data-inst="${o.role}">${ic('refresh')}${$t`Mettre à jour`}</button>`:''}`}</div></div></article>`}).join('')}</div>`)}

/* ---- Nos mods ---- */
function mods(court){const tu=etatDe('mod-settings').present,dx=etatDe('companion').present;return`<div class="mods">${etat.mods.map(({id,etat:e,renomme,deux})=>{const m=MODS[id];return`<article class="mod vif" data-mod="${id}"><span class="vig">${ic(m.icone)}</span><div><h3>${m.nom()} ${m.essai?`<span class="tag" title="${$t`Tout n’a pas encore été vérifié en jeu`}">${$t`En essai`}</span>`:''}</h3><p>${m.resume()}</p>${!court&&m.note()?`<p>${m.note()}</p>`:''}${e==='ailleurs'?`<p>${$t`Déjà installé autrement (à la main, avec Vortex ou avec Startuner) : Asterhall n’y touche pas.`}</p>`:deux?`<p><b>${$t`Ce mod est présent deux fois dans le jeu. Retire l’un des deux.`}</b></p>`:renomme?`<p><b>${$t`Ce mod s’appelait Blocs Logiques. La nouvelle version prend sa place et garde tes blocs, sauf les deux marqués « essai ». Une copie de l’ancienne est gardée.`}</b></p>`:e==='ancien'?`<p><b>${$t`Une nouvelle version est prête. Tes réglages reviendront à ceux du mod, et une copie de l’ancienne version est gardée.`}</b></p>`:''}</div>
 <div class="actes">${dx&&!court?`<button class="btn" data-ouvre="companion" data-page="${m.guide}">${$t`Découvrir`}</button>`:''}${e==='ancien'?`<button class="btn go" data-mod-neuf="${id}" ${etat.jeu.ouvert?'disabled':''}>${ic('download')}${$t`Mettre à jour`}</button>`:e==='absent'?`<button class="btn go" data-mod-pose="${id}" ${etat.jeu.ouvert||!etat.jeu.dossier?'disabled':''}>${ic('download')}${$t`Installer`}</button>`:tu?`<button class="btn go" data-ouvre="mod-settings">${$t`Régler dans Startuner`}</button>`:''}${(e==='ici'||e==='ancien')&&!court?`<button class="btn" data-mod-retire="${id}" ${etat.jeu.ouvert?'disabled':''}>${$t`Retirer`}</button>`:''}</div></article>`}).join('')}</div>`}
const avisJeu=()=>etat.jeu.ouvert?`<div class="avis">${ic('device-gamepad-2')}<p>${$t`No Man’s Sky est ouvert. Ferme le jeu pour installer ou retirer un mod.`}</p></div>`:!etat.jeu.dossier?`<div class="avis">${ic('alert-triangle')}<p>${$t`Le dossier de No Man’s Sky est introuvable sur ce PC. Asterhall cherche la version Steam du jeu.`}</p></div>`:'';
function dMods(){poser($('p_mods'),`<h1>${$t`Nos mods`}</h1><p class="sous">${$t`De petits mods faits maison, posés dans le jeu en un clic. Tes sauvegardes ne sont pas touchées.`}</p>${avisJeu()}${mods(false)}`);
 $('a_mods').hidden=etat.reglages.mods!=='oui';poser($('a_mods'),`<div class="ligne tete"><h2>${$t`Nos mods`}</h2><a class="lien" href="#mods">${$t`Tout voir`}</a></div>${mods(true)}`)}

/* ---- Réglages ---- */
const AMBIANCES=[['aster',()=>$t`Aster`,'#454d94','#1c2038'],['proue',()=>$t`Starwright`,'#1b7a72','#123b40'],['cadran',()=>$t`Startuner`,'#2f63a4','#173152'],['boussole',()=>$t`Stardex`,'#7c4a8c','#3d2149'],['braise',()=>$t`Braise`,'#a0482a','#4b2417']];
function dReglages(){const r=etat.reglages,seg=(n,l,nom)=>`<div class="seg" role="group" aria-label="${nom}">${l.map(([k,t])=>`<button data-regle="${n}" data-valeur="${k}" aria-pressed="${r[n]===k}">${t}</button>`).join('')}</div>`,past=(n,l,nom)=>`<div class="pastilles" role="group" aria-label="${nom}">${l.map(([k,t,i])=>`<button class="pastille" data-regle="${n}" data-valeur="${k}" aria-pressed="${r[n]===k}">${i}${t}</button>`).join('')}</div>`,n=nouvelle('launcher');
 poser($('p_reglages'),`<h1>${$t`Réglages`}</h1><p class="sous">${$t`Chaque choix s’applique tout de suite.`}</p><div class="regl">
 <section class="vif" data-partie="apparence"><h2>${$t`Apparence`}</h2><div class="reg"><div><b>${$t`Thème`}</b></div>${seg('theme',[['auto',$t`Comme Windows`],['clair',$t`Clair`],['sombre',$t`Sombre`]],$t`Thème`)}</div>
 <div class="reg"><div><b>${$t`Couleurs`}</b><span class="hint">${$t`Celles d’Asterhall, d’un outil de la suite, ou plus chaudes`}</span></div>${past('ambiance',AMBIANCES.map(([k,t,a,b])=>[k,t(),`<i class="am" style="--a:${b};--b:${a}"></i>`]),$t`Couleurs`)}</div>
 <div class="reg"><div><b>${$t`Texture`}</b><span class="hint">${$t`La matière du fond, que la souris révèle sur les cartes`}</span></div>${past('texture',[['facettes',$t`Facettes`],['ciel',$t`Ciel étoilé`],['grain',$t`Grain`],['aucune',$t`Aucune`]].map(([k,t])=>[k,t,`<i class="tx ${k==='aucune'?'vide2':''}" style="--x:var(--${k})"></i>`]),$t`Texture`)}</div>
 <div class="reg"><div><b>${$t`Mouvement`}</b><span class="hint">${$t`« Doux » garde l’essentiel. « Aucun » fige tout.`}</span></div>${seg('mouvement',[['complet',$t`Complet`],['doux',$t`Doux`],['aucun',$t`Aucun`]],$t`Mouvement`)}</div>
 <div class="reg"><label for="rlg"><b>${$t`Langue`}</b></label><select id="rlg" data-choix="langue"><option value="auto">${$t`Comme Windows`}</option>${Object.entries(LANGUES).map(([k,t])=>`<option value="${k}" ${r.langue===k?'selected':''}>${t}</option>`).join('')}</select></div></section>
 <section class="vif" data-partie="accueil"><h2>${$t`Accueil`}</h2><div class="reg"><label for="rmods"><b>${$t`Montrer nos mods`}</b><span class="hint">${$t`La page « Nos mods » reste dans le menu`}</span></label><input type="checkbox" class="sw" id="rmods" ${r.mods==='oui'?'checked':''}></div>
 <div class="reg"><label for="rpr"><b>${$t`Premier outil`}</b><span class="hint">${$t`Celui qui s’affiche en tête`}</span></label><select id="rpr" data-choix="premier">${SUITE.map(o=>`<option value="${o.role}" ${r.premier===o.role?'selected':''}>${o.nom}</option>`).join('')}</select></div></section>
 <section class="vif" data-partie="jeu"><h2>${$t`Le jeu`}</h2><div class="reg"><div><b>${etat.jeu.dossier?$t`Dossier trouvé`:$t`Dossier introuvable`}</b><span class="hint chemin">${etat.jeu.dossier?esc(etat.jeu.dossier):$t`Asterhall cherche la version Steam du jeu.`}</span></div>${etat.jeu.dossier?`<button class="btn" data-dossier="jeu">${ic('folder')}${$t`Ouvrir le dossier`}</button>`:''}</div></section>
 <section class="vif" data-partie="apropos"><h2>${$t`À propos`}</h2><div class="reg"><div><b>${$t`Version ${esc(etat.version)}`}</b><span class="hint">${n?$t`La ${n.version} est prête.`:versions?.launcher?$t`C’est la dernière.`:''}</span></div>${cours.launcher?charge('launcher'):n?`<button class="btn go" data-inst="launcher">${ic('refresh')}${$t`Installer et redémarrer`}</button>`:''}</div>
 <div class="reg"><p class="hint">${$t`Projet non officiel et gratuit, sous licence PolyForm Noncommercial. No Man’s Sky, ses images et ses modèles appartiennent à Hello Games, qui n’est pas lié à ce projet. Icônes : Tabler. Affichage 3D : three.js.`}</p></div></section></div>`);if(r.langue==='auto')$('rlg').value='auto'}

/* ---- En-tête et mises à jour ---- */
function dTop(){const m=aJour(),b=$('bmaj'),t=m.length?m.length>1?$t`${m.length} mises à jour`:$t`1 mise à jour`:$t`Mises à jour`;b.classList.toggle('neuf',!!m.length);poser(b,ic(m.length?'arrow-up':'download')+`<span>${t}</span>`);b.setAttribute('aria-label',t);b.title=t;
 poser($('maj'),`<h2>${m.length?t:$t`Mises à jour`}</h2><p class="hint">${cherche?esc(cherche):!versions?$t`Je cherche les nouvelles versions…`:m.length?$t`Tes réglages et tes sauvegardes sont conservés.`:$t`Tout est à jour, vérifié à ${heure(verifie)}.`}</p>${[...SUITE.map(o=>[o.role,o.logo]),['launcher','asterhall']].map(([r,l])=>{const n=nouvelle(r),v=r==='launcher'?etat.version:etatDe(r).version,la=r==='launcher'||etatDe(r).present;return`<div class="rang">${logo(l)}<span><b>${nomDe(r)}</b><span class="hint">${!la?$t`Pas installé`:n?$t`${v} vers ${n.version}`:v?$t`Version ${v}`:$t`Installé`}</span></span>${cours[r]?charge(r):n?`<button class="btn go" data-inst="${r}">${$t`Mettre à jour`}</button>`:versions?.[r]?.notes?`<button class="lien" data-notes="${r}">${$t`Nouveautés`}</button>`:''}</div>`}).join('')}${m.length>1?`<div class="pied"><button class="btn or" data-a="toutmaj" style="width:100%">${$t`Tout mettre à jour`}</button></div>`:''}`)}
function dBouton(c='',t){const b=$('bact');b.className='tt '+c;poser(b,ic(c==='fait'?'check':'refresh')+`<span>${t||$t`Actualiser`}</span>`);b.title=$t`Cherche les outils installés et les nouvelles versions`;b.setAttribute('aria-label',$t`Actualiser`)}
let enTrain=false;
/* Relit ce qui est sur le PC, demande les dernières versions, et le montre : le prisme tourne, une lueur passe sur les cartes. */
async function actualiser(voulu){if(enTrain)return;enTrain=true;const debut=Date.now();let bon=false;if(voulu){dBouton('tourne',$t`Je cherche…`);Prisme.travailler(true)}
 try{const[e,v]=await Promise.all([api('etat'),api('versions',{neuf:!!voulu})]);if(voulu)await new Promise(r=>setTimeout(r,Math.max(0,900-Date.now()+debut)));
  etat=e;if(!v.erreur||Object.keys(v.versions).length)versions=v.versions;cherche=v.erreur?$m(v.erreur):'';verifie=Date.now();bon=!v.erreur;if(voulu&&cherche)dire(esc(cherche))}
 catch(x){cherche=x.message;if(voulu)dire(esc(x.message))}
 enTrain=false;tout();if(!voulu)return suivreAvatar().catch(rate);
 Prisme.travailler(false,face);const c=document.querySelector('.cartes');c?.classList.add('balayage');setTimeout(()=>c?.classList.remove('balayage'),1300);
 const m=aJour().length;dBouton(bon?'fait':'',bon?m?m>1?$t`${m} trouvées`:$t`1 trouvée`:$t`À jour`:'');setTimeout(()=>{if(!enTrain)dBouton()},2600);suivreAvatar().catch(rate)}
const rate=e=>{console.warn(e);dire(esc(e.message||$t`Quelque chose s’est mal passé.`))};
function tout(){dNav();dTop();dMoi();dAnnonce();dOutils();dMods();dReglages();dProfil()}

/* ---- Installer, mettre à jour, retirer ---- */
function avancer(r,p){if(!cours[r])return;cours[r].p=p;document.querySelectorAll(`[data-avance="${r}"]`).forEach(b=>{b.style.setProperty('--p',p+'%');b.firstElementChild.textContent=texteAvance(p)})}
async function installer(r){if(cours[r])return;const neuf=r!=='launcher'&&!etatDe(r).present,v=versions?.[r]?.version;cours[r]={p:0};if(r!=='launcher')tourner(r);tout();
 try{const e=await api('installer',{role:r});if(r==='launcher'){avancer(r,100);return await renaitre(v)}
  delete cours[r];etat=e;tout();const c=document.querySelector(`.outil[data-role="${r}"]`);c?.classList.add('neuve');setTimeout(()=>c?.classList.remove('neuve'),900);etincelles(c?.querySelector('.tuile'),18);Prisme.eclat();dire(neuf?$t`${nomDe(r)} est installé.`:$t`${nomDe(r)} est à jour.`);return true}
 catch(x){delete cours[r];tout();dire(esc(x.message));return false}}
async function renaitre(v){for(let i=0;i<60;i++){await new Promise(r=>setTimeout(r,1000));try{const r=await fetch('/api/ici',{headers:{'X-Cle':cle}});if((await r.json()).actuelle===v)return location.reload()}catch{}}delete cours.launcher;tout();dire($t`La nouvelle version est installée, mais ne répond pas. Ferme cette fenêtre, puis relance Asterhall.`)}
async function serie(l){for(const r of l)if(!await installer(r)&&r!=='launcher')break}
function demander(titre,texte,oui,f){const d=$('boite');d.innerHTML=`<h2>${titre}</h2><p>${texte}</p><div class="ligne"><button class="btn" data-a="ferme" autofocus>${$t`Annuler`}</button><button class="btn go" id="oui">${oui}</button></div>`;vus.delete(d);d.showModal();$('oui').onclick=()=>{d.close();f()}}
/* Les notes de version : la partie écrite dans la langue du joueur, quand il y en a une. */
function notes(r){const v=versions?.[r];if(!v)return;const m=v.notes.split(/^En français\s*:\s*$/m),t=LG==='fr'&&m[1]||m[0],d=$('boite');d.innerHTML=`<h2>${nomDe(r)} ${esc(v.version)}</h2>${v.date?`<p class="hint" style="margin:-6px 0 14px">${jour(v.date)}</p>`:''}<div class="notes">${t.split(/\r?\n/).filter(l=>l.trim()).map(l=>/^#+\s/.test(l)?`<p class="t">${esc(l.replace(/^#+\s*/,''))}</p>`:/^\s*[-*]\s/.test(l)?`<p>${esc(l.replace(/^\s*[-*]\s+/,'•  ').replace(/\*\*/g,''))}</p>`:`<p style="padding:0;text-indent:0">${esc(l.replace(/\*\*/g,''))}</p>`).join('')||`<p>${$t`Aucune note pour cette version.`}</p>`}</div><div class="ligne"><button class="btn go" data-a="ferme">${$t`Fermer`}</button></div>`;if($('maj').matches(':popover-open'))$('maj').hidePopover();d.showModal()}
function menu(b){const r=b.dataset.plus,m=$('menu'),e=etatDe(r);m.innerHTML=`<button role="menuitem" data-dossier="${r}">${ic('folder')}${$t`Ouvrir le dossier`}</button>${versions?.[r]?`<button role="menuitem" data-notes="${r}">${ic('sparkles')}${$t`Nouveautés`}</button>`:''}${etat.reglages.premier!==r?`<button role="menuitem" data-premier="${r}">${ic('arrow-bar-to-up')}${$t`Afficher en premier`}</button>`:''}${e.ici?`<button role="menuitem" class="rouge" data-retire="${r}">${ic('trash')}${$t`Retirer de ce PC`}</button>`:''}`;
 m.showPopover();const a=b.getBoundingClientRect();m.style.left=Math.min(innerWidth-m.offsetWidth-10,a.right-m.offsetWidth)+'px';m.style.top=Math.min(innerHeight-m.offsetHeight-10,a.bottom+6)+'px';m.querySelector('button').focus()}

/* ---- Réglages appliqués ---- */
const appliquer=()=>{const d=document.documentElement,r=etat.reglages,s=d.style;if(r.theme==='auto')delete d.dataset.theme;else d.dataset.theme=r.theme;d.dataset.ambiance=r.ambiance;d.dataset.texture=r.texture;d.dataset.mouvement=r.mouvement==='complet'&&matchMedia('(prefers-reduced-motion:reduce)').matches?'aucun':r.mouvement;s.setProperty('--texture','var(--'+r.texture+')');Prisme.relancer()};
async function regler(nom,valeur){const a=etat.reglages[nom];if(a===valeur)return;etat.reglages[nom]=valeur;const f=async()=>{if(nom==='langue'){await chargerLangue(valeur==='auto'?'':valeur);fixe()}appliquer();tout()};await basculer(f,['theme','ambiance','texture'].includes(nom));await api('reglages',{nom,valeur})}

/* ---- Navigation ---- */
const PAGES=[['accueil',()=>$t`Accueil`,'home'],['mods',()=>$t`Nos mods`,'puzzle'],['reglages',()=>$t`Réglages`,'adjustments']],route=()=>['accueil','mods','profil','reglages'].find(p=>p===location.hash.slice(1))||'accueil';
let face='save-editor',attenteF=0;const tourner=r=>{face=r;clearTimeout(attenteF);attenteF=setTimeout(()=>Prisme.vers(r),90)};
/* Le menu de gauche : chaque section, puis ce qu'elle contient. Réduit, il n'en reste que les icônes. */
let bandeau;const DIT={accueil:()=>$t`Tes outils, et le jeu à lancer.`,mods:()=>$t`De petits mods faits maison, à installer en un clic.`,reglages:()=>$t`Les couleurs, la langue et l’accueil d’Asterhall.`};
const LIGNES={accueil:()=>SUITE.map(o=>['.outil[data-role='+o.role+']',o.nom,nouvelle(o.role)]),mods:()=>etat.mods.map(m=>['#p_mods [data-mod='+m.id+']',MODS[m.id].nom(),m.etat==='ancien']),reglages:()=>[['apparence',$t`Apparence`],['accueil',$t`Accueil`],['jeu',$t`Le jeu`],['apropos',$t`À propos`,nouvelle('launcher')]].map(([k,t,n])=>['[data-partie='+k+']',t,n])};
function dNav(){const point=c=>`<i class="point ${c}"></i>`;
 poser($('nav'),PAGES.map(([p,t,i])=>{const l=LIGNES[p]();return`<a class="sec" href="#${p}" data-sec="${p}">${ic(i)}<span class="b-texte">${t()}</span>${l.some(x=>x[2])?point('b-seul'):''}</a><div class="b-pli">${l.map(([v,n,neuf])=>`<a href="#${p}" data-page="${p}" data-vers="${v}"><span>${n}</span>${neuf?point(''):''}</a>`).join('')}</div>`}).join(''));marquer()}
function marquer(){const p=route();for(const a of document.querySelectorAll('#nav .sec')){if(a.dataset.sec===p)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');if(bandeau?.mince)a.setAttribute('aria-expanded','false');else a.removeAttribute('aria-expanded')}}
/* Une ligne du menu, ou du volet : va à la page, puis montre l'endroit. */
document.addEventListener('click',e=>{const a=e.target.closest('a[data-vers],#nav .sec');if(!a)return;const v=a.dataset.vers,p=a.dataset.page||a.dataset.sec;e.preventDefault();if(route()!==p){history.pushState(null,'','#'+p);aller()}else if(!v)$('page').scrollTo({top:0,behavior:calme()?'auto':'smooth'});$('page').focus({preventScroll:true});
 const c=v&&document.querySelector(v);if(c){c.scrollIntoView({block:'center',behavior:calme()?'auto':'smooth'});c.classList.remove('montre');void c.offsetWidth;c.classList.add('montre');setTimeout(()=>c.classList.remove('montre'),1400)}});
function aller(anime=true){const p=route();for(const s of document.querySelectorAll('#page>section')){const v=s.id==='p_'+p;if(v&&s.hidden&&anime){s.classList.add('entre');setTimeout(()=>s.classList.remove('entre'),500)}s.hidden=!v}
 marquer();$('moi').toggleAttribute('aria-current',p==='profil');$('page').scrollTop=0;Prisme.montrer(p==='accueil');document.title=p==='accueil'?'Asterhall':(p==='profil'?$t`Ton profil`:PAGES.find(x=>x[0]===p)[1]())+' · Asterhall';if(p==='profil'){dProfil();montrerBuste()}}
/* Ce qui ne dépend que de la langue. */
function fixe(){dNav();bandeau?.nommer();$('nav').setAttribute('aria-label',$t`Menu`);dBouton();for(const[b,t]of[['reduire',$t`Réduire`],['agrandir',$t`Agrandir`],['fermer',$t`Fermer`]]){const e=document.querySelector(`[data-w=${b}]`);e.title=t;e.setAttribute('aria-label',t)}aller(false)}
addEventListener('hashchange',()=>{aller();$('page').focus({preventScroll:true})});addEventListener('popstate',()=>aller());

document.addEventListener('pointerover',e=>{const c=e.target.closest?.('.outil');if(c&&c.dataset.role!==face)tourner(c.dataset.role)});
document.addEventListener('focusin',e=>{const c=e.target.closest?.('.outil');if(c&&c.dataset.role!==face)tourner(c.dataset.role)});
const ACTES={
 actualiser:()=>actualiser(true),toutmaj(){if($('maj').matches(':popover-open'))$('maj').hidePopover();return serie(aJour())},tout:()=>serie(SUITE.map(o=>o.role)),ferme:()=>$('boite').close(),
 async jouer(b){await api('jouer',{});etincelles(b);dire($t`No Man’s Sky se lance. Bon voyage !`);setTimeout(()=>relire(),15000)},
 async steam(){await changerProfil({pseudo:etat.profil.steam,origine:'steam'},false)},async hasard(b){b.classList.remove('lance');void b.offsetWidth;await changerProfil({pseudo:nomInvente(),origine:'hasard'},false);document.querySelector('.de')?.classList.add('lance')},
 creer:()=>ouvrir('save-editor','apparence'),
};
async function ouvrir(role,page=''){const r=await api('ouvrir',{role,page}),n=nomDe(role);if(r.etat==='absent'){await relire();dire($t`${n} n’est plus à sa place. Ouvre-le une fois toi-même, puis actualise.`)}else dire(r.etat==='devant'?$t`${n} est déjà ouvert : le voilà.`:$t`${n} s’ouvre.`)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(b.closest('#menu'))$('menu').hidePopover();
 try{
  if(d.a)await ACTES[d.a]?.(b);
  else if(d.inst)await installer(d.inst);
  else if(d.ouvre)await ouvrir(d.ouvre,d.page);
  else if(d.plus)menu(b);
  else if(d.notes)notes(d.notes);
  else if(d.dossier)await api('dossier',{role:d.dossier});
  else if(d.premier)await regler('premier',d.premier);
  else if(d.regle)await regler(d.regle,d.valeur);
  else if(d.retire)demander($t`Retirer ${nomDe(d.retire)} ?`,$t`Le programme sera effacé de ce PC. Ses réglages, tes sauvegardes et leurs copies de sécurité restent. Tu pourras le réinstaller quand tu veux.`,$t`Retirer`,async()=>{try{etat=await api('retirer',{role:d.retire});tout();dire($t`${nomDe(d.retire)} est retiré.`)}catch(x){dire(esc(x.message))}});
  else if(d.modPose){etat=await api('mod',{id:d.modPose,action:'installer'});tout();etincelles(document.querySelector(`#p_${route()} [data-mod="${d.modPose}"] .vig`));dire($t`${MODS[d.modPose].nom()} est dans le jeu. Il sera actif au prochain lancement.`)}
  else if(d.modNeuf){const renomme=etat.mods.find(m=>m.id===d.modNeuf)?.renomme;etat=await api('mod',{id:d.modNeuf,action:'remplacer'});tout();etincelles(document.querySelector(`#p_${route()} [data-mod="${d.modNeuf}"] .vig`));dire(renomme?$t`${MODS[d.modNeuf].nom()} a remplacé Blocs Logiques. Lance le jeu une fois, puis ouvre Startuner : choisis « Charger en premier » et refais tes réglages si tu en avais.`:$t`${MODS[d.modNeuf].nom()} est à jour. Si tu avais changé ses réglages, Startuner te proposera de les remettre.`)}
  else if(d.modRetire){const f=async()=>{try{etat=await api('mod',{id:d.modRetire,action:'retirer'});tout();dire($t`${MODS[d.modRetire].nom()} est retiré.`)}catch(x){dire(esc(x.message))}};demander($t`Retirer ${MODS[d.modRetire].nom()} ?`,d.modRetire==='blocs-logiques'?$t`Les blocs de ce mod posés dans tes bases disparaîtront. Remplace-les d’abord si tu tiens à tes montages.`:$t`Les réglages que tu as faits pour ce mod seront perdus.`,$t`Retirer`,f)}
  else if(d.av){if(d.av!==etat.profil.avatar)await changerProfil({avatar:d.av,...(d.av==='personnage'?{suivre:true}:{})})}
  else if(d.fond){if(d.fond!==etat.profil.fond)await changerProfil({fond:d.fond})}
  else if(d.w)hote?.postMessage(d.w);
 }catch(x){dire(esc(x.message))}
});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='rmods')regler('mods',t.checked?'oui':'non').catch(rate);else if(t.id==='suivre')changerProfil({suivre:t.checked}).catch(rate);else if(t.dataset.choix)regler(t.dataset.choix,t.value).catch(rate);else if(t.id==='pseudo')pseudo(t.value).catch(rate)});
document.addEventListener('submit',e=>{e.preventDefault();$('pseudo')?.blur()});
$('menu').addEventListener('keydown',e=>{if(!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();const l=[...$('menu').children],i=l.indexOf(document.activeElement);l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()});
addEventListener('keydown',e=>{if(e.key==='F5'||(e.ctrlKey&&e.key.toLowerCase()==='r')){e.preventDefault();actualiser(true)}});
addEventListener('dragstart',e=>e.preventDefault());

// Dans sa propre fenêtre, Asterhall remplace le bandeau de Windows par le sien.
const hote=window.chrome?.webview;
if(hote){
 const bar=$('top');bar.classList.add('propre');document.querySelectorAll('.win').forEach(b=>b.hidden=false);let max=false;const libre=e=>!e.target.closest('button,a');
 bar.addEventListener('mousedown',e=>{if(e.button||!libre(e))return;e.preventDefault();document.activeElement?.blur?.();hote.postMessage(e.clientY<5&&!max?'haut':e.detail===2?'agrandir':'glisser')});
 bar.addEventListener('mousemove',e=>{bar.style.cursor=e.clientY<5&&libre(e)&&!max?'ns-resize':''});
 hote.addEventListener('message',({data:m})=>{if(m==='fermer')hote.postMessage('fin');else if(m==='agrandie'||m==='normale'){max=m==='agrandie';const w=$('wmax');w.title=max?$t`Restaurer`:$t`Agrandir`;w.setAttribute('aria-label',w.title);w.querySelector('path').setAttribute('d',max?'M4 4V1.5h6.5V8H8M1.5 4H8v6.5H1.5z':'M2 2h8v8H2z')}});
}
// Cette connexion reste ouverte tant que la fenêtre l'est. Elle apporte l'avancée des téléchargements, les pages demandées et les avatars de Starwright.
async function presence(){for(;;){try{const r=await fetch('/api/presence',{headers:{'X-Cle':cle}}),l=r.body.pipeThrough(new TextDecoderStream()).getReader();let reste='';for(let m;!(m=await l.read()).done;){const li=(reste+m.value).split('\n');reste=li.pop();for(const t of li)if(t){const o=JSON.parse(t);if(o.genre==='avance')avancer(o.role,Math.floor(o.recu/o.total*100));else if(o.genre==='page')location.hash=o.page;else if(o.genre==='avatar')relire()}}}catch{}await new Promise(r=>setTimeout(r,1500))}}
/* Au retour sur la fenêtre, on relit le PC sans rien demander à Internet : un outil ouvert entre-temps, une partie enregistrée, le jeu lancé. */
let relit=false;async function relire(){if(relit||enTrain||Object.keys(cours).length)return;relit=true;try{etat=await api('etat');tout();await suivreAvatar()}catch(e){console.warn(e)}finally{relit=false}}
addEventListener('focus',relire);

(async()=>{
 document.querySelector('.marque').innerHTML=logo('asterhall')+'<span>Asterhall</span>';for(const k in TEXTURES)document.documentElement.style.setProperty('--'+k,TEXTURES[k]);
 try{etat=await api('etat')}catch(e){dire(esc(e.message))}
 await chargerLangue(etat.reglages.langue==='auto'?'':etat.reglages.langue);face=etat.reglages.premier||face;Prisme.poser($('prisme'),$('hero'));Prisme.vers(face);appliquer();
 await Promise.all([lireAvatar(),chargerPortraits()]);fixe();tout();
 bandeau=creerBandeau({boite:document.querySelector('.bandeau'),verre:poserVerre,textes:()=>({reduire:$t`Réduire le menu`,agrandir:$t`Agrandir le menu`}),fini:marquer,
  decrire:b=>({titre:b.querySelector('.b-texte').textContent,texte:DIT[b.dataset.sec](),contenu:b.nextElementSibling.innerHTML}),
  change:m=>{etat.reglages.menu=m?'reduit':'ouvert';api('reglages',{nom:'menu',valeur:etat.reglages.menu}).catch(rate)}});bandeau.regler(etat.reglages.menu==='reduit',false);presence();document.body.dataset.pret=1;actualiser(false);
})();
