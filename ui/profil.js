/* La page du profil, et l'avatar que lisent les autres Stargiciels. */
const FONDS=['#2a5790','#12695f','#6d4080','#3c4166','#a3572b','#9a3b4d','#8a6a1c','#4a5a3a'];
let POR=null,vivant=null,avatarUrl='',derniereTenue='';
const chargerPortraits=async()=>POR??=await fetch('portraits.json').then(r=>r.json());
/* Les noms des peuples sont ceux du jeu. */
const PEUPLES={anomalie:()=>$t`Anomalie`,korvax:()=>$t`Korvax`,gek:()=>$t`Gek`,vykeen:()=>$t`Vy’keen`,voyageur:()=>$t`Voyageur`,autophage:()=>$t`Autophage`};
const nomTete=k=>{const[a,n]=k.split('-');return PEUPLES[a]()+' '+n};
const cleTenue=a=>JSON.stringify(a&&[a.g,a.t,a.c,a.o].map((x,i)=>i<2?x:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,Array.isArray(v)?v.map(borne):borne(v)])))),borne=v=>Math.max(0,Math.min(1,v));
/* L'apparence à montrer : celle de la partie si elle est suivie, celle envoyée par Starwright, ou une tête de la sélection. */
function tenueDe(p){const jeu=etat.personnage?.apparence;return p.avatar==='personnage'?(p.suivre?jeu||p.tenue:p.tenue||jeu)||POR.looks['anomalie-1']:p.avatar==='starwright'?p.propose||p.tenue||jeu||POR.looks['anomalie-1']:POR.looks[p.avatar]||POR.looks['anomalie-1']}

let tourA=0;
/* Change le profil, redessine l'avatar si besoin, et range le tout pour les autres outils. */
async function changerProfil(c,dessin=true){const n=++tourA;Object.assign(etat.profil,c);if(dessin){dProfil();montrerBuste()}
 if(dessin){await chargerPortraits();const a=tenueDe(etat.profil),t=await Avatar.dessiner(a,etat.profil.fond);if(n!==tourA)return;const u=t.toDataURL('image/png');c={avatar:etat.profil.avatar,suivre:etat.profil.suivre,fond:etat.profil.fond,...c,image:u.split(',')[1],tenue:a};avatarUrl=u}
 const p=await api('profil',c);if(n===tourA||!dessin){etat.profil=p;dMoi(dessin);dProfil()}}
/* Au démarrage et à chaque retour : le personnage a pu changer en jeu, ou Starwright envoyer un avatar. */
async function suivreAvatar(){await chargerPortraits();const p=etat.profil;
 if(!p.pseudo)await changerProfil({pseudo:nomInvente(),origine:'hasard'},false);
 if(p.propose){await changerProfil({avatar:'starwright'});dire($t`Ton avatar vient de Starwright. Il est prêt.`);return etincelles($('moi').querySelector('.rond'))}
 if(p.neuf||cleTenue(tenueDe(p))!==cleTenue(p.tenue))await changerProfil({})}
async function lireAvatar(){try{const r=await fetch('/api/avatar',{headers:{'X-Cle':cle}});if(r.status!==200)return;const b=await r.blob();avatarUrl=await new Promise(ok=>{const f=new FileReader;f.onload=()=>ok(f.result);f.readAsDataURL(b)})}catch{}}
function dMoi(neuf){const p=etat.profil;poser($('moi'),`${avatarUrl?`<img class="rond${neuf?' pop':''}" src="${avatarUrl}" alt="">`:`<span class="rond"></span>`}<span>${esc(p.pseudo||'…')}</span>`);$('moi').title=$t`Ton profil`;$('moi').setAttribute('aria-label',$t`Ton profil : ${p.pseudo}`)}

