// Sous Windows, avec les vrais programmes publiés : le joueur a la version d'avant d'Asterhall et d'anciennes versions des trois outils, rangées où il veut.
// Il remplace Asterhall à la main, puis met tout à jour depuis lui, avec le vrai GitHub. Avec « faux », un serveur local le remplace.
// node essais/passage.mjs <dossier de la nouvelle version> [faux]
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import http from 'node:http';import crypto from 'node:crypto';import {spawn,execFileSync} from 'node:child_process';
const neuve=process.argv[2],T=fs.mkdtempSync(path.join(os.tmpdir(),'passage-')),LA=process.env.LOCALAPPDATA,L=path.join(LA,'NMS Tools'),D=path.join(LA,'Asterhall'),J=path.join(T,'jeu'),M=path.join(J,'GAMEDATA','MODS');
let ko=0;const ok=(n,v,d='')=>{if(!v)ko++;console.log((v?'ok ':'KO ')+n+(v?'':' '+d))},pause=t=>new Promise(r=>setTimeout(r,t)),ps=c=>execFileSync('powershell',['-NoProfile','-Command',c],{encoding:'utf8'}).trim(),h=b=>crypto.createHash('sha256').update(b).digest('hex');
const attendre=async(f,n=60)=>{for(let i=0;i<n;i++){try{const v=await f();if(v)return v}catch{}await pause(500)}return null};
const publiees=d=>JSON.parse(execFileSync('gh',['api',`repos/asterhall-nms/${d}/releases?per_page=10`],{encoding:'utf8'})).filter(r=>!r.draft&&!r.prerelease&&r.assets.length).map(r=>({v:r.tag_name.replace(/^v/,''),nom:r.assets[0].name,url:r.assets[0].browser_download_url}));
const prendre=async x=>Buffer.from(await (await fetch(x.url)).arrayBuffer()),ouvrir=(b,nom,ou)=>{fs.mkdirSync(ou,{recursive:true});if(nom.endsWith('.exe'))return fs.writeFileSync(path.join(ou,nom),b);const z=path.join(T,'z.zip');fs.writeFileSync(z,b);execFileSync('C:\\Windows\\System32\\tar.exe',['-xf',z,'-C',ou])};
for(const x of[D,L])fs.rmSync(x,{recursive:true,force:true,maxRetries:12,retryDelay:300}); // la fenêtre de l'essai d'avant finit de se fermer
fs.mkdirSync(M,{recursive:true});fs.mkdirSync(L,{recursive:true});

// Ce que le joueur a déjà
const outils=[['save-editor','starwright','starwright'],['mod-settings','startuner','startuner'],['companion','stardex','stardex']],sert={};
const [asterhall]=publiees('asterhall').filter(x=>x.v==='1.0.1'),A=path.join(T,'Mes outils','Asterhall');
await Promise.all([prendre(asterhall).then(b=>ouvrir(b,'a.zip',A)),...outils.map(async o=>{const l=publiees(o[1]),avant=l.find(x=>x.v.split('.').slice(0,2).join()!==l[0].v.split('.').slice(0,2).join())??l[1],[b,n]=await Promise.all([prendre(avant),prendre(l[0])]);
 const ou=path.join(T,'Mes outils',o[2]);if(avant.nom.endsWith('.exe'))ouvrir(b,avant.nom,ou);else{const z=path.join(T,o[2]+'.zip');fs.mkdirSync(ou,{recursive:true});fs.writeFileSync(z,b);execFileSync('C:\\Windows\\System32\\tar.exe',['-xf',z,'-C',ou])}
 const exe=path.join(ou,fs.readdirSync(ou).find(f=>f.endsWith('.exe')));fs.writeFileSync(path.join(L,o[0]+'.txt'),exe);Object.assign(o,{exe,avant:avant.v,apres:l[0].v});sert['asterhall-nms/'+o[2]]={v:l[0].v,b:n,ext:l[0].nom.slice(-3)};console.log(o[2],avant.v,'vers',l[0].v)})]);

