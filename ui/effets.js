/* Les petits effets : la lumière qui suit la souris, l'inclinaison des cartes, les étincelles, les textures et les changements de couleurs. */
const mouvement=()=>document.documentElement.dataset.mouvement,calme=()=>mouvement()==='aucun';
const svgCss=(l,h,s)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}" viewBox="0 0 ${l} ${h}">${s}</svg>`)}")`;
const TEXTURES=(()=>{
 // Facettes : le réseau de triangles du prisme. Ciel : des étoiles semées toujours de la même façon. Grain : un papier très fin.
 let g=7;const h=()=>(g=g*16807%2147483647)/2147483647,L=84,H=145.5,p=[];for(const[x,y]of[[0,0],[L/2,H/2]])p.push(`M${x} ${y}h${L}M${x} ${y}l${L/2} ${H/2}M${x+L} ${y}l${-L/2} ${H/2}`);
 const facettes=svgCss(L,H,`<path d="${p.join('')}M0 ${H/2}h${L}M0 ${H/2}L${-L/2} ${H}M0 ${H/2}l${L/2} ${H/2}M${L} ${H/2}l${-L/2} ${H/2}M0 ${H/2}l${L/2} ${-H/2}" fill="none" stroke="#000" stroke-width="1"/>`);
 const ciel=svgCss(420,420,Array.from({length:64},()=>{const x=h()*420,y=h()*420,r=h();return r>.9?`<path d="M${x} ${y-7}l1.6 5.4 5.4 1.6-5.4 1.6-1.6 5.4-1.6-5.4-5.4-1.6 5.4-1.6z"/>`:`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.6+r*1.1).toFixed(2)}"/>`}).join(''));
 const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),d=x.createImageData(160,160);for(let i=0;i<d.data.length;i+=4){d.data[i+3]=h()*h()*150}x.putImageData(d,0,0);
 return{facettes,ciel,grain:`url(${c.toDataURL()})`,aucune:'none'}})();
/* Une gravure par outil, sur le haut de sa carte. */
const MOTIFS={
 coque:svgCss(480,120,`<g fill="none" stroke="#fff" stroke-width="1.5">${Array.from({length:15},(_,i)=>`<path d="M${i*40-60} 130L${i*40} 60l60 70M${i*40-60} 95L${i*40} 25l60 70"/>`).join('')}</g>`),
 graduations:svgCss(480,120,`<g fill="none" stroke="#fff" stroke-width="1.5">${Array.from({length:61},(_,i)=>{const a=Math.PI+i*Math.PI/60,q=i%5?148:132;return`<path d="M${(240+Math.cos(a)*q).toFixed(1)} ${(176+Math.sin(a)*q).toFixed(1)}L${(240+Math.cos(a)*164).toFixed(1)} ${(176+Math.sin(a)*164).toFixed(1)}"/>`}).join('')}<circle cx="240" cy="176" r="172"/><circle cx="240" cy="176" r="112"/><circle cx="240" cy="176" r="206"/></g>`),
 rayons:svgCss(480,120,`<g fill="none" stroke="#fff" stroke-width="1.5">${Array.from({length:32},(_,i)=>{const a=i*Math.PI/16,q=i%4?70:34;return`<path d="M${(240+Math.cos(a)*q).toFixed(1)} ${(60+Math.sin(a)*q).toFixed(1)}L${(240+Math.cos(a)*280).toFixed(1)} ${(60+Math.sin(a)*280).toFixed(1)}"/>`}).join('')}<circle cx="240" cy="60" r="34"/><circle cx="240" cy="60" r="70"/><circle cx="240" cy="60" r="130"/></g>`)};
for(const[k,v]of Object.entries(MOTIFS))document.documentElement.style.setProperty('--m-'+k,v);

/* La souris éclaire toutes les cartes proches, pas seulement celle qu'elle touche. */
let px=-999,py=-999,prevuS=0;
function eclairer(){prevuS=0;for(const e of document.querySelectorAll('.vif,#hero,.btn')){if(!e.offsetParent)continue;const r=e.getBoundingClientRect(),x=px-r.left,y=py-r.top;if(x<-260||y<-260||x>r.width+260||y>r.height+260){if(e.dataset.lum){delete e.dataset.lum;e.style.removeProperty('--mx')}continue}
  e.dataset.lum=1;e.style.setProperty('--mx',x.toFixed(0)+'px');e.style.setProperty('--my',y.toFixed(0)+'px');
  if(e.classList.contains('penche')){const d=x>0&&y>0&&x<r.width&&y<r.height&&mouvement()==='complet';e.style.setProperty('--ry',d?((x/r.width-.5)*5).toFixed(2)+'deg':'0deg');e.style.setProperty('--rx',d?((.5-y/r.height)*4).toFixed(2)+'deg':'0deg');e.style.setProperty('--px',d?((x/r.width-.5)*8).toFixed(1)+'px':'0px');e.style.setProperty('--py',d?((y/r.height-.5)*6).toFixed(1)+'px':'0px')}}}
addEventListener('pointermove',e=>{px=e.clientX;py=e.clientY;if(!prevuS&&!calme())prevuS=requestAnimationFrame(eclairer)},{passive:true});
document.addEventListener('pointerleave',()=>{px=py=-999;eclairer()});

/* Une gerbe de petites étoiles dorées : quelque chose vient de réussir. */
function etincelles(e,n=14){if(calme()||!e)return;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 for(let i=0;i<n;i++){const s=document.createElement('i');s.className='etincelle';document.body.append(s);const a=i/n*6.283+Math.random()*.5,d=46+Math.random()*64,t=.5+Math.random()*.9;
  s.animate([{transform:`translate(${x}px,${y}px) scale(0) rotate(0deg)`,opacity:1},{transform:`translate(${x+Math.cos(a)*d*.8}px,${y+Math.sin(a)*d*.8}px) scale(${t}) rotate(90deg)`,opacity:1,offset:.45},{transform:`translate(${x+Math.cos(a)*d}px,${y+Math.sin(a)*d+26}px) scale(0) rotate(180deg)`,opacity:0}],{duration:700+Math.random()*350,easing:'cubic-bezier(.15,.7,.3,1)'}).onfinish=()=>s.remove()}}

/* Change l'écran d'un coup. rond : le nouvel aspect s'ouvre en cercle depuis la souris ; sinon, les cartes glissent à leur nouvelle place. */
async function basculer(f,rond){if(!document.startViewTransition||calme()){await f();return}
 const d=document.documentElement;d.dataset.passage=rond?'rond':'place';d.style.setProperty('--ox',(px<0?innerWidth/2:px)+'px');d.style.setProperty('--oy',(py<0?0:py)+'px');
 const t=document.startViewTransition(f);t.ready.catch(()=>{});try{await t.finished}catch{}finally{delete d.dataset.passage}}
