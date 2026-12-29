// Sous Windows : la fenêtre s'ouvre, les outils se trouvent, s’installent et se retirent, une page demandée arrive, puis Asterhall s'installe la version suivante et redémarre.
// node essais/windows.mjs <dossier de départ> <archive .zip de la version 9.9.9> <dossier des captures>
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import http from 'node:http';import crypto from 'node:crypto';import {spawn,spawnSync,execFileSync} from 'node:child_process';
const [,,avant,archive,captures]=process.argv,T=fs.mkdtempSync(path.join(os.tmpdir(),'asterhall-')),A=path.join(T,'Dossier avec é et espaces'),exe=path.join(A,'Asterhall.exe'),zip=fs.readFileSync(archive),h=b=>crypto.createHash('sha256').update(b).digest('hex');
fs.mkdirSync(A);fs.mkdirSync(captures,{recursive:true});for(const f of['Asterhall.exe','LISEZMOI.md','LICENCES-TIERS.md','LICENSE'])fs.copyFileSync(path.join(avant,f),path.join(A,f));
// Le faux GitHub publie Asterhall 9.9.9 et un faux Startuner 1.15.0
const J=path.join(T,'jeu'),faux=path.join(T,'faux.exe');fs.mkdirSync(path.join(J,'GAMEDATA','MODS'),{recursive:true});
const ps=c=>execFileSync('powershell',['-NoProfile','-Command',c],{encoding:'utf8'}).trim();ps(`Add-Type -OutputAssembly '${faux}' -OutputType WindowsApplication -ReferencedAssemblies System.Windows.Forms '[assembly: System.Reflection.AssemblyFileVersion("1.15.0.0")] public static class F { [System.STAThread] public static void Main() { System.Windows.Forms.Application.Run(new System.Windows.Forms.Form { Text = "Faux" }); } }'`);
const sorties={'asterhall-nms/asterhall':['9.9.9',zip,'zip'],'clement669/nms-mod-config-menu':['1.15.0',fs.readFileSync(faux),'exe']},g=http.createServer((q,r)=>{
 // Asterhall a changé de compte : l'ancienne adresse redirige, et le fichier est annoncé à la nouvelle
 if(q.url==='/repos/clement669/asterhall/releases/latest')return r.writeHead(301,{Location:'/repositories/7/releases/latest'}).end();
 if(q.url==='/repositories/7/releases/latest')q.url='/repos/asterhall-nms/asterhall/releases/latest';
 const m=q.url.match(/^\/repos\/(.*)\/releases\/latest$/),n=m?m[1]:q.url.split('/').slice(1,3).join('/'),x=sorties[n];if(!x)return r.writeHead(404).end('{}');
 r.end(m?JSON.stringify({tag_name:'v'+x[0],body:'',assets:[{size:x[1].length,digest:'sha256:'+h(x[1]),browser_download_url:`http://127.0.0.1:${g.address().port}/${n}/releases/download/v${x[0]}/x.${x[2]}`}]}):x[1])});await new Promise(r=>g.listen(0,'127.0.0.1',r));
