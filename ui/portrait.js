/* Le portrait en 3D : la tête et les épaules d'une apparence. Un buste a son propre rendu ; la page en a un vivant, qui suit la souris, et un caché, qui dessine les avatars. */
const creerBuste=()=>{
 const R=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});R.outputEncoding=THREE.sRGBEncoding;
 const S=new THREE.Scene,cam=new THREE.PerspectiveCamera(24,1,.05,40),tour=new THREE.Group;S.add(tour);
 S.add(new THREE.HemisphereLight(0xdfeefa,0x2a2c40,.62));
 const lampe=(c,f,...p)=>{const l=new THREE.DirectionalLight(c,f);l.position.set(...p);S.add(l);return l},cle=lampe(0xffe6c6,1.15,3,4,5);lampe(0x8fc4ff,.95,-5,2,-3);lampe(0xd8a4ff,.55,5,1,-4);
 /* Ce qui se reflète dans les visières : un ciel sombre, un soleil et deux néons. */
 const decor=(()=>{const s=new THREE.Scene,pan=(c,k,w,h,...p)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide}));m.position.set(...p);m.lookAt(0,0,0);s.add(m)};
  s.background=new THREE.Color(0x141a2c);pan(0xffe2bd,6,8,8,12,14,14);pan(0x86c8ff,2.6,14,4,-18,7,8);pan(0xd49ae3,2,4,18,18,3,-10);pan(0xbfd6ee,1,40,4,0,2,-26);
  const G=new THREE.PMREMGenerator(R),t=G.fromScene(s,.03).texture;G.dispose();return t})();
 const lisses={},lisse=n=>lisses[n]??=new Promise(ok=>new THREE.TextureLoader().load('perso/tex-p-'+n+'.webp',t=>{t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;ok(t)},undefined,()=>ok(null)));
 const toiles=new WeakMap,toile=c=>{if(!toiles.has(c)){const t=new THREE.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.encoding=THREE.sRGBEncoding;toiles.set(c,t)}return toiles.get(c)};
 function matiere([genre,,,,coul],image,relief,reflet){
  const o={side:genre===1||genre===2?THREE.DoubleSide:THREE.FrontSide,color:new THREE.Color(...(coul||[1,1,1])).convertSRGBToLinear()};
  if(image)o.map=toile(image);if(genre===2)o.alphaTest=.5;if(genre===5)o.blending=THREE.AdditiveBlending;if(genre>2&&genre<6)Object.assign(o,{transparent:true,depthWrite:false});
  if(genre===4||genre===5||genre===7)return new THREE.MeshBasicMaterial(o);
  Object.assign(o,{roughness:.7,metalness:0,envMap:decor,envMapIntensity:.8});if(relief)o.normalMap=relief;if(reflet)Object.assign(o,{roughnessMap:reflet,metalnessMap:reflet,roughness:1,metalness:.8});
  if(genre===3)o.opacity=.6;return new THREE.MeshStandardMaterial(o)}
 let demande=0,rayon=.4;const centre=new THREE.Vector3;
 return{toile:R.domElement,
  /* Assemble une apparence. Rend faux si une autre a été demandée entre-temps. */
  async poser(a){const n=++demande,l=await Personnage.habiller(a),T=Personnage.matieres(),im=await Promise.all(l.map(([,m])=>Promise.all([2,3].map(k=>T[m][k]>=0?lisse(T[m][k]):null))));if(n!==demande)return false;
   tour.children.slice().forEach(o=>{tour.remove(o);o.geometry.dispose();o.material.dispose()});const tout=new THREE.Box3,tete=new THREE.Box3;
   for(const[i,[g,m,t,h]]of l.entries()){g.computeBoundingBox();tout.union(g.boundingBox);if(h)tete.union(g.boundingBox);tour.add(new THREE.Mesh(g,matiere(T[m],t,...im[i])))}
   const b=tete.isEmpty()?tout:tete;b.getCenter(centre);const h=b.max.y-b.min.y,l2=Math.max(b.max.x-b.min.x,b.max.z-b.min.z);rayon=Math.max(.2,Math.min(.38,Math.max(h*.6,l2*.52)));centre.y-=rayon*.24;for(const o of tour.children)o.position.copy(centre).negate();return true},
  /* cote et haut : vers où regarde le buste, en radians. Le modèle du jeu tourne le dos : on le retourne. */
  dessiner(l,h,cote=.38,haut=.04,densite=1){if(R.getPixelRatio()!==densite)R.setPixelRatio(densite);const t=R.getSize(new THREE.Vector2);if(t.x!==l||t.y!==h)R.setSize(l,h,false);
   tour.rotation.set(haut,Math.PI+cote,0,'YXZ');cam.aspect=l/h;const D=rayon*1.18/Math.tan(cam.fov*Math.PI/360)*Math.max(1,1/cam.aspect);cam.position.set(0,rayon*.18,D);cam.lookAt(0,0,0);cam.near=D/20;cam.far=D*4;cam.updateProjectionMatrix();R.render(S,cam)},
  lumiere(x,y){cle.position.set(3+x*3,4-y*3,5)}}};
/* L'avatar que lisent les autres Stargiciels : un carré de 512 pixels, avec son fond. */
const Avatar=(()=>{
 let buste,file=Promise.resolve();
 const eclair=(hex,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*(k<0?1+k:1)+(k>0?(255-parseInt(hex.slice(i,i+2),16))*k:0)))).toString(16).padStart(2,'0')).join('');
 function fond(x,c,t){let g=x.createRadialGradient(t*.62,t*.3,t*.05,t*.5,t*.5,t*.8);g.addColorStop(0,eclair(c,.32));g.addColorStop(.55,c);g.addColorStop(1,eclair(c,-.5));x.fillStyle=g;x.fillRect(0,0,t,t);
  // deux facettes, comme sur les logos de la suite
  x.fillStyle='#ffffff12';x.beginPath();x.moveTo(t*.5,t*.5);x.lineTo(0,t*.2);x.lineTo(0,0);x.lineTo(t*.5,0);x.fill();x.fillStyle='#00000018';x.beginPath();x.moveTo(t*.5,t*.5);x.lineTo(t,t*.8);x.lineTo(t,t);x.lineTo(t*.5,t);x.fill()}
 /* Dessine une apparence sur son fond, ou sur rien. Les demandes passent une par une : elles partagent le même rendu. */
 const dessiner=(a,c,t=512)=>file=file.catch(()=>{}).then(async()=>{buste??=creerBuste();while(!await buste.poser(a));buste.dessiner(t*2,t*2);
  const k=document.createElement('canvas');k.width=k.height=t;const x=k.getContext('2d');x.imageSmoothingQuality='high';if(c)fond(x,c,t);x.drawImage(buste.toile,0,0,t,t);return k});
 return{dessiner,fond}})();
