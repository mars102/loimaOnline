import {createForest} from './forest.js';
import {landscape,foliage} from './landscape.js';
import {compact,setupControls} from './mobile.js';
import {crossing} from './crossing.js';
import {makeBank} from './bank.js';
import {drop,elevation,walkingHeight,meadow} from './terrain.js';
import {market} from './market.js';
import {street,roadSurface} from './street.js';
import {opposite} from './opposite.js';
import * as T from './three.module.js';
import {makeShop} from './shop.js';
const $=id=>document.getElementById(id);
let renderer;
// Программный запасной рендерер: перспективная проекция реальных 3D-моделей на Canvas.
function SoftwareRenderer(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 this.domElement=canvas;this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>1};this.setPixelRatio=()=>{};this.setSize=(w,h)=>{canvas.width=w;canvas.height=h;};let faces=null,cachedScene;
 const rgb=(m)=>{if(m.map?.userData?.base)return m.map.userData.base;return '#'+(m.color?.getHexString()||'9b9985');};
 const shade=(c,k)=>{if(!/^#[0-9a-f]{6}$/i.test(c))return c;let a=parseInt(c.slice(1),16);return 'rgb('+[a>>16,(a>>8)&255,a&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join(',')+')';};
 this.render=(sc,cam)=>{
  const w=canvas.width,h=canvas.height, focal=h/(2*Math.tan(cam.fov*Math.PI/360));let horizon=h/2+Math.tan(cam.rotation.x)*focal;let sky=ctx.createLinearGradient(0,0,0,Math.max(1,horizon));sky.addColorStop(0,'#83b8e3');sky.addColorStop(1,'#c7e0e9');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);let gg=ctx.createLinearGradient(0,Math.max(0,Math.min(h,horizon)),0,h);gg.addColorStop(0,sc===scene?'#8ba16c':'#dceafa');gg.addColorStop(1,sc===scene?'#668043':'#bcd0e5');ctx.fillStyle=gg;ctx.fillRect(0,Math.max(0,horizon),w,h);
  if(sc!==cachedScene || sc!==scene){
    faces=null;
    cachedScene=sc;
  }
  if(!faces){sc.updateMatrixWorld(true);faces=[];sc.traverseVisible(m=>{if(sc!==scene && m.parent===sc && m.isMesh && m.geometry.type!=="TubeGeometry" && (m.position.x-cam.position.x)**2+(m.position.z-cam.position.z)**2>24**2)return;if(!m.isMesh||m.isInstancedMesh||m===ground||!m.geometry?.attributes.position)return;let a=m.geometry.attributes.position,ind=m.geometry.index,indices=ind?ind.array:Array.from({length:a.count},(_,i)=>i),vs=[];for(let i=0;i<a.count;i++){let p=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);vs.push([p.x,p.y,p.z]);}let col=rgb(m.material);for(let i=0;i<indices.length;i+=3){let A=vs[indices[i]],B=vs[indices[i+1]],C=vs[indices[i+2]];let u=new T.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]),v=new T.Vector3(C[0]-A[0],C[1]-A[1],C[2]-A[2]);let n=u.cross(v).normalize();let light=.80+.30*Math.max(0,n.dot(new T.Vector3(-.48,.78,.4)));faces.push({p:[A,B,C],c:shade(col,light),n:[n.x,n.y,n.z],double:m.material.side===T.DoubleSide,ground:Math.max(A[1],B[1],C[1])<.08?Math.max(A[1],B[1],C[1]):null,bias:(m.material===trim||m.material===glass)?.32:0});}});}
  const cy=Math.cos(cam.rotation.y),sy=Math.sin(cam.rotation.y),cp=Math.cos(cam.rotation.x),sp=Math.sin(cam.rotation.x),cx=cam.position.x,cz=cam.position.z,ey=cam.position.y;
  function view(p){let x=p[0]-cx,y=p[1]-ey,z=p[2]-cz;let xx=cy*x-sy*z,zz=sy*x+cy*z;return [xx,cp*y+sp*zz,sp*y-cp*zz];}
  function project(p){return [w/2+p[0]*focal/p[2],h/2-p[1]*focal/p[2]];}
  function clip(ps){let out=[];for(let i=0;i<ps.length;i++){let a=ps[i],b=ps[(i+1)%ps.length];let ai=a[2]>.14,bi=b[2]>.14;if(ai)out.push(a);if(ai!==bi){let t=(.14-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.14]);}}return out;}
  for(let obj of sc.children){if(!obj.isSprite)continue;let v=view([obj.position.x,obj.position.y,obj.position.z]);if(v[2]>8){let p=project(v);let sw=obj.scale.x*focal/v[2],sh=obj.scale.y*focal/v[2];if(p[0]+sw>0&&p[0]-sw<w&&p[1]+sh>0&&p[1]-sh<h)ctx.drawImage(obj.material.map.image,p[0]-sw/2,p[1]-sh/2,sw,sh);}}let draw=[];
  for(let f of faces){let p=f.p;let dx=p[0][0]-cx,dz=p[0][2]-cz;if(dx*dx+dz*dz>22000)continue;if(!f.double&&f.n[0]*(cx-p[0][0])+f.n[1]*(ey-p[0][1])+f.n[2]*(cz-p[0][2])<0)continue;let v=p.map(view);if(v.every(q=>q[2]<.14))continue;let cl=clip(v);if(cl.length<3)continue;let s=cl.map(project);if(s.every(p=>p[0]<0)||s.every(p=>p[0]>w)||s.every(p=>p[1]<0)||s.every(p=>p[1]>h))continue;draw.push({depth:cl.reduce((a,b)=>a+b[2],0)/cl.length-f.bias,ground:f.ground,c:f.c,s});}
  for(let i=0;i<treePositions.length;i++){let [x,z]=treePositions[i],height=6+(i*13%9)*.58;let bp=view([x,0,z]),tp=view([x,height,z]);if(bp[2]<.5||bp[2]>145)continue;let b=project(bp),t=project(tp),radius=focal*height*.25/bp[2];if(t[0]+radius<0||t[0]-radius>w)continue;draw.push({depth:bp[2],tree:true,b,t,r:radius,i});}
  draw.sort((a,b)=>{if(a.ground!=null&&b.ground!=null)return a.ground-b.ground;if(a.ground!=null)return -1;if(b.ground!=null)return 1;return b.depth-a.depth;});for(let d of draw){if(d.tree){let{x}=d;let b=d.b,t=d.t,r=d.r;ctx.strokeStyle='#847a61';ctx.lineWidth=Math.max(1,r*.14);ctx.beginPath();ctx.moveTo(b[0],b[1]);ctx.lineTo(t[0],t[1]+r*.48);ctx.stroke();for(let j=0;j<7;j++){let ang=j*2.4;let xx=t[0]+Math.cos(ang)*r*.55,yy=t[1]+Math.sin(ang)*r*.67+r*.45;ctx.fillStyle=['#486b36','#5d803f','#6c9149','#789b4e'][((j+d.i)%4)];ctx.beginPath();ctx.ellipse(xx,yy,r*.67,r*.78,0,0,Math.PI*2);ctx.fill();}}else{ctx.fillStyle=d.c;ctx.beginPath();d.s.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill();}}
 };
}
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch(e){renderer=new SoftwareRenderer();$('err').textContent='Включена совместимая графика. Для более детального изображения используйте браузер с WebGL.';}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,compact.matches?1.25:1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;$('world').append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#9bc8e8');scene.fog=new T.FogExp2('#c9dbe5',.0046);
const camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.08,570);
const sun=new T.DirectionalLight('#fff1ce',2.4);sun.position.set(-71,85,-69);sun.castShadow=true;sun.shadow.mapSize.setScalar(compact.matches?1024:2048);Object.assign(sun.shadow.camera,{left:-105,right:105,top:105,bottom:-105,near:1,far:300});sun.shadow.normalBias=.035;scene.add(sun,new T.HemisphereLight('#d3e8fa','#53693d',2.1));
let seed=43344;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}const rr=(a,b)=>a+(b-a)*rnd();
function texture(base,kind,repeat=1){let c=document.createElement('canvas');c.width=c.height=256;let ctx=c.getContext('2d');ctx.fillStyle=base;ctx.fillRect(0,0,256,256);for(let i=0;i<22000;i++){ctx.fillStyle=rnd()>.5?'rgba(0,0,0,'+rr(.015,.14)+')':'rgba(255,255,255,'+rr(.015,.12)+')';ctx.fillRect(rr(0,256),rr(0,256),rr(1,4),rr(1,3));}if(kind==='wood'){for(let y=0;y<256;y+=18){ctx.fillStyle='#241e1977';ctx.fillRect(0,y,256,2);ctx.fillStyle='#ffffff25';ctx.fillRect(0,y+3,256,1);for(let i=0;i<12;i++){ctx.fillStyle='#40322622';ctx.fillRect(rr(0,230),y+rr(4,15),rr(10,95),1);}}}if(kind==='brick'){ctx.strokeStyle='#e7e1d3a0';ctx.lineWidth=1.7;for(let y=0;y<256;y+=16){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();for(let x=(y/16)%2*16;x<256;x+=32){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+16);ctx.stroke();}}}if(kind==='roof'){for(let x=0;x<256;x+=16){ctx.fillStyle='#00000033';ctx.fillRect(x,0,2,256);ctx.fillStyle='#ffffff35';ctx.fillRect(x+2,0,2,256);}}if(kind==='grass'){for(let i=0;i<1500;i++){ctx.fillStyle=['#7b964755','#445d2788','#a7b65b55','#446c3d66'][Math.floor(rnd()*4)];ctx.beginPath();ctx.ellipse(rr(0,256),rr(0,256),rr(2,9),rr(1,4),rr(0,6),0,Math.PI*2);ctx.fill();}}let t=new T.CanvasTexture(c);t.userData.base=base;t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
const mat=(color,kind,rep=1)=>new T.MeshStandardMaterial({color:0xffffff,map:texture(color,kind,rep),roughness:.88});const flat=color=>new T.MeshStandardMaterial({color,roughness:.85});
const grass=mat('#668443','grass',95),asphalt=mat('#8c8a83','road',1),dirt=mat('#b4a087','dirt',1),wood=mat('#795a42','wood',2),green=mat('#729b61','wood',2),brown=mat('#8b6955','wood',2),white=mat('#d7d0bc','brick',2),brick=mat('#bba48c','brick',2),metal=mat('#9da8aa','roof',2),grey=mat('#686a61','roof',2),rust=mat('#a75c3c','roof',2),trim=flat('#e5e3d3'),glass=new T.MeshStandardMaterial({color:'#344c53',metalness:.25,roughness:.25}),dark=flat('#483e35'),concrete=mat('#a9a69a','road'),blue=mat('#3492ad','roof'),poleMat=mat('#726c55','wood'),wireMat=new T.LineBasicMaterial({color:'#333f3e'});
function mesh(geo,material,parent=scene){let m=new T.Mesh(geo,material);parent.add(m);m.castShadow=true;m.receiveShadow=true;return m;}
function box(w,h,d,x,y,z,material,parent=scene){let m=mesh(new T.BoxGeometry(w,h,d),material,parent);m.position.set(x,y,z);return m;}
let ground=mesh(meadow(),grass);ground.rotation.x=-Math.PI/2;ground.castShadow=false;ground.position.y=-.04;
// Satellite view at 1280 × 750. The 20 m scale spans about 50 pixels.
const point=([u,v])=>[(u-640)*.4,(v-375)*.4];
const roadPts=[[188,684],[345,570],[465,485],[540,433],[590,400],[659,375],[747,336],[796,296],[825,248],[847,173],[867,67]].map(point);
const lane=new T.CatmullRomCurve3(roadPts.map(p=>new T.Vector3(p[0],0,p[1])));
const tracks=[
 [[373,162],[455,244],[482,283],[494,348],[518,404],[540,433],[552,514],[516,565],[477,661]],
 [[552,514],[610,571],[655,607],[755,639],[849,695]],
 [[516,565],[551,591],[605,585],[650,603],[608,689]],
 [[494,348],[544,320],[589,292]],
 [[674,368],[685,409],[680,435],[650,441]],
 [[847,194],[896,213],[919,269],[913,355],[949,437],[880,484]],
 [[913,355],[862,406],[880,484]],
 [[516,404],[460,438],[385,494]]
].map(path=>path.map(point));
function strip(curve,width,material,y){
  const pts=curve.getPoints(160),verts=[],uv=[],idx=[];
  const steps=curve===lane?1:Math.ceil(width*5);
  let len=0;
  pts.forEach((p,i)=>{
    const d=pts[Math.min(i+1,160)].clone().sub(pts[Math.max(0,i-1)]).normalize();
    if(i)len+=p.distanceTo(pts[i-1]);
    for(let k=0;k<=steps;k++){
      const offset=width*(.5-k/steps),x=p.x-d.z*offset,z=p.z+d.x*offset;
      verts.push(x,y+(curve===lane?0:elevation(x,z)),z);
      uv.push(width*k/steps/6,len/6);
      if(i&&k){
        const j=i*(steps+1)+k,a=j-steps-2;
        idx.push(a,j-1,a+1,a+1,j-1,j);
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const m=mesh(geo,material);m.material.side=T.DoubleSide;m.castShadow=false;
}
asphalt.map=roadSurface();
strip(lane,11,dirt,.004);strip(lane,6.6,asphalt,.012);strip(lane,.085,flat("#c4bfab"),.019);
tracks.forEach((p,i)=>strip(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(v[0],0,v[1]))),i<2?4.7:3.1,dirt,.005+i*.0003));
function patch(x,z,w,d,rotation,material){let p=mesh(new T.PlaneGeometry(w,d),material);p.rotation.set(-Math.PI/2,0,rotation);p.position.set(x,.008,z);p.castShadow=false;return p;}


patch(-58,-35,7,23,.32,dirt);

const buildings=[],obstacles=[];
function roof(w,d,h,r,parent,material,hip=true){let a=w/2+.38,b=d/2+.38,k=hip?Math.max(0,a-b*.76):a;let v=[-a,h,-b,a,h,-b,a,h,b,-a,h,b,-k,h+r,0,k,h+r,0],idx=[0,4,5,0,5,1,1,5,2,2,5,4,2,4,3,3,4,0];let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,.5,1,.5],2));geo.setIndex(idx.reverse());geo.computeVertexNormals();let m=mesh(geo,material,parent);m.material.side=T.DoubleSide;return m;}
function windowAt(x,y,z,w,h,g,side=1){const depth=.12;box(w+.19,h+.18,.12,x,y,z,trim,g);box(w,h,.14,x,y,z+side*.06,glass,g);box(.055,h,.18,x,y,z+side*.10,trim,g);box(w,.06,.18,x,y+h*.15,z+side*.10,trim,g);box(w+.30,.09,.28,x,y-h/2-.11,z,trim,g);}
function sign(label,w,h,x,y,z,g,bg='#e9e4ca',fg='#294b30'){const c=document.createElement('canvas');c.width=768;c.height=192;let ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,768,192);ctx.strokeStyle=fg;ctx.lineWidth=8;ctx.strokeRect(10,10,748,172);ctx.fillStyle=fg;ctx.font='bold 80px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,384,100,710);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;let m=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}),g);m.position.set(x,y,z);}
function house(x,z,w,d,h,angle,wall,top,opts={}){let g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=angle;box(w+.18,.38,d+.18,0,.19,0,concrete,g);box(w,h,d,0,.38+h/2,0,wall,g);roof(w,d,h+.38,opts.rise||Math.min(d*.34,3),g,top,opts.hip!==false);let floor=opts.floors||1;for(let f=0;f<floor;f++){let y=1.55+f*2.35;for(let i=0;i<Math.floor(w/2.5);i++){let xx=-w/2+1.35+i*(w-2.7)/Math.max(1,Math.floor(w/2.5)-1);if(f===0&&Math.abs(xx)<.85&&opts.door!==false)continue;windowAt(xx,y,d/2+.035,1.05,1.25,g);windowAt(xx,y,-d/2-.035,1.05,1.25,g,-1);}}if(opts.door!==false){box(1.22,2.1,.14,0,1.35,d/2+.08,dark,g);box(1.0,1.92,.17,0,1.33,d/2+.12,opts.shop?green:brown,g);box(.08,.08,.23,.35,1.17,d/2+.18,trim,g);box(2,.22,1.05,0,.11,d/2+.52,concrete,g);box(1.65,.18,.65,0,.31,d/2+.32,concrete,g);}
if(opts.chimney){box(.52,1.3,.52,w*.23,h+1.75,0,brick,g);}
if(opts.gable){const v=[-w/2,h+.38,d/2,w/2,h+.38,d/2,0,h+.38+2,d/2];}
buildings.push({x,z,w,d,angle,shop:opts.shop,label:opts.label});obstacles.push({x,z,w:w+.6,d:d+.6,angle});return g;}
// Геометрия приблизительно снята с просмотренной спутниковой карты, ось X — восток, Z — юг.
const shop=makeShop({scene,box,mesh,flat,mat,sign,buildings,obstacles});
shop.position.y=-drop;
const parkingGeo=new T.PlaneGeometry(17.6,4.5,2,48);
parkingGeo.rotateX(-Math.PI/2);
parkingGeo.translate(0,0,7.25);
const parkingPos=parkingGeo.attributes.position;
for(let i=0;i<parkingPos.count;i++){
  const p=shop.localToWorld(new T.Vector3().fromBufferAttribute(parkingPos,i));
  parkingPos.setY(i,drop+elevation(p.x,p.z)+.009);
}
parkingGeo.computeVertexNormals();
const shoulder=dirt.clone();
shoulder.map=dirt.map.clone();
shoulder.map.repeat.set(5,1.4);shoulder.map.anisotropy=4;
const parking=mesh(parkingGeo,shoulder,shop);parking.castShadow=false;
const shopPole=shop.localToWorld(new T.Vector3(3.47,0,5.6));
const hall=opposite({scene,box,mesh,mat,flat,buildings,obstacles,dirt,concrete});
const apron=hall.localToWorld(new T.Vector3(-8,0,22.4));
const gravel=dirt.clone();gravel.map=dirt.map.clone();gravel.map.repeat.set(8,3);
patch(apron.x,apron.z,37,11.6,.54,gravel).position.y=.01;
const bank=makeBank({scene,mesh,box,flat,mat,sign,buildings,obstacles,concrete});
const forecourt=bank.localToWorld(new T.Vector3(0,0,19));
patch(forecourt.x,forecourt.z,24,7,.52,gravel).position.y=.008;
house(-72,26,16,10,3.4,.55,wood,metal,{hip:false});
const cottage=house(-15.6,26,10,10,5.55,.43,mat('#987052','wood',2),grey,
  {rise:2.35,floors:2,door:false,label:'Деревянный дом'});