const origine=p=>p.avatar==='personnage'?p.suivre&&etat.personnage?$t`Suit ton personnage en jeu`:$t`Ton personnage`:p.avatar==='starwright'?$t`Créé dans Starwright`:nomTete(p.avatar);
function dProfil(){if(!POR)return;const p=etat.profil,jeu=etat.personnage,mien=p.avatar==='personnage';document.documentElement.style.setProperty('--fond',p.fond);
 poser($('plaque'),`<b>${esc(p.pseudo)}</b><span>${origine(p)}</span>`);
 poser($('choix'),`<div><h1>${$t`Ton profil`}</h1><p class="hint" style="margin-top:6px">${$t`Il reste sur ce PC. Les autres Stargiciels peuvent l’afficher, et rien n’est envoyé sur Internet.`}</p></div>
 <div><h2><label for="pseudo">${$t`Pseudo`}</label></h2><form class="champ" id="fpseudo"><input id="pseudo" maxlength="32" value="${esc(p.pseudo)}" autocomplete="off" spellcheck="false">${p.steam&&p.origine!=='steam'?`<button type="button" class="btn" data-a="steam">${$t`Celui de Steam`}</button>`:''}<button type="button" class="btn de" data-a="hasard">${ic('dice-5')}${$t`Au hasard`}</button></form><p class="hint">${p.origine==='steam'?$t`C’est ton nom Steam. Il suivra si tu en changes.`:p.origine==='hasard'?$t`Un nom inventé à la façon du jeu.`:''}</p></div>
 <div><h2>${$t`Avatar`}</h2><div class="persos"><button class="perso vif" data-av="personnage" aria-pressed="${mien}" ${jeu||mien&&p.tenue?'':'disabled'}><span><b>${$t`Mon personnage`}</b><span class="hint">${jeu?$t`Celui de ta dernière sauvegarde, le ${jour(jeu.date)} à ${heure(jeu.date)}`:$t`Aucune sauvegarde lisible sur ce PC, ou ton personnage a encore sa tenue de départ.`}</span></span>${mien?ic('circle-check'):''}</button>
  ${mien&&jeu?`<label class="suivi"><span><b>${$t`Suivre l’apparence du jeu`}</b><br><span class="hint">${$t`L’avatar change quand tu changes de tenue en jeu. Sinon, il garde celle d’aujourd’hui.`}</span></span><input type="checkbox" class="sw" id="suivre" ${p.suivre?'checked':''}></label>`:''}
  ${p.avatar==='starwright'?`<button class="perso vif" data-av="starwright" aria-pressed="true"><span><b>${$t`Créé dans Starwright`}</b><span class="hint">${$t`Il ne change rien à ta partie.`}</span></span>${ic('circle-check')}</button>`:''}</div>
  <div class="ligne" style="margin-top:12px">${etatDe('save-editor').present?`<button class="btn" data-a="creer">${ic('pencil')}${$t`Créer un avatar dans Starwright`}</button>`:''}</div>
  <div class="galerie" role="group" aria-label="${$t`Têtes à choisir`}">${Object.keys(POR.looks).map(k=>`<button class="tete3" data-av="${k}" aria-pressed="${p.avatar===k}" aria-label="${nomTete(k)}" title="${nomTete(k)}"><img src="avatars/${k}.webp" alt="" loading="lazy"></button>`).join('')}</div></div>
 <div><h2>${$t`Couleur du fond`}</h2><div class="fonds" role="group" aria-label="${$t`Couleur du fond`}">${FONDS.map((f,i)=>`<button data-fond="${f}" style="--t:${f}" aria-pressed="${p.fond===f}" aria-label="${$t`Couleur ${i+1}`}"></button>`).join('')}</div></div>`)}

/* Le buste vivant : il regarde la souris. */
let regard=[.3,.03],vise=[.3,.03],anime=false,tourB=0;
function image3d(){anime=false;const b=$('buste');if(!vivant||!b.offsetParent)return;const k=calme()?1:.13;regard=regard.map((v,i)=>v+(vise[i]-v)*k);vivant.dessiner(b.clientWidth,b.clientHeight,regard[0],regard[1],Math.min(devicePixelRatio,2));if(regard.some((v,i)=>Math.abs(v-vise[i])>.002))animer()}
const animer=()=>{if(!anime){anime=true;requestAnimationFrame(image3d)}};
async function montrerBuste(){const b=$('buste');if(!b.offsetParent)return;const n=++tourB,a=(await chargerPortraits(),tenueDe(etat.profil));if(vivant&&derniereTenue===cleTenue(a))return animer();
 if(!vivant&&avatarUrl)b.innerHTML=`<img src="${avatarUrl}" alt="">`;b.classList.add('attend');
 try{vivant??=creerBuste();if(!await vivant.poser(a)||n!==tourB)return;derniereTenue=cleTenue(a);if(!vivant.toile.isConnected){b.innerHTML='';b.append(vivant.toile)}regard=[vise[0]+.9,vise[1]];animer()}catch(e){console.warn('Portrait en image :',e.message)}finally{if(n===tourB)b.classList.remove('attend')}}
addEventListener('pointermove',e=>{const b=$('buste');if(!vivant||!b.offsetParent||calme())return;const r=b.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/innerWidth,y=(e.clientY-r.top-r.height*.4)/innerHeight,f=mouvement()==='doux'?.5:1;vise=[Math.max(-.75,Math.min(.75,x*1.5*f)),Math.max(-.3,Math.min(.35,y*.6*f))];vivant.lumiere(-x,y);animer()},{passive:true});
new ResizeObserver(()=>animer()).observe(document.getElementById('buste'));
async function pseudo(v){const n=v.trim();if(!n||n===etat.profil.pseudo){$('pseudo').value=etat.profil.pseudo;return}await changerProfil({pseudo:n,origine:'choisi'},false);dire($t`Enchanté, ${esc(etat.profil.pseudo)}.`)}