const cle='essai'.repeat(6),port=45881,u='http://127.0.0.1:'+port,env={...process.env,ASTERHALL_ESSAI_MAJ:'http://127.0.0.1:'+g.address().port},L=path.join(process.env.LOCALAPPDATA,'NMS Tools'),D=path.join(process.env.LOCALAPPDATA,'Asterhall');
let ko=0;const ok=(n,v,d='')=>{if(!v)ko++;console.log((v?'ok ':'KO ')+n+(v?'':' '+d))},pause=t=>new Promise(r=>setTimeout(r,t));
const api=async(p,corps)=>{const r=await fetch(u+'/api/'+p,{method:corps?'POST':'GET',headers:{'X-Cle':cle},body:corps&&JSON.stringify(corps)}),j=await r.json();if(!r.ok)throw Error(j.erreur);return j};
const attendre=async(f,n=60)=>{for(let i=0;i<n;i++){try{const v=await f();if(v)return v}catch{}await pause(500)}return null};
const titre=()=>ps('Get-Process Asterhall -ErrorAction SilentlyContinue | % { $_.MainWindowTitle }');
const capture=n=>ps(`Add-Type -A System.Windows.Forms,System.Drawing; $b=[Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object Drawing.Bitmap $b.Width,$b.Height; [Drawing.Graphics]::FromImage($i).CopyFromScreen(0,0,0,0,$i.Size); $i.Save('${path.resolve(captures,n+'.png')}')`);
const journal=()=>{const f=path.join(D,'erreur.txt');if(fs.existsSync(f)){ko++;console.log('KO journal',fs.readFileSync(f,'utf8'))}};
const s=spawn(exe,['--port',port,'--cle',cle,'--jeu',J],{stdio:'ignore',env});let arret=null;s.once('exit',c=>arret=c);
if(!await attendre(()=>api('ici'))){console.log('KO ne démarre pas',arret);journal();process.exit(1)}
ok('fenêtre ouverte',await attendre(()=>/Asterhall/.test(titre()),30));await pause(4000);capture('1-accueil');journal();
ok('emplacement noté',fs.realpathSync.native(fs.readFileSync(path.join(L,'launcher.txt'),'utf8'))===fs.realpathSync.native(exe));
// Startuner, imité par une petite fenêtre : absent, installé depuis le faux GitHub, lancé, ramené devant, protégé tant qu'il est ouvert, puis retiré
const dit=async p=>{try{await p;return''}catch(e){return e.message}},etatDe=async r=>(await api('etat')).outils.find(o=>o.role===r),pose=path.join(process.env.LOCALAPPDATA,'Programs','Asterhall','Startuner','Startuner.exe');
fs.rmSync(path.join(L,'mod-settings.txt'),{force:true});ok('outil absent',(await api('ouvrir',{role:'mod-settings'})).etat==='absent'&&!(await etatDe('mod-settings')).present);
ok('versions trouvées',(await api('versions',{neuf:true})).versions['mod-settings']?.version==='1.15.0');await api('installer',{role:'mod-settings'});const o=await etatDe('mod-settings');ok('outil installé, version lue dans le programme',o.present&&o.ici&&o.version==='1.15.0'&&fs.existsSync(pose),JSON.stringify(o));
ok('outil lancé',(await api('ouvrir',{role:'mod-settings'})).etat==='lance');await pause(4000);ok('outil ramené devant',(await api('ouvrir',{role:'mod-settings'})).etat==='devant');ok('outil ouvert : ni retiré ni remplacé',/est ouvert/.test(await dit(api('retirer',{role:'mod-settings'})))&&fs.existsSync(pose));
ps(`Get-Process | ? Path -eq '${pose}' | Stop-Process`);await pause(1500);const re=await dit(api('retirer',{role:'mod-settings'}));ok('outil retiré',!re&&!fs.existsSync(path.dirname(pose)),re);
// Le profil est rangé pour les autres outils
ok('profil et avatar rangés',await attendre(()=>fs.existsSync(path.join(L,'profil.json'))&&fs.existsSync(path.join(L,'avatar.png')),60));const pr=JSON.parse(fs.readFileSync(path.join(L,'profil.json'),'utf8'));ok('pseudo de départ',pr.pseudo&&pr.format===1,JSON.stringify(pr));
fs.writeFileSync(path.join(L,'avatar-propose.json'),JSON.stringify({format:1,de:'Starwright',apparence:{g:['GEK','GEK_HEAD_2'],t:{},c:{},o:{},s:1}}));ok('avatar proposé reçu',await attendre(()=>JSON.parse(fs.readFileSync(path.join(L,'profil.json'),'utf8')).avatar==='starwright',40));
// Un mod, dans un faux jeu
const M=path.join(J,'GAMEDATA','MODS');await api('mod',{id:'chantiers-express'});ok('mod posé',fs.readdirSync(M).length===1);await api('mod',{id:'chantiers-express',action:'retirer'});ok('mod retiré',!fs.readdirSync(M).length);
// Une deuxième ouverture passe sa page à la première, qui revient devant
const d=spawnSync(exe,['--page','profil'],{env,timeout:20000});ok('deuxième ouverture arrêtée',d.status===0,d.status);
const devant=()=>ps(`Add-Type -Name V -Namespace E -MemberDefinition '[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();'; @(Get-Process Asterhall | ? { $_.MainWindowHandle -eq [E.V]::GetForegroundWindow() }).Count`);ok('fenêtre revenue devant',await attendre(()=>devant()==='1',6));
await pause(6000);capture('2-profil');
// Mise à jour
const debut=h(fs.readFileSync(exe));ok('nouvelle version vue',(await api('versions',{neuf:true})).versions.launcher?.version==='9.9.9');await api('installer',{role:'launcher'});
ok('nouvelle version lancée',await attendre(async()=>(await api('ici')).actuelle==='9.9.9'));ok('application remplacée',h(fs.readFileSync(exe))!==debut);ok('fenêtre rouverte',await attendre(()=>/Asterhall/.test(titre()),30));await pause(4000);capture('3-mise-a-jour');
ok('anciens fichiers effacés',!fs.readdirSync(A).some(f=>f.endsWith('.ancien')));
ps('Get-Process Asterhall | % { $_.CloseMainWindow() }');ok('s’arrête avec sa fenêtre',await attendre(async()=>{try{await fetch(u);return false}catch{return true}},20));
journal();g.close();console.log('échecs',ko);process.exit(ko?1:0);