cottage.position.y=elevation(cottage.position.x,cottage.position.z);
const west=new T.Group();cottage.add(west);west.rotation.y=-Math.PI/2;
for(const [x,y] of [[-3.85,1.42],[-.65,1.42],[-2.15,4.14],[.04,4.14]])
  windowAt(x,y,5.03,.86,1.36,west);
const east=new T.Group();cottage.add(east);east.rotation.y=Math.PI/2;
for(const x of [-3.6,-1.2,1.2,3.6])for(const y of [1.5,4.13])windowAt(x,y,5.03,1,1.4,east);
const siding=mat('#806348','wood',2);
box(.18,5.53,3.35,-5.03,3.12,3.33,siding,cottage);
box(1.76,2.4,3.36,-5.91,1.18,3.29,siding,cottage);
box(2.31,.11,3.76,-5.97,2.49,3.28,rust,cottage).rotation.z=.22;
box(.1,2.06,1.31,-6.84,1.03,3.2,wood,cottage);
for(const y of [.5,1.59])box(.13,.08,1.31,-6.91,y,3.2,grey,cottage);
const annex=cottage.localToWorld(new T.Vector3(-5.91,0,3.29));
obstacles.push({x:annex.x,z:annex.z,w:1.9,d:3.4,angle:.43});
const driveway=new T.CatmullRomCurve3([[-28,19],[-27,23],[-25,27],[-24,30],[-26,34],[-30,38],[-36,43],[-42,47]].map(([x,z])=>new T.Vector3(x,0,z)));
strip(driveway,2.5,dirt,.007);
const tracksides=driveway.getPoints(90);
const vergeVertices=[],vergeColors=[];
let vergeSeed=131;
const sample=()=> (vergeSeed=vergeSeed*16807%2147483647)/2147483647;
for(let i=0;i<23000;i++){
  const x=-39+sample()*19,z=22+sample()*21;
  if(z<22.5-(x+29)*.65 || x<-36+.18*(z-30) || solid(x,z,.1) || tracksides.some(p=>(x-p.x)**2+(z-p.z)**2<1.6))continue;
  const y=elevation(x,z)-.045,h=.11+.32*sample()**3,w=.009+sample()*.016;
  vergeVertices.push(x-w,y,z,x+w,y,z+.03,x+sample()*.22-.11,y+h,z+.1);
  const t=sample();
  vergeColors.push(.044,.075,.013,.075,.1,.02,.15+.32*t,.27+.25*t,.04+.06*t);
}
const vergeGeo=new T.BufferGeometry();
vergeGeo.setAttribute('position',new T.Float32BufferAttribute(vergeVertices,3));
vergeGeo.setAttribute('color',new T.Float32BufferAttribute(vergeColors,3));
mesh(vergeGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})).castShadow=false;
market({scene,mesh,box,flat,mat,obstacles});
street({scene,mesh,box,mat,flat,buildings,obstacles});
house(20,-39,13,8,3.15,-.12,wood,rust,{hip:false,chimney:true});
house(20,-51,10,9,3,.18,wood,grey,{});
house(68,-99,12,8,3,-.18,wood,metal,{});
house(97,-83,18,8,3,-.24,white,grey,{});
house(-45,-74,19,12,3,.53,white,metal,{});
house(-55,73,26,13,9,2.1,white,metal,{floors:3,hip:false});
house(-54,53,7,5,2.55,.6,wood,grey,{hip:false});
house(-88,97,14,7,3,.55,white,metal,{});
house(105,26,27,13,5.1,.52,white,grey,{floors:2});
house(88,115,21,12,3,1.14,brown,grey,{});
house(-113,25,42,14,4,.69,white,metal,{});
for(const [x,z] of [[-13,70],[12,87],[31,83],[40,80]])house(x,z,5,3,2.3,.7,wood,metal,{door:false});
// Oval playing field west of the bank.
const field=new T.CatmullRomCurve3(Array.from({length:48},(_,i)=>{
 const t=i*Math.PI/24,u=14*Math.cos(t),v=32*Math.sin(t);
 return new T.Vector3(-95+.86*u+.51*v,0,-29-.51*u+.86*v);
}),true);
strip(field,1.8,dirt,.003);
for(const end of [-1,1]){
 const goal=new T.Group();scene.add(goal);goal.rotation.y=.535;
 goal.position.set(-95+end*13,0,-29+end*22);
 for(const x of [-3,3])box(.1,2.3,.1,x,1.15,0,trim,goal);
 box(6.1,.1,.1,0,2.3,0,trim,goal);
}

