// Essaie toute l'interface dans un navigateur, contre le vrai programme, un faux GitHub, un faux jeu et un faux Steam.
// node essais/interface.js <programme Asterhall> [dossier des captures] [copie d'une sauvegarde .hg] [1 : outils et mises à jour, 2 : tout le reste ; les deux sinon]
const {chromium}=require('playwright'),{spawn,spawnSync,execFileSync}=require('child_process'),crypto=require('crypto'),fs=require('fs'),http=require('http'),os=require('os'),path=require('path');
const [,,prog,captures,sauvegarde,partie]=process.argv,T=fs.mkdtempSync(path.join(os.tmpdir(),'asterhall-')),L=path.join(T,'liaison'),D=path.join(T,'reglages'),O=path.join(T,'outils'),J=path.join(T,'jeu'),M=path.join(J,'GAMEDATA','MODS'),S=path.join(T,'steam'),P=path.join(T,'parties');
let ko=0;const ok=(n,v,d='')=>{if(!v)ko++;console.log((v?'ok ':'KO ')+n+(v?'':' '+JSON.stringify(d)))},pause=t=>new Promise(r=>setTimeout(r,t)),lire=f=>fs.readFileSync(f,'utf8'),la=f=>fs.existsSync(f);
for(const d of[L,M,P,path.join(S,'config')])fs.mkdirSync(d,{recursive:true});if(captures)fs.mkdirSync(captures,{recursive:true});
if(sauvegarde)fs.copyFileSync(sauvegarde,path.join(P,'save.hg'));
const steam=n=>fs.writeFileSync(path.join(S,'config','loginusers.vdf'),`"users"\n{\n"76561198000000001"\n{\n"PersonaName" "${n}"\n"MostRecent" "1"\n}\n}`);steam('Éclaireuse');
// Le faux GitHub : une archive par outil, et des pannes à la demande.
const Z={},archive=(n,fichiers)=>{const d=path.join(T,'z-'+n);for(const[f,t]of Object.entries(fichiers)){fs.mkdirSync(path.dirname(path.join(d,f)),{recursive:true});fs.writeFileSync(path.join(d,f),t)}const z=path.join(T,n+'.zip');fs.rmSync(z,{force:true});execFileSync('zip',['-qr',z,'.'],{cwd:d});return fs.readFileSync(z)};
const lance=n=>`#!/bin/sh\necho "$@" >> "${T}/lance-${n}"\n#${crypto.randomBytes(150000).toString('hex')}`;
const depots={'clement669/nms-save-editor':{v:'1.1.0',b:archive('sw',{'EditeurSauvegardeNMS.exe':lance('starwright'),'LISEZMOI.md':'lis','LICENSE':'l','donnees/icones.zip':'d','intrus.dll':'non','donnees/../piege.txt':'non'})},'clement669/nms-mod-config-menu':{v:'1.15.0',b:Buffer.from(lance('startuner')),exe:1},'clement669/stardex':{v:'1.1.0',b:archive('sx',{'Stardex.exe':lance('stardex'),'LISEZMOI.md':'x','LICENSE':'x'})},'clement669/asterhall':null};
let panne='',questions=0;const g=http.createServer((q,r)=>{const m=q.url.match(/^\/repos\/(.*)\/releases\/latest$/);if(m){questions++;const d=depots[m[1]];if(panne==='limite')return r.writeHead(403).end();if(!d)return r.writeHead(404).end('{}');
  return r.end(JSON.stringify({tag_name:'v'+d.v,published_at:'2026-12-28T10:00:00Z',body:'- Something new <b>here</b>.\n\nEn français :\n\n- Une nouveauté <b>ici</b>.',assets:[{size:d.b.length,digest:'sha256:'+(panne==='empreinte'?'0'.repeat(64):crypto.createHash('sha256').update(d.b).digest('hex')),browser_download_url:`http://127.0.0.1:${g.address().port}/${m[1]}/releases/download/v${d.v}/x.${d.exe?'exe':'zip'}`}]}))}
 const d=depots[q.url.split('/').slice(1,3).join('/')];if(panne==='coupure'){r.writeHead(200,{'Content-Length':d.b.length});r.write(d.b.subarray(0,1000));return setTimeout(()=>r.destroy(),50)}r.write(d.b.subarray(0,d.b.length>>1));setTimeout(()=>r.end(d.b.subarray(d.b.length>>1)),250)});