const g=http.createServer((q,r)=>{const m=q.url.match(/^\/repos\/(.*)\/releases\/latest$/),n=m?m[1]:q.url.split('/').slice(1,3).join('/'),x=sert[n];if(!x)return r.writeHead(404).end('{}');
 r.end(m?JSON.stringify({tag_name:'v'+x.v,body:'',assets:[{size:x.b.length,digest:'sha256:'+h(x.b),browser_download_url:`http://127.0.0.1:${g.address().port}/${n}/releases/download/v${x.v}/x.${x.ext}`}]}):x.b)});await new Promise(r=>g.listen(0,'127.0.0.1',r));
const cle='passage'.repeat(5),port=45882,u='http://127.0.0.1:'+port,env={...process.env,...process.argv[3]==='faux'?{ASTERHALL_ESSAI_MAJ:'http://127.0.0.1:'+g.address().port}:{}};
const api=async(p,corps)=>{const r=await fetch(u+'/api/'+p,{method:corps?'POST':'GET',headers:{'X-Cle':cle},body:corps&&JSON.stringify(corps)}),j=await r.json();if(!r.ok)throw Error(j.erreur);return j};
const demarrer=async()=>{const s=spawn(path.join(A,'Asterhall.exe'),['--port',port,'--cle',cle,'--jeu',J],{stdio:'ignore',env});ok('Asterhall démarre',await attendre(()=>api('ici')));return s},arreter=async s=>{s.kill();await attendre(async()=>{try{await fetch(u);return false}catch{return true}})};
const outil=async r=>(await api('etat')).outils.find(o=>o.role===r),mod=async()=>(await api('etat')).mods.find(m=>m.id==='blocs-logiques');

// Avec la 1.0.1 publiée
let s=await demarrer();ok('version d’avant',(await api('ici')).actuelle==='1.0.1');await api('mod',{id:'blocs-logiques'});ok('Blocs Logiques posé par la 1.0.1',fs.readdirSync(M).join()==='Blocs Logiques');await arreter(s);
// Remplacée à la main
// Windows garde le programme verrouillé un instant après son arrêt.
for(const f of['Asterhall.exe','LISEZMOI.md','LICENCES-TIERS.md','LICENSE'])ok(f+' copié',await attendre(()=>{fs.copyFileSync(path.join(neuve,f),path.join(A,f));return true},20));
s=await demarrer();ok('version remplacée à la main',(await api('ici')).actuelle!=='1.0.1');
const m=await mod();ok('ancien nom reconnu',m.etat==='ancien'&&m.renomme,JSON.stringify(m));await api('mod',{id:'blocs-logiques',action:'remplacer'});ok('Asterhall Circuits a pris la place',fs.readdirSync(M).join()==='Asterhall Circuits'&&(await mod()).etat==='ici',fs.readdirSync(M));
const rep=await api('versions',{neuf:true}),vs=rep.versions;ok('GitHub répond pour tous',!rep.erreur,rep.erreur);ok('Asterhall trouve sa propre page',!!vs.launcher||process.argv[3]==='faux',JSON.stringify(rep).slice(0,300));
for(const o of outils){const[r,,nom]=o,a=await outil(r);ok(nom+' : trouvé où il est',a.present&&!a.ici&&a.version===o.avant,JSON.stringify(a));ok(nom+' : nouvelle version vue',vs[r]?.version===o.apres,JSON.stringify(vs[r]));
 const e=await api('installer',{role:r}).then(()=>'',e=>e.message),b=await outil(r);ok(nom+' : mis à jour sur place',!e&&b.present&&b.version===o.apres&&fs.existsSync(o.exe),e+JSON.stringify(b));ok(nom+' : rien ne traîne',!fs.readdirSync(path.dirname(o.exe)).some(f=>/ancien$|nouvelle-version/.test(f)),fs.readdirSync(path.dirname(o.exe)))}
for(const o of outils){const e=await api('ouvrir',{role:o[0]}).then(x=>x.etat,e=>e.message);await pause(6000);const n=ps(`@(Get-Process | ? Path -eq '${o.exe}').Count`);ok(o[2]+' : s’ouvre après la mise à jour',e==='lance'&&n!=='0',e+' '+n);ps(`Get-Process | ? Path -eq '${o.exe}' | Stop-Process -Force`)}
await arreter(s);const err=path.join(D,'erreur.txt');if(fs.existsSync(err)){ko++;console.log('KO journal',fs.readFileSync(err,'utf8'))}
g.close();console.log('échecs',ko);process.exit(ko?1:0);