function lineBetween(a,b,matl=wireMat){let g=new T.BufferGeometry().setFromPoints([new T.Vector3(...a),new T.Vector3(...b)]);scene.add(new T.Line(g,matl));}
function post(x,z,h){let m=mesh(new T.CylinderGeometry(.105,.18,h-elevation(x,z),10),poleMat);m.position.set(x,(h+elevation(x,z))/2,z);box(1.65,.13,.14,x,h-.35,z,poleMat);return [x,z,h];}
let poles=[[-93,65,8],[-54,44,8.5],[-21.5,20.2,8.2],[-13.2,17.1,7.6],[shopPole.x,shopPole.z,8],[30,-3,8.2],[66,-28,8],[83,-54,8]];
post(-13.95,15.65,7.6);
box(3.2,.11,.14,-13.57,7.24,16.37,poleMat).rotation.y=-1.12;
poles.forEach(p=>post(...p));for(let i=1;i<poles.length;i++){let [x,z,h]=poles[i-1],[X,Z,H]=poles[i];for(let off of [-.7,0,.7]){let pts=[];for(let j=0;j<=16;j++){let t=j/16;pts.push(new T.Vector3(x+(X-x)*t+off,h+(H-h)*t-.35-Math.sin(t*Math.PI)*.65,z+(Z-z)*t));}scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),wireMat));}}
function fence(x,z,len,angle){let g=new T.Group();g.position.set(x,0,z);g.rotation.y=angle;scene.add(g);let mat=flat('#374b3c');for(let i=0;i<=len;i+=2){box(.08,1.0,.08,i-len/2,.5,0,mat,g);if(i<len){let m=box(2.12,.045,.045,i-len/2+1,.53,0,mat,g);m.rotation.z=.40;let n=box(2.12,.045,.045,i-len/2+1,.53,0,mat,g);n.rotation.z=-.40;}}box(len,.05,.05,0,.94,0,mat,g);}
fence(51,4,16,.47);fence(43,-9,16,.47);
for(let i=0;i<5;i++){
 const bed=patch(46+i*2.15,-1-i*1.1,1.55,11,.47,wood);
 bed.position.y=.016;
}
crossing({scene,mesh,box,flat,patch,metal,bank});
function car(x,z,w,d,color,angle,van=false){let g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=angle;let m=flat(color),rubber=flat('#252822');box(w,.67,d,0,.67,0,m,g);box(w*.94,van?1.18:.62,d*.66,0,van?1.48:1.28,-.15,m,g);box(w*.84,van?.59:.42,.05,0,van?1.65:1.4,d*.33,glass,g);box(w*.84,.44,.05,0,1.4,-d*.33,glass,g);for(let side of [-1,1]){box(.04,.44,d*.46,side*w*.48,van?1.65:1.4,-.17,glass,g);for(let dz of [-d*.32,d*.32]){let wheel=mesh(new T.CylinderGeometry(.34,.34,.23,16),rubber,g);wheel.rotation.z=Math.PI/2;wheel.position.set(side*w*.48,.35,dz);}}for(let x of [-w*.32,w*.32])box(.32,.23,.06,x,.75,d/2,trim,g);obstacles.push({x,z,w,d,angle});}
car(-56,-32,1.9,4.6,'#a5453e',.32);car(-54,-26,2,4.6,'#c7c7bc',.32,true);