(async()=>{
 await new Promise(r=>g.listen(0,'127.0.0.1',r));
 const env={...process.env,ASTERHALL_ESSAI_DOSSIER:D,ASTERHALL_ESSAI_LIAISON:L,ASTERHALL_ESSAI_OUTILS:O,ASTERHALL_ESSAI_MAJ:'http://127.0.0.1:'+g.address().port},opt=['--sans-fenetre','--rester','--jeu',J,'--steam',S,'--sauvegardes',P];
 const ouvrir=async e=>{const s=spawn(prog,opt,{env:{...env,...e}});return[s,await new Promise((r,x)=>{s.stdout.once('data',d=>r(String(d).trim()));s.once('exit',()=>x(Error('le programme ne démarre pas')))})]};
 let[s,url]=await ouvrir({});const nav=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),erreurs=[];
 try{
  const p=await nav.newPage({viewport:{width:1280,height:860},locale:'fr-FR'});p.setDefaultTimeout(8000);p.on('pageerror',e=>erreurs.push(e.message));p.on('console',m=>m.type()==='error'&&!/409|403/.test(m.text())&&erreurs.push(m.text()));
  const va=async h=>{await p.evaluate(h=>location.hash=h,h);await pause(150)},cap=async n=>captures&&p.screenshot({path:path.join(captures,n+'.png')}),bulle=async(t,m=9000)=>{try{await p.waitForFunction(t=>document.getElementById('bulle').textContent.includes(t),t,{timeout:m});return true}catch{return false}},dit=()=>p.textContent('#bulle'),
   profil=()=>JSON.parse(lire(path.join(L,'profil.json'))),carte=r=>`.outil[data-role=${r}]`,attend=async(f,n=60)=>{for(let i=0;i<n;i++){try{if(await f())return true}catch{}await pause(150)}return false};
  await p.goto(url);await p.waitForSelector('body[data-pret]');
  // Première ouverture
  ok('clé retirée de l’adresse',!/[0-9A-F]{20}/.test(p.url()));ok('emplacement noté',lire(path.join(L,'launcher.txt'))===path.resolve(prog));ok('accueil sans outil',/Bienvenue, Éclaireuse/.test(await p.innerText('#annonce')),await p.innerText('#annonce'));
  ok('avatar dessiné et rangé',await attend(()=>la(path.join(L,'avatar.png'))&&profil().version===1,120));const png=fs.readFileSync(path.join(L,'avatar.png'));ok('avatar de 512 sur 512',png.readUInt32BE(16)===512&&png.readUInt32BE(20)===512);
  ok('profil de départ',(q=>q.pseudo==='Éclaireuse'&&q.origine==='steam'&&q.avatar==='personnage'&&q.suivre===true&&q.format===1)(profil()),profil());ok('avatar en haut',await attend(()=>p.$('#moi img')));await pause(500);await cap('1-bienvenue');
  if(partie!=='2'){
  // Installer les trois
  await p.click('[data-a=tout]');ok('avancement affiché',await attend(()=>p.evaluate(()=>[...document.querySelectorAll('[data-avance]')].some(b=>/%/.test(b.textContent)))));
  ok('trois outils installés',await attend(()=>p.evaluate(()=>etat.outils.every(o=>o.present&&o.ici)),100),await dit());
  ok('programmes à leur place',la(O+'/Starwright/Starwright.exe')&&la(O+'/Starwright/donnees/icones.zip')&&la(O+'/Startuner/Startuner.exe')&&la(O+'/Stardex/Stardex.exe'));ok('fichiers inconnus ignorés',!la(O+'/Starwright/intrus.dll')&&!la(O+'/Starwright/piege.txt'));ok('places notées',lire(L+'/companion.txt')===O+'/Stardex/Stardex.exe');ok('rien ne traîne',!fs.readdirSync(D).some(f=>/^telech/.test(f))&&!la(O+'/Starwright/nouvelle-version'));
  await pause(700);ok('tout est à jour',/Tout est à jour/.test(await p.innerText('#annonce')),await p.innerText('#annonce'));await cap('2-installe');
  // Ouvrir
  await p.click(carte('companion')+' [data-ouvre]');ok('outil ouvert',await attend(()=>la(T+'/lance-stardex')));ok('ouverture annoncée',await bulle('Stardex s’ouvre'));
  // Actualiser trouve une nouvelle version et un outil déplacé
  depots['clement669/stardex'].v='1.2.0';fs.rmSync(L+'/mod-settings.txt');const q0=questions;await p.click('#bact');await pause(250);ok('Actualiser tourne',await p.$('#bact.tourne'));ok('prisme en route',await p.evaluate(()=>getComputedStyle($('hero')).getPropertyValue('--tour'))!=='-120deg');
  ok('nouvelle version trouvée',await attend(()=>p.$('#bmaj.neuf')));ok('GitHub interrogé',questions===q0+4,questions-q0);ok('résultat dit',/1 trouvée/.test(await p.innerText('#bact')),await p.innerText('#bact'));ok('outil disparu vu',await p.$(carte('mod-settings')+'.absent'));ok('annonce de la version',/Stardex a une nouvelle version/.test(await p.innerText('#annonce')));
  await p.click('#bmaj');await pause(350);await cap('3-mises-a-jour');ok('liste des mises à jour',/1\.1\.0 vers 1\.2\.0/.test(await p.innerText('#maj')),await p.innerText('#maj'));
  await p.click('#maj [data-notes=companion]').catch(()=>{});await p.evaluate(()=>notes('companion'));ok('notes en français, sans balise',/Une nouveauté <b>ici/.test(await p.innerText('#boite'))&&!/Something/.test(await p.innerText('#boite')),await p.innerText('#boite'));await p.click('#boite [data-a=ferme]');
  // Pannes : rien ne change
  const avant=lire(O+'/Stardex/Stardex.exe');for(const[n,m]of[['empreinte','différent de celui publié'],['coupure','s’est interrompu']]){panne=n;await p.evaluate(()=>api('versions',{neuf:true}));await p.evaluate(()=>installer('companion'));ok('panne '+n+' expliquée',(await dit()).replace(/'/g,'’').includes(m),await dit());ok('panne '+n+' : rien n’a changé',lire(O+'/Stardex/Stardex.exe')===avant&&!la(O+'/Stardex/nouvelle-version')&&lire(O+'/Stardex/Stardex.exe.version')==='1.1.0')}
  panne='limite';await p.click('#bact');ok('GitHub saturé expliqué',await bulle('GitHub demande d’attendre'),await dit());ok('versions connues gardées',await p.$('#bmaj.neuf'));panne='';await pause(300);await p.click('#bact');await attend(()=>p.evaluate(()=>!enTrain));
  await p.click('#annonce [data-a=toutmaj]');ok('mise à jour faite',await attend(()=>lire(O+'/Stardex/Stardex.exe.version')==='1.2.0'));ok('en-tête apaisé',await attend(()=>p.evaluate(()=>!$('bmaj').classList.contains('neuf'))));
  // Un outil déjà là, ailleurs : mis à jour sur place, jamais retiré
  const A=path.join(T,'À moi','Startuner 1.exe');fs.mkdirSync(path.dirname(A));fs.writeFileSync(A,'vieux',{mode:0o755});fs.writeFileSync(A+'.version','1.14.0');fs.writeFileSync(L+'/mod-settings.txt',A);await p.click('#bact');ok('outil installé ailleurs vu',await attend(()=>p.$('#bmaj.neuf')));await p.click(carte('mod-settings')+' [data-inst]');ok('mis à jour sur place',await attend(()=>lire(A).startsWith('#!')));await pause(300);
  await p.click(carte('mod-settings')+' [data-plus]');ok('pas de retrait pour lui',!await p.$('#menu [data-retire]'));await p.keyboard.press('Escape');
  // Menu d'une carte : premier, retirer
  await p.click(carte('companion')+' [data-plus]');await pause(250);await cap('4-menu');ok('menu au clavier',await p.evaluate(()=>document.activeElement.closest('#menu')!=null));await p.click('#menu [data-premier]');ok('affiché en premier',await attend(()=>p.evaluate(()=>document.querySelector('.outil').dataset.role==='companion')));
  await pause(600);await p.click(carte('companion')+' [data-plus]');await p.click('#menu [data-retire]');ok('retrait confirmé d’abord',la(O+'/Stardex/Stardex.exe'));await p.click('#oui');ok('outil retiré',await attend(()=>!la(O+'/Stardex')));
  }
  if(partie!=='1'){
  // Mods
  await va('mods');await p.click('#p_mods [data-mod-pose=chantiers-express]');ok('mod posé',await attend(()=>fs.readdirSync(M).length===1&&p.$('#p_mods [data-mod-retire=chantiers-express]')));await cap('5-mods');await p.click('#p_mods [data-mod-retire]');await p.click('#oui');ok('mod retiré',await attend(()=>!fs.readdirSync(M).length));
  fs.mkdirSync(M+'/Vortex machin');fs.writeFileSync(M+'/Vortex machin/nmsMCM_infos.txt','@mod Logic Blocks\n');await p.evaluate(()=>relire());ok('mod installé autrement : respecté',/Vortex/.test(await p.innerText('#p_mods [data-mod=blocs-logiques]'))&&!await p.$('#p_mods [data-mod=blocs-logiques] [data-mod-pose],#p_mods [data-mod=blocs-logiques] [data-mod-retire]'));
  // Profil
  await va('profil');await p.waitForSelector('#buste canvas',{timeout:20000});await pause(700);await cap('6-profil');if(sauvegarde)ok('personnage lu dans la partie',await p.evaluate(()=>!!etat.personnage));
  let v=profil().version;await p.click('[data-av=korvax-2]');ok('tête choisie',await attend(()=>profil().avatar==='korvax-2'&&profil().version===v+1));v++;await p.click('[data-fond="#a3572b"]');ok('fond choisi',await attend(()=>profil().fond==='#a3572b'&&profil().version===v+1));
  await p.click('[data-a=hasard]');ok('pseudo au hasard',await attend(()=>profil().origine==='hasard'&&profil().pseudo!=='Éclaireuse'));await p.click('[data-a=steam]');ok('pseudo de Steam',await attend(()=>profil().pseudo==='Éclaireuse'));steam('Nouveau nom');await p.evaluate(()=>relire());ok('pseudo de Steam suivi',await attend(()=>p.evaluate(()=>etat.profil.pseudo==='Nouveau nom')));
  await p.fill('#pseudo','  <b>Zoé</b>   ✦ ');await p.keyboard.press('Enter');ok('pseudo écrit',await attend(()=>profil().pseudo==='<b>Zoé</b> ✦'),profil());ok('pseudo jamais lu comme une balise',await attend(async()=>!await p.$('#moi b,#plaque b b')&&/<b>Zoé/.test(await p.innerText('#plaque'))));
  // Starwright propose un avatar
  v=profil().version;const tenue=await p.evaluate(()=>POR.looks['gek-1']);fs.writeFileSync(L+'/avatar-propose.json',JSON.stringify({format:1,de:'Starwright',apparence:tenue}));ok('avatar de Starwright pris',await attend(()=>profil().avatar==='starwright'&&profil().version===v+1),profil());ok('proposition effacée',!la(L+'/avatar-propose.json'));ok('avatar de Starwright annoncé',await bulle('vient de Starwright'));
  fs.writeFileSync(L+'/avatar-propose.json','{"apparence":{"g":["<x>"]}}');await pause(800);ok('proposition abîmée ignorée',profil().version===v+1);
  if(sauvegarde){await p.click('[data-av=personnage]');ok('retour au personnage',await attend(()=>profil().avatar==='personnage'));await p.click('#suivre');ok('ne suit plus',await attend(()=>profil().suivre===false));}
  // Réglages
  await va('reglages');for(const[n,x]of[['theme','sombre'],['ambiance','boussole'],['texture','ciel'],['mouvement','aucun']]){await p.click(`[data-regle=${n}][data-valeur=${x}]`);ok('réglage '+n,await attend(()=>p.evaluate(([n,x])=>document.documentElement.dataset[n]===x,[n,x])))}await p.click('#rmods');await cap('7-reglages');await p.reload();await p.waitForSelector('body[data-pret]');ok('réglages gardés',await p.evaluate(()=>{const d=document.documentElement.dataset;return d.theme+d.ambiance+d.texture+d.mouvement==='sombreboussolecielaucun'&&$('a_mods').hidden}));
  // Contraste des textes, dans chaque ambiance et chaque thème
  const pales=await p.evaluate(async()=>{const c=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=s=>{c.fillStyle='#000';c.fillStyle=s;c.fillRect(0,0,1,1);return[...c.getImageData(0,0,1,1).data].slice(0,3)},lum=s=>rgb(s).map(x=>(x/=255)<=.03928?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0),r=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((x,y)=>y-x);return(x+.05)/(y+.05)},l=[],t=document.createElement('i');document.body.append(t);const val=v=>{t.style.color=`var(--${v})`;return getComputedStyle(t).color};
   for(const a of['aster','proue','cadran','boussole','braise'])for(const th of['clair','sombre']){Object.assign(document.documentElement.dataset,{ambiance:a,theme:th});for(const[x,y]of[['ink','bg'],['ink','panel'],['soft','bg'],['soft','panel'],['on','bg'],['on','panel'],['onink','on'],['sideink','side'],['sidesoft','side'],['sideink','side2'],['goldink','goldbg'],['red','panel']]){const q=r(val(x),val(y));if(q<4.5)l.push([a,th,x,y,+q.toFixed(2)])}}t.remove();appliquer();return l});ok('textes assez contrastés',!pales.length,pales);
  // Rien ne déborde
  for(const w of[1920,1280,1000,860,700,390]){await p.setViewportSize({width:w,height:860});const d=[];for(const h of['accueil','mods','profil','reglages']){await va(h);await pause(80);const x=await p.evaluate(()=>[...document.querySelectorAll('#top *,#page *')].filter(e=>e.checkVisibility()&&!e.closest('#hero')&&e.getBoundingClientRect().right>innerWidth+1).map(e=>e.className||e.tagName).slice(0,3).concat($('page').scrollWidth>$('page').clientWidth?['page']:[]));if(x.length)d.push([h,x])}ok('rien ne déborde à '+w,!d.length,d)}
  await p.setViewportSize({width:1280,height:860});
  // Une deuxième ouverture passe sa page
  const d2=spawnSync(prog,['--sans-fenetre','--page','profil'],{env,timeout:15000});ok('page demandée reçue',d2.status===0&&await attend(()=>/#profil$/.test(p.url()),15));spawnSync(prog,['--sans-fenetre','--page','../../x'],{env,timeout:15000});await pause(700);ok('page étrange ignorée',/#profil$/.test(p.url()));
  const b=new URL(url);ok('sans clé : refusé',(await fetch(b.origin+'/api/etat')).status===403);
  // Jeu ouvert : les mods attendent. Et sans Steam ni partie, tout marche encore.
  s.kill();await pause(500);for(const f of[P,S,D,L]){fs.rmSync(f,{recursive:true,force:true});fs.mkdirSync(f)}erreurs.splice(0,erreurs.length,...erreurs.filter(e=>!/ERR_CONNECTION|ERR_INCOMPLETE/.test(e)));[s,url]=await ouvrir({ASTERHALL_ESSAI_JEU_OUVERT:'1'});const n=await nav.newPage({viewport:{width:1280,height:860},locale:'fr-FR'});n.on('pageerror',e=>erreurs.push(e.message));await p.close();await n.goto(url);await n.waitForSelector('body[data-pret]');
  ok('pseudo inventé sans Steam',await attend(()=>/^\p{L}{4,}$/u.test(profil().pseudo)&&profil().origine==='hasard'));ok('avatar sans partie',await attend(()=>la(L+'/avatar.png'),120));await n.evaluate(()=>location.hash='mods');await pause(200);ok('jeu ouvert : mods bloqués',/est ouvert/.test(await n.innerText('#p_mods'))&&await n.isDisabled('#p_mods [data-mod-pose=chantiers-express]'));ok('jeu ouvert : pas de bouton pour le lancer',!await n.$('[data-a=jouer]'));
  ok('mod refusé par le programme aussi',/est ouvert/.test(await n.evaluate(()=>api('mod',{id:'chantiers-express'}).catch(e=>e.message))));
  }
  ok('aucune erreur dans la page',!erreurs.length,erreurs);
 }catch(e){ko++;console.log('KO',e.message.slice(0,900),erreurs)}finally{await nav.close();s.kill();g.close()}
 fs.rmSync(T,{recursive:true,force:true});console.log('échecs',ko);process.exit(ko?1:0);
})();
