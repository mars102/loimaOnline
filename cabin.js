import {decorate} from './holidays.js';
import * as T from './three.module.js';

export const doorZ=-82;
export const clearing=(x,z)=>Math.hypot(x,z-doorZ)<10;

function paint(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  draw(c.getContext('2d'));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map});
}

export function createCabin(forest,x){
  const outside=new T.Group(),room=new T.Scene();
  outside.position.set(x,0,doorZ);
  forest.add(outside);
  const wood=paint(512,512,c=>{
    c.fillStyle='#be9066';c.fillRect(0,0,512,512);
    for(let i=0;i<24000;i++){
      c.save();c.translate(Math.random()*512,Math.random()*512);
      c.rotate(Math.random()*Math.PI);
      c.fillStyle=i%2?'#663c1a36':'#fff0c336';
      c.fillRect(0,0,14,3);c.restore();
    }
  });
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16);
  function add(parent,geo,color,a,b,c,w,h,d){
    const m=new T.Mesh(geo,color.isMaterial?color:new T.MeshStandardMaterial({color}));
    m.scale.set(w,h,d);m.position.set(a,b,c);parent.add(m);
    return m;
  }
  const box=(parent,...args)=>add(parent,cube,...args);
  const oval=(parent,...args)=>add(parent,sphere,...args);
  const cylinder=(parent,color,a,b,c,r,h)=>add(parent,new T.CylinderGeometry(1,1,1,32),color,a,b,c,r,h,r);
  const white=0xe6edf7,brown=0x5b3827;
  box(outside,wood,-.65,1.3,-2.25,5.6,2.6,4.5);
  box(outside,brown,-.65,2.64,-2,6.3,.16,5.6);
  box(outside,white,-.65,2.84,-2,6.34,.26,5.65);
  box(outside,white,0,1.16,.06,1.04,2.32,.1);
  box(outside,0x15181c,0,1.49,.12,.83,1.39,.035);
  box(outside,white,.36,1.13,.17,.04,.32,.06);
  box(outside,brown,0,.07,.29,1.3,.14,.62);
  for(let i=0;i<5;i++){
    box(outside,brown,-2.38,i*.14+.1,.44,1.93,.12,.69);
    box(outside,white,-2.38,i*.14+.17,.44,1.97,.055,.72);
  }
  const glow=new T.PointLight(0xffcc88,5,6);
  glow.position.set(0,2.25,1.2);outside.add(glow);

  room.background=new T.Color(brown);
  room.add(new T.HemisphereLight(0xffedd7,0x92755f,1.1));
  const light=new T.PointLight(0xffdfb8,6,6);
  light.position.set(-.6,2.16,.85);room.add(light);
  for(const s of [-1,1]){
    box(room,wood,0,1.3,s<0?-2.15:3.35,5.6,2.6,.1);
    box(room,wood,s*2.8,1.3,.6,.1,2.6,5.6);
  }
  box(room,brown,0,0,.6,5.6,.1,5.6);
  box(room,wood,0,2.6,.6,5.6,.1,5.6);
  // Pine boards and exposed beams.
  const pine=paint(1024,256,c=>{
    c.fillStyle='#ab744a';c.fillRect(0,0,1024,256);
    for(let i=0;i<1100;i++){
      const y=Math.random()*256;
      c.strokeStyle=i%2?'#49201624':'#ffce8522';
      c.beginPath();
      c.moveTo(0,y);
      c.bezierCurveTo(340,y+Math.sin(y*.08)*14,650,y-10,1024,y+4);
      c.stroke();
    }
    for(let i=0;i<5;i++){
      c.fillStyle='#45251788';
      c.beginPath();c.ellipse(Math.random()*1024,Math.random()*256,18,6,0,0,7);c.fill();
    }
  });
  for(let i=0;i<17;i++){
    if(i<13)box(room,pine,0,.1+i*.2,-2.085,5.55,.194,.04);
    box(room,pine,0,.048,-2+i*.33,5.55,.04,.323);
  }
  for(const s of [-1,1]){
    box(room,brown,s*2.6,1.3,-1.98,.18,2.6,.18);
    box(room,brown,0,2.44,s*1.57,5.6,.19,.16);
  }
  const view=paint(512,384,c=>{
    c.fillStyle='#91b3da';c.fillRect(0,0,512,384);
    for(let i=0;i<46;i++){
      const x=Math.random()*512,y=240+i*2;
      for(let j=0;j<6;j++){
        const w=12+j*6,h=y-250+j*37;
        c.fillStyle=i<22?'#567390':'#254758';
        c.beginPath();c.moveTo(x,h);c.lineTo(x-w,h+76);c.lineTo(x+w,h+76);c.fill();
        c.fillStyle='#dae9fa';
        c.beginPath();c.moveTo(x,h);c.lineTo(x-w*.92,h+64);c.lineTo(x+w*.92,h+64);c.fill();
      }
    }
    c.fillStyle='#d5e8ff';c.fillRect(0,325,512,59);
    for(let i=0;i<400;i++)c.fillRect(Math.random()*512,Math.random()*384,2,2);
  });
  const windowMat=new T.MeshBasicMaterial({map:view.map});
  box(room,pine,0,.95,-1.83,1.83,.08,.33);
  const door=new T.Group();
  door.rotation.y=Math.PI;
  door.position.z=1.2;
  room.add(door);
  box(door,brown,0,1.14,-2,1.18,2.28,.13);
  box(door,white,0,1.12,-1.92,1.03,2.14,.08);
  box(door,windowMat,0,1.48,-1.87,.86,1.21,.04);
  box(door,0x293438,-.38,1.02,-1.81,.18,.04,.09);
  const exit=paint(256,80,c=>{
    c.fillStyle='#14654c';c.fillRect(0,0,256,80);
    c.fillStyle='#fff';c.font='bold 49px Arial';c.fillText('ВЫХОД',28,58);
  });
  box(door,new T.MeshBasicMaterial({map:exit.map}),0,1.85,-1.83,.62,.19,.02);

  const iron=0x2d3034;
  cylinder(room,iron,-1.68,1.66,-1.47,.112,1.85);
  box(room,iron,-1.68,.5,-1.47,.78,.85,.67);
  box(room,0x141619,-1.68,.5,-1.11,.61,.6,.07);
  box(room,new T.MeshBasicMaterial({color:0xff8626}),-1.68,.48,-1.06,.46,.32,.05);
  for(let i=-2;i<=2;i++)box(room,iron,-1.68+i*.1,.49,-1.02,.024,.38,.04);
  const fire=new T.PointLight(0xff691f,1.4,3);
  fire.position.set(-1.68,.52,-.92);room.add(fire);
  cylinder(room,iron,-1.02,1.98,-.38,.014,1.24);
  cylinder(room,iron,-1.02,1.88,-.38,.18,.075);
  oval(room,new T.MeshBasicMaterial({color:0xffe6a1}),-1.02,1.79,-.38,.092,.116,.092);
  for(const s of [-1,1]){
    box(room,brown,s*.8,.39,.39,.085,.78,.085);
    box(room,brown,s*.8,.39,-.29,.085,.78,.085);
  }
  cylinder(room,0x979fa6,-.73,1.005,.06,.076,.42);
  cylinder(room,0x94251c,-.73,1.238,.06,.077,.055);
  cylinder(room,white,.66,.864,.08,.084,.144);
  cylinder(room,0x48291c,.66,.938,.08,.072,.004);
  add(room,new T.TorusGeometry(.038,.008,8,24),white,.755,.869,.08,1.25,1.3,1.3);
  box(room,brown,0,1.55,-2,1.62,1.14,.14);
  box(room,windowMat,0,1.55,-1.92,1.49,1.02,.04);
  box(room,brown,0,1.55,-1.88,.06,1.1,.05);
  box(room,brown,0,1.55,-1.88,1.5,.06,.05);
  for(let i=0;i<6;i++)box(room,pine,0,.74,-.35+i*.175,1.92,.1,.173);
  box(room,brown,0,.46,-.69,1.44,.1,.44);
  const skin=0xd29974,coat=0x354037,hat=0x191b21;
  oval(room,coat,0,.9,-.64,.32,.47,.23);
  for(const s of [-1,1]){
    oval(room,coat,s*.16,.56,-.52,.14,.13,.31);
    oval(room,coat,s*.16,.31,-.27,.1,.29,.12);
  }
  const face=new T.Group();
  face.position.set(0,1.4,-.54);
  room.add(face);
  const beard=0x39251d;
  oval(face,skin,0,.026,-.036,.143,.193,.153);
  oval(face,beard,0,-.061,-.026,.144,.139,.149);
  oval(face,beard,0,-.127,.053,.104,.082,.084);
  const eyes=[];
  for(const s of [-1,1]){
    oval(face,skin,s*.141,.002,-.04,.024,.044,.024);
    oval(face,0xa66850,s*.15,.004,-.027,.011,.024,.014);
    oval(face,skin,s*.059,-.014,.078,.063,.054,.039);
    oval(face,0xb87e5b,s*.054,.038,.102,.044,.026,.014);
    const eye=new T.Group();
    eye.position.set(s*.055,.037,.113);
    eye.rotation.y=s*.28;
    face.add(eye);eyes.push(eye);
    oval(eye,0xe2d6c6,0,0,0,.024,.009,.006);
    oval(eye,0x483225,-s*.003,0,.005,.009,.009,.003);
    oval(eye,0x171311,-s*.003,0,.008,.005,.006,.002);
    oval(eye,white,-.005,.003,.01,.002,.002,.001);
    oval(face,beard,s*.055,.064,.111,.044,.009,.008).rotation.z=s*.1;
    oval(face,0xbd8161,s*.016,-.016,.134,.015,.013,.012);
    oval(face,beard,s*.024,-.047,.139,.034,.013,.012).rotation.z=-s*.23;
    oval(face,0x29352f,s*.147,-.185,-.04,.073,.133,.16).rotation.z=-s*.52;
  }
  oval(face,skin,0,.018,.116,.018,.059,.02);
  oval(face,skin,0,-.009,.136,.021,.022,.021);
  oval(face,0xa35849,0,-.066,.136,.04,.013,.007);
  const mouth=oval(face,0x311a16,0,-.063,.143,.035,.005,.005);
  oval(face,hat,0,.166,-.05,.162,.133,.174);
  cylinder(face,hat,0,.119,-.042,.17,.071);
  for(let i=0;i<56;i++){
    const a=i*Math.PI/28;
    oval(face,0x303036,.168*Math.sin(a),.12,.168*Math.cos(a)-.042,.006,.035,.006);
  }
  const hairs=new T.InstancedMesh(new T.ConeGeometry(.0025,.026,4),new T.MeshStandardMaterial({color:0x261c19}),420);
  const strand=new T.Object3D();
  for(let i=0;i<420;i++){
    const a=(Math.random()-.5)*2.85,b=Math.random()*1.25;
    strand.position.set(.145*Math.sin(a)*Math.cos(b),-.064-.14*Math.sin(b),.15*Math.cos(a)*Math.cos(b)-.025);
    strand.rotation.set(2.85,0,Math.sin(a)*.5);
    strand.updateMatrix();hairs.setMatrixAt(i,strand.matrix);
  }
  face.add(hairs);
  box(room,0x1e2724,0,1.02,-.407,.025,.42,.015);
  box(room,0x9c9885,0,1.02,-.397,.006,.41,.008);
  for(let i=0;i<4;i++)oval(room,0x414f43,0,.86+i*.093,-.619,.301,.083,.207);
  const sleeve=oval(room,coat,0,0,0,.095,1,.095);
  const shoulder=new T.Vector3(-.25,1.16,-.6);
  const hand=new T.Group();
  room.add(hand);
  oval(hand,skin,0,0,0,.048,.067,.058);
  for(let i=0;i<4;i++){
    oval(hand,skin,.044,.037-i*.023,.046,.048,.013,.016);
    oval(room,skin,.24+i*.028,.838,-.013,.015,.019,.062);
  }
  oval(hand,skin,.04,.05,-.036,.043,.019,.023);
  oval(room,coat,.28,1,-.38,.096,.106,.315).rotation.x=.4;
  oval(room,skin,.29,.86,-.077,.083,.061,.084);
  const glass=new T.MeshStandardMaterial({color:0xc2e6ff,transparent:true,opacity:.32,roughness:.14,depthWrite:false});
  const bottle=new T.Group();room.add(bottle);
  cylinder(bottle,glass,0,0,0,.058,.246);
  oval(bottle,glass,0,.12,0,.058,.044,.058);
  cylinder(bottle,glass,0,.2,0,.024,.125);
  const label=paint(384,256,c=>{
    c.fillStyle='#f7fcff';c.fillRect(0,0,384,256);
    c.textAlign='center';c.fillStyle='#173765';c.font='bold 66px Arial';
    c.fillText('ТАЛКА',192,94);
    c.font='25px Arial';c.fillText('В О Д К А',192,37);
    c.fillStyle='#759fcc';c.fillRect(0,114,384,79);
    for(let i=0;i<28;i++){
      c.beginPath();c.moveTo(i*15,117+24*Math.sin(i));c.lineTo(i*15-16,192);c.lineTo(i*15+16,192);
      c.fillStyle=i%2?'#416391':'#dcefff';c.fill();
    }
    c.fillStyle='#173765';c.fillText('СИБИРЬ',192,231);
  });
  add(bottle,new T.CylinderGeometry(1,1,1,32,1,true,-1.36,2.72),label,0,0,0,.059,.19,.059);
  const liquid=[],rim=new T.TorusGeometry(.038,.003,8,28);
  for(let i=0;i<5;i++){
    const a=(i-2)*.14;
    cylinder(room,glass,a,.843,.2,.038,.105);
    add(room,rim,white,a,.896,.2,1,1,1).rotation.x=Math.PI/2;
    liquid.push(cylinder(room,0xaacadd,a,.8,.2,.034,.001));
  }
  const stream=cylinder(room,0xceeaff,0,1,.2,.004,.1);
  const twinkle=decorate(outside,room,box,oval,cylinder);
  const voice=new Audio(new URL('./friday.wav',import.meta.url));
  voice.preload='auto';
  let failed=false;
  let time=0;
  function start(){
    time=0;
    voice.currentTime=0;
    failed=false;
    voice.play().catch(error=>{if(error.name!=='AbortError')failed=true;});
  }
  function animate(dt){
    time+=dt;
    twinkle(time);
    fire.intensity=1.5+.18*Math.sin(time*11)+.09*Math.sin(time*19);
    face.rotation.y=.095*Math.sin(time*1.6);
    face.rotation.x=.06+.09*Math.sin(time*1.8);
    for(const eye of eyes)eye.scale.y=1-.96*Math.pow(Math.max(0,Math.cos(time*1.9+1)),160);
    mouth.scale.y=time>1.3&&time<3.6?.009+.006*Math.sin(time*29):.003;
    const t=Math.max(0,(time-1)/1.35),i=Math.min(4,Math.floor(t)),phase=Math.min(1,t-i);
    const smooth=T.MathUtils.smoothstep;
    const tilt=smooth(phase,0,.24)-smooth(phase,.78,1);
    const target=(i-2+smooth(phase,.82,1)*(i<4?1:0))*.14;
    const angle=-2.03*tilt;
    bottle.rotation.z=angle;
    bottle.position.set(target+.263*Math.sin(angle),1.11-.08*tilt,.2);
    hand.position.copy(bottle.position);
    hand.position.x-=.081;
    sleeve.position.lerpVectors(shoulder,hand.position,.5);
    sleeve.scale.y=shoulder.distanceTo(hand.position)*.51;
    sleeve.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),hand.position.clone().sub(shoulder).normalize());
    stream.visible=phase>=.24&&phase<=.78;
    stream.position.set(target,.898,.2);
    stream.scale.y=.045;
    liquid.forEach((m,j)=>{
      m.scale.y=.001+.079*smooth(t-j,.24,.78);
      m.position.y=.798+m.scale.y/2;
    });
    if(failed)return 'Нажмите «Повторить реплику»';
    return time<1.3?'В лесной будке':time<3.8?'«Всех с пятницей!»':t<5?'Талка · '+Math.min(5,Math.floor(t+.22))+' / 5':'Квест пройден · Выход за спиной';
  }
  return {room,start,animate,stop:()=>voice.pause()};
}