// Деревья: стволы берёз, кроны из независимых групп листвы.
// Small overlapping leaf clusters break up the silhouette of the instanced crowns.
const treePositions=[];
const treeTrunk=new T.CylinderGeometry(.085,.18,1,8);
const {geo:leavesGeo,material:leafMat}=foliage();
const trunks=new T.InstancedMesh(treeTrunk,mat('#c5c6b7','wood'),240),leaves=new T.InstancedMesh(leavesGeo,leafMat,1900);trunks.castShadow=trunks.receiveShadow=leaves.castShadow=leaves.receiveShadow=true;scene.add(trunks,leaves);let ti=0,li=0;const dummy=new T.Object3D();
const distToRoad=(x,z)=>Math.min(...roadPts.map((p,i)=>{if(i===roadPts.length-1)return Math.hypot(x-p[0],z-p[1]);let q=roadPts[i+1],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*dx+(z-p[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t)}));
function solid(x,z,margin=0){return obstacles.some(b=>{let dx=x-b.x,dz=z-b.z,c=Math.cos(b.angle),s=Math.sin(b.angle);return Math.abs(c*dx-s*dz)<b.w/2+margin&&Math.abs(s*dx+c*dz)<b.d/2+margin;});}
function tree(x,z,h=rr(5,11)){if(ti>=240||li+8>=1900)return;treePositions.push([x,z]);dummy.position.set(x,h*.32+elevation(x,z),z);dummy.scale.set(h*.12,h*.64,h*.12);dummy.rotation.set(0,rr(0,6.28),0);dummy.updateMatrix();trunks.setMatrixAt(ti++,dummy.matrix);for(let j=0;j<7;j++){let a=rr(0,6.28),rad=j===0?0:rr(.35,1.6)*h/8;dummy.position.set(x+Math.cos(a)*rad,h*rr(.68,.91)+elevation(x,z),z+Math.sin(a)*rad);dummy.scale.set(h*rr(.12,.21),h*rr(.18,.31),h*rr(.12,.2));dummy.rotation.set(rr(-.3,.3),a,rr(-.3,.3));dummy.updateMatrix();leaves.setMatrixAt(li,dummy.matrix);leaves.setColorAt(li++,new T.Color().setHSL(rr(.205,.27),rr(.35,.65),rr(.095,.23)));}}
for(const p of [[-10,37],[-4,29],[12,35],[23,20],[26,15],[29,24],[32,19],[38,14],[45,12],[53,15],[65,2],[68,-7],[69,-18],[29,-28],[34,-39],[-54,-5],[-59,26],[-47,46]])tree(...p,rr(7,12));
const nearTrack=(x,z)=>tracks.some(path=>path.slice(1).some(([u,v],i)=>{
 const [a,b]=path[i],dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
 return Math.hypot(x-a-t*dx,z-b-t*dz)<3.6;
}));
const openGround=(x,z)=>(x>-42&&x<-19&&z>18&&z<44)||nearTrack(x,z)||(x<-66&&z<4&&z>-65)||(x>-54&&x<22&&z>-33&&z<29)||(x>38&&x<60&&z>-10&&z<6);
for(let i=0;i<550&&ti<225;i++){let x=rr(-164,164),z=rr(-164,164);if(solid(x,z,3)||distToRoad(x,z)<9||treePositions.some(p=>Math.hypot(x-p[0],z-p[1])<3.6)||openGround(x,z))continue;tree(x,z);}
trunks.count=ti;leaves.count=li;trunks.instanceMatrix.needsUpdate=leaves.instanceMatrix.needsUpdate=true;
const bush=new T.InstancedMesh(leavesGeo,leafMat,420);scene.add(bush);bush.castShadow=true;let bi=0;for(let i=0;i<850&&bi<420;i++){let x=rr(-100,100),z=rr(-100,100);if(openGround(x,z)||solid(x,z,1)||distToRoad(x,z)<7.5)continue;dummy.position.set(x,.45+elevation(x,z),z);dummy.scale.set(rr(.3,1.25),rr(.35,.95),rr(.4,1.2));dummy.rotation.set(0,rr(0,6),0);dummy.updateMatrix();bush.setMatrixAt(bi,dummy.matrix);bush.setColorAt(bi++,new T.Color().setHSL(rr(.21,.30),.52,rr(.14,.28)));}bush.count=bi;
if(renderer.isWebGLRenderer)landscape(scene,grass,sun);
const map=$('map'),mc=map.getContext('2d');const keys=new Set();let active=false,started=false,yaw=-.48,pitch=-.015,vertical=0,groundY=1.69,walk=0,drag=null, last=performance.now(), mapTime=0;
const spawn=()=>{camera.position.copy(shop.localToWorld(new T.Vector3(1.6,1.69+drop,4+Math.min(12,Math.max(9.8,12/camera.aspect)))));yaw=shop.rotation.y+.08;pitch=.083;vertical=0;groundY=1.69;camera.rotation.set(pitch,yaw,0,'YXZ');};
const stopCenter=hall.localToWorld(new T.Vector3(-10.1,0,17.45));
let forest,inForest=false;
function setForest(enabled){
  inForest=enabled;
  document.body.classList.toggle('forest',enabled);
  keys.clear();
  redraw=true;
  if(enabled){
    forest??=createForest(renderer instanceof SoftwareRenderer);
    forest.reset(camera);
    yaw=.52;
    pitch=-.39;
    camera.rotation.set(pitch,yaw,0,'YXZ');
    updateForest(0,0,0);
  }else {forest.stop();document.body.classList.remove('indoors');stopView();}
}
function updateForest(f,r,dt){
  if(keys.has('KeyQ'))return setForest(false);
  const state=forest.update(camera,yaw,pitch,f,r,dt,keys.delete('KeyE'));
  document.body.classList.toggle('indoors',forest.indoors);
  yaw=state.yaw;
  pitch=state.pitch;
  $('mount').hidden=!state.near;
  const label=state.label || (state.riding?'E · Слезть':'E · Сесть');
  const hint=state.hint || (state.near?'Мотособака · По тропе к будке':'Подойди к мотособаке');
  if($('mount').textContent!==label)$('mount').textContent=label;
  if($('rideHint').textContent!==hint)$('rideHint').textContent=hint;
}
// Keep audio playback in the original click/keyboard activation.
function interact(){
  if(!active || !inForest)return;
  keys.add('KeyE');
  updateForest(0,0,0);
  redraw=true;
}
$('mount').onclick=interact;
$('replay').onclick=()=>forest.replay();
$('leaveForest').onclick=()=>setForest(false);
function stopView(){
  camera.position.copy(hall.localToWorld(new T.Vector3(-10.1,1.69,25)));
  yaw=hall.rotation.y;pitch=.055;vertical=0;groundY=1.69;
  camera.rotation.set(pitch,yaw,0,'YXZ');
}
function streetView(right=false){
  spawn();yaw=shop.rotation.y+(right?-1:1)*Math.PI/2;pitch=right?-.085:.03;
  camera.rotation.set(pitch,yaw,0,'YXZ');
}
$('streetView').onclick=()=>streetView();
$('rightView').onclick=()=>streetView(true);
const bankView=()=>{
  camera.position.copy(bank.localToWorld(new T.Vector3(-3.2,1.69,22.5)));
  yaw=bank.rotation.y;pitch=.004;vertical=0;groundY=1.69;
  camera.rotation.set(pitch,yaw,0,'YXZ');
};
$('bankView').onclick=bankView;
function junctionView(){
  bankView();yaw=2.18;pitch=-.045;
  camera.rotation.set(pitch,yaw,0,'YXZ');
}
$('junctionView').onclick=junctionView;
function hollowView(){
  bankView();yaw=bank.rotation.y+Math.PI;pitch=-.045;
  camera.rotation.set(pitch,yaw,0,'YXZ');
}
$('hollowView').onclick=hollowView;
// Every new walk begins facing the shop, including old bookmarked links.
spawn();
$('stopView').onclick=stopView;
function start(){started=true;active=true;$('intro').classList.add('hidden');$('about').classList.add('hidden');if(!matchMedia('(pointer:coarse)').matches){try{let result=renderer.domElement.requestPointerLock?.();result?.catch?.(()=>{});}catch{}}}
$('start').onclick=start;$('resume').onclick=()=>{if(started)start();else{$('about').classList.add('hidden');$('intro').classList.remove('hidden');}};
$('info').onclick=()=>{active=false;keys.clear();document.exitPointerLock?.();$('about').classList.remove('hidden');};
$('close').onclick=()=>{ $('about').classList.add('hidden'); if(started)active=true;else $('intro').classList.remove('hidden'); };
$('reset').onclick=()=>{spawn();if(started)active=true;};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}};
const motion=setupControls(keys);
document.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Escape'){keys.clear();}if(e.code==='KeyM')$('mapToggle').click();if(started&&$('about').classList.contains('hidden')){active=true;if(e.code==='KeyE' && inForest){if(!e.repeat)interact();return;}if(!e.repeat)keys.add(e.code);}});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
function look(dx,dy){const sensitivity=compact.matches ? .005 : .0023;yaw-=dx*sensitivity;pitch=Math.max(-1.35,Math.min(1.35,pitch-dy*sensitivity));}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&active)look(e.movementX,e.movementY);});
renderer.domElement.addEventListener('pointerdown',e=>{if(!started||!$('about').classList.contains('hidden'))return;if(drag&&e.pointerType==="touch")return;active=true;drag={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture?.(e.pointerId);if(e.pointerType==='mouse'&&!document.pointerLockElement){try{renderer.domElement.requestPointerLock?.()?.catch?.(()=>{});}catch{}}});
renderer.domElement.addEventListener('pointermove',e=>{if(drag&&drag.id===e.pointerId&&!document.pointerLockElement&&active){look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement){drag=null;keys.clear();}});
document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);active=true;});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key));});
function valid(x,z){return Math.abs(x)<99.6&&Math.abs(z)<99.6&&!solid(x,z,.4)&&!treePositions.some(p=>Math.hypot(x-p[0],z-p[1])<.43);}
const X=x=>(x+100)*1.3,Z=z=>(z+100)*1.3;
function drawMap(){mc.clearRect(0,0,260,260);mc.fillStyle='#779368';mc.fillRect(0,0,260,260);mc.strokeStyle='#ffffff15';mc.lineWidth=.6;for(let i=0;i<260;i+=26){mc.beginPath();mc.moveTo(i,0);mc.lineTo(i,260);mc.moveTo(0,i);mc.lineTo(260,i);mc.stroke();}
function path(pts,w,c){mc.strokeStyle=c;mc.lineWidth=w;mc.lineCap='round';mc.lineJoin='round';mc.beginPath();pts.forEach((p,i)=>i?mc.lineTo(X(p[0]),Z(p[1])):mc.moveTo(X(p[0]),Z(p[1])));mc.stroke();}tracks.forEach(p=>path(p,6,'#ad9b7d'));path(roadPts,16,'#b5a689');path(roadPts,9,'#767a77');for(let p of treePositions){mc.fillStyle='#4163449c';mc.beginPath();mc.arc(X(p[0]),Z(p[1]),3.3,0,Math.PI*2);mc.fill();}for(let b of buildings){mc.save();mc.translate(X(b.x),Z(b.z));mc.rotate(-b.angle);mc.fillStyle=b.shop?'#d9b670':'#d7d4c3';mc.fillRect(-b.w*.65,-b.d*.65,b.w*1.3,b.d*1.3);mc.strokeStyle='#344a3c';mc.lineWidth=1;mc.strokeRect(-b.w*.65,-b.d*.65,b.w*1.3,b.d*1.3);mc.restore();}
mc.fillStyle='#182e23';mc.font='bold 11px Arial';mc.fillText('Магазин',X(shop.position.x)+10,Z(shop.position.z)+9);mc.fillText('Остановка',X(stopCenter.x)-18,Z(stopCenter.z)-6);mc.fillText('СберБанк',X(-65),Z(-11));mc.fillStyle='#e2f1e2';mc.font='10px Arial';mc.fillText('ул. На Лальск',X(-90),Z(64));mc.save();mc.translate(X(camera.position.x),Z(camera.position.z));mc.rotate(-yaw);mc.fillStyle='#efffb8';mc.strokeStyle='#1f3925';mc.lineWidth=2;mc.beginPath();mc.moveTo(0,-11);mc.lineTo(6,7);mc.lineTo(0,4);mc.lineTo(-6,7);mc.closePath();mc.fill();mc.stroke();mc.restore();mc.fillStyle='#17291f';mc.fillRect(9,240,26,2);mc.font='10px Arial';mc.fillText('20 м',9,236);mc.strokeStyle='#ffffffa0';mc.strokeRect(.5,.5,259,259);}
// The village is static. Redraw on movement, jumps, camera changes or resize.
const lastView = new T.Matrix4();
let redraw = true;
renderer.domElement.addEventListener('webglcontextrestored',()=>{
  redraw=true;
  renderer.shadowMap.needsUpdate=true;
});
function frame(now){requestAnimationFrame(frame);let dt=Math.min(.05,(now-last)/1000);last=now;if(active&&started){let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);let r=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0);f+=motion.forward;r+=motion.right;if(keys.has('ArrowLeft'))yaw+=dt*1.5;if(keys.has('ArrowRight'))yaw-=dt*1.5;if(inForest)updateForest(f,r,dt);else {let run=keys.has('ShiftLeft')||keys.has('ShiftRight');let speed=run?6.0:2.9;if(f||r){let len=Math.max(1,Math.hypot(f,r));f/=len;r/=len;let dx=(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed*dt,dz=(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed*dt;if(valid(camera.position.x+dx,camera.position.z))camera.position.x+=dx;if(valid(camera.position.x,camera.position.z+dz))camera.position.z+=dz;walk+=dt*(run?16:9);}else walk=0;
if(keys.has('Space')&&groundY<=1.691){vertical=3.9;keys.delete('Space');}vertical-=9.8*dt;groundY=Math.max(1.69,groundY+vertical*dt);if(groundY===1.69)vertical=0;camera.position.y=walkingHeight(camera.position.x,camera.position.z)+groundY+(f||r?Math.sin(walk)*.027:0);camera.rotation.set(pitch,yaw,0,'YXZ');
const local=hall.worldToLocal(camera.position.clone());
if(Math.abs(local.x+10.1)<1.1 && local.z>17 && local.z<18.12)setForest(true);
}}
if(!inForest && now-mapTime>110){mapTime=now;if(!$("mapWrap").classList.contains("hidden"))drawMap();let x=camera.position.x,z=camera.position.z;$('coords').textContent=(60.5494782-z/111200).toFixed(5)+'° N · '+(48.8099753+x/54650).toFixed(5)+'° E';$('location').textContent=Math.hypot(x+41.6,z+2.8)<27?'СберБанк':Math.hypot(x-stopCenter.x,z-stopCenter.z)<10?'Остановка':Math.hypot(x-shop.position.x,z-shop.position.z)<23?'Магазин-лавка':distToRoad(x,z)<13?'Улица На Лальск':'Центр Лоймы';}
camera.updateMatrix();
if((inForest && active && (renderer.isWebGLRenderer || forest.indoors)) || redraw || !lastView.equals(camera.matrix)){
  renderer.render(inForest?forest.scene:scene,camera);
  lastView.copy(camera.matrix);
  redraw=false;
}
}
window.addEventListener('resize',()=>{redraw=true;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});drawMap();requestAnimationFrame(frame);
