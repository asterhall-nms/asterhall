/* Le prisme, vivant : un cube vu par la pointe, une face par outil, et l'étoile devant. Il s'incline vers la souris, et tourne pour amener la face d'un outil derrière le texte.
   Le fond de l'affiche tourne avec lui : c'est la même valeur, --tour, qui conduit les deux. */
const Prisme=(()=>{
 let R,S,cam,cube,etoile,halo,poussiere,hote,affiche,actif=false,tourne=false,angle=0,cible=0,vitesse=0,ix=0,iy=0,cx=0,cy=0,elan=0,feu=0,avant=0,repos=0,travail=false;
 const doux=()=>document.documentElement.dataset.mouvement;
 function matieres(){
  // une tôle brossée : le même dessin donne le grain, le relief et les reflets
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#9a9a9a';x.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){const v=110+Math.random()*90|0;x.strokeStyle=`rgba(${v},${v},${v},.28)`;x.beginPath();const a=Math.random()*256,b=Math.random()*256,l=20+Math.random()*90;x.moveTo(a,b);x.lineTo(a+l,b+l*.03);x.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
 function decor(){const s=new THREE.Scene,pan=(c,k,w,h,...p)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.background=new THREE.Color(0x0d1020);pan(0xfff0d8,7,7,7,8,12,12);pan(0x9fd0ff,3,12,3,-14,6,9);pan(0xffd9a0,2,3,12,12,-4,8);pan(0xffffff,1.4,26,2,0,-9,12);
  const G=new THREE.PMREMGenerator(R),t=G.fromScene(s,.02).texture;G.dispose();return t}
 function batir(){
  R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.outputEncoding=THREE.sRGBEncoding;R.setPixelRatio(Math.min(devicePixelRatio,2));hote.append(R.domElement);
  S=new THREE.Scene;cam=new THREE.PerspectiveCamera(26,1,.1,30);cam.position.z=6.6;const env=decor(),grain=matieres();
  S.add(new THREE.AmbientLight(0xffffff,.42));const l=new THREE.DirectionalLight(0xfff2de,.95);l.position.set(2,3.4,5);S.add(l);const l2=new THREE.DirectionalLight(0x8fb8ff,.4);l2.position.set(-4,-1,3);S.add(l2);
  cube=new THREE.Group;S.add(cube);const V=(k,z,r=1)=>new THREE.Vector3(Math.sin(k*Math.PI/3)*r,Math.cos(k*Math.PI/3)*r,z),O=new THREE.Vector3(0,0,1.06),H=[0,1,2,3,4,5].map(k=>V(k,k%2?.354:-.354,k%2?1:.965)),fond=new THREE.Vector3(0,0,-1.06);
  const tri=(a,b,c,coul)=>{const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute([a,b,c].flatMap(p=>[p.x,p.y,p.z]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1.2,0,.6,1.2],2));g.computeVertexNormals();
   cube.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color(coul).convertSRGBToLinear(),roughness:.66,metalness:.3,roughnessMap:grain,bumpMap:grain,bumpScale:.006,envMap:env,envMapIntensity:.8,side:THREE.DoubleSide})))};
  // dans l'ordre du logo : vert en haut, bleu à droite, prune à gauche
  [[5,0,1,SUITE[0]],[1,2,3,SUITE[1]],[3,4,5,SUITE[2]]].forEach(([a,b,c,o])=>{tri(O,H[b],H[a],o.k[0]);tri(O,H[c],H[b],o.k[1])});
  for(let k=0;k<6;k++)tri(fond,H[k],H[(k+1)%6],'#1b2140');
  const ivoire=new THREE.MeshStandardMaterial({color:0xf4faf7,roughness:.35,metalness:.1,envMap:env});for(const k of[1,3,5]){const d=H[k].clone().sub(O),m=new THREE.Mesh(new THREE.CylinderGeometry(.036,.036,d.length(),10),ivoire);m.position.copy(O).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());cube.add(m)}
  // l'étoile : huit pointes en alternance, un sommet devant et un derrière
  const p=[],P=[0,1,2,3,4,5,6,7].map(k=>V(k*.75,0,k%2?.225:.62));for(let k=0;k<8;k++){const a=P[k],b=P[(k+1)%8];p.push(0,0,.17,b.x,b.y,0,a.x,a.y,0,0,0,-.17,a.x,a.y,0,b.x,b.y,0)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();etoile=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color('#ffbf3f').convertSRGBToLinear(),emissive:new THREE.Color('#d98a12').convertSRGBToLinear(),emissiveIntensity:.35,roughness:.28,metalness:.55,envMap:env,envMapIntensity:1.5}));etoile.position.z=1.32;S.add(etoile);
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),r=x.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,214,130,.9)');r.addColorStop(.3,'rgba(255,191,63,.28)');r.addColorStop(1,'rgba(255,191,63,0)');x.fillStyle=r;x.fillRect(0,0,128,128);const lueur=new THREE.CanvasTexture(c);
  halo=new THREE.Sprite(new THREE.SpriteMaterial({map:lueur,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));halo.position.z=1.28;S.add(halo);
  const n=54,q=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*6.283,d=1.15+Math.random()*1.5;q[i*3]=Math.sin(a)*d*1.35;q[i*3+1]=Math.cos(a)*d*.8;q[i*3+2]=Math.random()*3-1.2}
  const w=new THREE.BufferGeometry;w.setAttribute('position',new THREE.BufferAttribute(q,3));poussiere=new THREE.Points(w,new THREE.PointsMaterial({map:lueur,size:.075,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));S.add(poussiere)}
 function image(t){
  if(!actif||document.hidden||!hote.offsetParent){tourne=false;return}
  const d=Math.min(.05,(t-avant)/1000||.016);avant=t;const m=doux();
  // un ressort pour l'angle, un suivi simple pour l'inclinaison
  if(m==='aucun'){angle=cible;vitesse=0;ix=iy=elan=0}else{if(travail)cible+=d*170;vitesse+=((cible-angle)*26-vitesse*8.5)*d;angle+=vitesse*d;const k=1-Math.exp(-d*7),f=m==='doux'?.45:1;ix+=(cx*f-ix)*k;iy+=(cy*f-iy)*k;elan*=Math.exp(-d*2.2);if(elan<.01)elan=0}
  feu*=Math.exp(-d*2.4);affiche.style.setProperty('--tour',angle.toFixed(2)+'deg');
  if(R){const o=m==='complet'?Math.sin(t/1700)*.035:0,l=hote.clientWidth,h=hote.clientHeight,z=R.getSize(new THREE.Vector2);if(z.x!==l||z.y!==h){R.setSize(l,h,false);cam.aspect=l/h;cam.updateProjectionMatrix()}
   cube.rotation.set(iy*.3+o,ix*.32+elan*6.283,-angle*Math.PI/180,'XYZ');cube.position.y=o*.6;etoile.position.set(ix*.16,-iy*.13+o*1.1,1.32+feu*.25);etoile.rotation.set(iy*.4,ix*.45,-vitesse*.0022);etoile.scale.setScalar(1+feu*.22);halo.position.set(etoile.position.x,etoile.position.y,1.2);halo.scale.setScalar(1.5+feu*2.2);halo.material.opacity=.55+feu*.45;
   poussiere.rotation.z=-angle*Math.PI/900+(m==='complet'?t/60000:0);poussiere.position.set(ix*-.22,iy*.16,0);R.render(S,cam)}
  else hote.style.transform=`translate(-50%,-50%) rotate(${angle}deg)`;
  const bouge=Math.abs(cible-angle)>.05||Math.abs(vitesse)>.2||elan||feu>.01||Math.abs(cx*(m==='doux'?.45:1)-ix)>.002||Math.abs(cy*(m==='doux'?.45:1)-iy)>.002;repos=bouge?0:repos+d;
  // au repos : 30 images par seconde pour le flottement, plus rien si le joueur préfère le calme ou regarde ailleurs
  if(bouge)requestAnimationFrame(image);else if(m==='complet'&&document.hasFocus())setTimeout(()=>requestAnimationFrame(image),24);else tourne=false}
 const relancer=()=>{if(actif&&!tourne){tourne=true;avant=performance.now();requestAnimationFrame(image)}};
 return{
  poser(h,a){hote=h;affiche=a;try{batir()}catch(e){console.warn('Prisme en image :',e.message);R=null;hote.className='plat';hote.innerHTML=logo('asterhall')}
   addEventListener('pointermove',e=>{const r=affiche.getBoundingClientRect(),x=r.left+r.width*.8,y=r.top+r.height/2;cx=Math.max(-1,Math.min(1,(e.clientX-x)/700));cy=Math.max(-1,Math.min(1,(e.clientY-y)/420));relancer()},{passive:true});addEventListener('focus',relancer);document.addEventListener('visibilitychange',relancer);new ResizeObserver(relancer).observe(affiche);
   hote.addEventListener('click',()=>{elan=1;feu=1;relancer()})},
  montrer(v){actif=v;if(v)relancer()},relancer,
  /* Amène la face d'un outil derrière le texte, par le plus court chemin. */
  vers(role){const a=outil(role).angle;cible=a+360*Math.round((angle-a)/360);relancer()},
  /* Tourne tant qu'une recherche est en cours, puis revient à sa place. */
  travailler(v,role){travail=v&&doux()!=='aucun';if(!v){const a=outil(role).angle;cible=a+360*Math.ceil((angle-a)/360);feu=1}relancer()},
  eclat(){feu=1;elan=1;relancer()}}})();
