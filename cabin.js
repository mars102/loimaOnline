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
    box(room,wood,0,1.3,s*2.15,5.6,2.6,.1);
    box(room,wood,s*2.8,1.3,0,.1,2.6,4.4);
  }
  box(room,brown,0,0,0,5.6,.1,4.4);
  box(room,wood,0,2.6,0,5.6,.1,4.4);
  box(room,brown,0,1.55,-2,1.62,1.14,.14);
  box(room,new T.MeshBasicMaterial({color:0x829abb}),0,1.55,-1.92,1.49,1.02,.04);
  box(room,brown,0,1.55,-1.88,.06,1.1,.05);
  box(room,brown,0,1.55,-1.88,1.5,.06,.05);
  for(let i=0;i<6;i++)box(room,i%2?0x98603c:0xa86d42,0,.74,-.35+i*.175,1.92,.1,.173);
  box(room,brown,0,.46,-.69,1.44,.1,.44);
  const skin=0xd29974,coat=0x354037,hat=0x191b21;
  oval(room,coat,0,.9,-.64,.32,.47,.23);
  for(const s of [-1,1]){
    oval(room,coat,s*.16,.56,-.52,.14,.13,.31);
    oval(room,coat,s*.16,.31,-.27,.1,.29,.12);
  }
  oval(room,skin,0,1.43,-.59,.18,.228,.184);
  oval(room,0x39271f,0,1.33,-.56,.166,.14,.16);
  oval(room,hat,0,1.59,-.61,.198,.176,.19);
  cylinder(room,hat,0,1.557,-.6,.201,.085);
  for(const s of [-1,1]){
    oval(room,white,s*.065,1.45,-.423,.032,.016,.012);
    oval(room,hat,s*.065,1.45,-.411,.012,.014,.006);
    oval(room,brown,s*.065,1.487,-.425,.045,.009,.012);
    oval(room,skin,s*.174,1.416,-.605,.03,.051,.035);
  }
  oval(room,skin,0,1.403,-.397,.03,.046,.039);
  const mouth=oval(room,0x190f0c,0,1.337,-.398,.052,.012,.009);
  const sleeve=oval(room,coat,0,0,0,.095,1,.095);
  const shoulder=new T.Vector3(-.25,1.16,-.6);
  const hand=oval(room,skin,0,0,0,.074,.068,.068);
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
  const voice=new Audio(new URL('./friday.m4a',import.meta.url));
  let time=0;
  function start(){
    time=0;
    voice.currentTime=0;
    voice.play().catch(()=>{});
  }
  function animate(dt){
    time+=dt;
    mouth.scale.y=time>1.3&&time<3.6?.016+.012*Math.sin(time*29):.005;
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
    return time<1.3?'В лесной будке':time<3.8?'«Всех с пятницей!»':t<5?'Талка · '+Math.min(5,Math.floor(t+.22))+' / 5':'Пять стопок · Квест пройден';
  }
  return {room,start,animate,stop:()=>voice.pause()};
}
