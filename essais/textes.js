// Relève tous les textes français de l'interface et du programme, et vérifie les traductions.
// node essais/textes.js : contrôle ui/langues/*.json. Avec un nom de fichier : y écrit la liste des textes à traduire.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..'),textes=new Map,noter=(t,o)=>{if(t&&!textes.has(t))textes.set(t,o)};
// Un gabarit $t`…` : chaque ${…} devient {0}, {1}…, comme dans langue.js. Rend la position de fin.
function gabarit(s,i){let t='',n=0;for(;s[i]!=='`';i++){if(s[i]==='$'&&s[i+1]==='{'){let p=1;t+='{'+n+++'}';for(i+=2;p;i++){if(s[i]==='`')[,i]=gabarit(s,i+1);else if(s[i]==='{')p++;else if(s[i]==='}')p--}i--}else t+=s[i]}return[t,i]}
for(const f of fs.readdirSync(path.join(R,'ui')).filter(f=>f.endsWith('.js')&&!/three|langue\.js/.test(f))){const s=fs.readFileSync(path.join(R,'ui',f),'utf8');for(const m of s.matchAll(/\$t`/g))noter(gabarit(s,m.index+3)[0],f)}
// Les refus du programme : "a" + nom + "b" devient a{0}b. Un même refus peut avoir un nom ou un nombre à l'intérieur.
for(const f of fs.readdirSync(R).filter(f=>f.endsWith('.cs'))){const s=fs.readFileSync(path.join(R,f),'utf8');for(const m of s.matchAll(/new Refus\(((?:"(?:[^"\\]|\\.)*"|[^"()]|\([^()]*\))*)\)/g)){let n=0;const t=m[1].split(/("(?:[^"\\]|\\.)*")/).map(x=>x[0]==='"'?JSON.parse(x):/[\w]/.test(x)?'{'+n+++'}':'').join('');if(t!=='{0}')noter(t.replace(/'/g,'’'),f)}}
for(const t of['Demande incomprise.','Demande incomprise. ({0})','Windows a refusé l’accès à un fichier. ({0})'])noter(t,'Programme.cs');
const cles=[...textes.keys()];if(process.argv[2]){fs.writeFileSync(process.argv[2],JSON.stringify(Object.fromEntries(textes),null,1));console.log(cles.length,'textes');process.exit()}
let ko=0;for(const l of['en','es','pt','de']){const f=path.join(R,'ui','langues',l+'.json');let d;try{d=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){ko++;console.log('KO',l,e.message);continue}
 const trous=t=>(t.match(/\{\d\}/g)||[]).sort().join(),manque=cles.filter(k=>!d[k]),trop=Object.keys(d).filter(k=>!textes.has(k)),faux=cles.filter(k=>d[k]&&trous(k)!==trous(d[k])),html=cles.filter(k=>d[k]&&/[<>"]/.test(d[k]));
 for(const[n,x]of Object.entries({manque,trop,'{} différents':faux,'signes interdits':html}))if(x.length){ko++;console.log('KO',l,n,x)}if(!manque.length&&!faux.length)console.log('ok',l,cles.length,'textes')}
process.exit(ko?1:0);
