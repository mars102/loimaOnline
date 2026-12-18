import {createCabin,doorZ,clearing} from './cabin.js';
import {winter} from './winter.js';
import * as T from './three.module.js';

function snowBike(){
  const bike=new T.Group();
  const black=0x20232b, steel=0x89949c, rubber=0x11151c;
  function part(w,h,d,x,y,z,color,round=false){
    const geometry=round?new T.CylinderGeometry(w/2,w/2,h,16):new T.BoxGeometry(w,h,d);
    const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.65}));
    mesh.position.set(x,y,z);
    bike.add(mesh);
    return mesh;
  }
  part(.58,.24,1.56,0,.15,.28,rubber);
  for(let i=0;i<20;i++)part(.61,.26,.034,0,.14,-.47+i*.08,black);
  part(.7,.06,1.7,0,.31,.28,steel);
  part(.53,.38,.48,0,.53,.26,black);
  part(.32,.23,.12,0,.5,.5,steel);
  for(let i=0;i<8;i++)part(.015,.14,.02,-.11+i*.031,.5,.57,rubber);
  part(.56,.3,.49,0,.49,.83,steel);
  part(.59,.045,.52,0,.66,.83,black);
  part(.105,.32,0,-.17,.84,.9,steel,true);
  part(.108,.047,0,-.17,1.02,.9,0xb32624,true);
  part(.36,.14,.36,0,.72,-.27,black);
  part(.16,.4,.18,0,.52,-.27,steel);
  part(.08,.84,.08,0,.68,-.91,black).rotation.x=.17;
  function handle(width,diameter,x,color){
    part(diameter,width,0,x,1.09,-.84,color,true).rotation.z=Math.PI/2;
  }
  handle(.88,.036,0,steel);
  part(.21,.105,.09,0,1.1,-.84,black);
  part(.15,.055,.01,0,1.11,-.79,0x97bfc4);
  for(const s of [-1,1]){
    handle(.21,.055,s*.36,rubber);
    for(let i=0;i<9;i++)handle(.008,.059,s*(.27+i*.021),black);
    part(.026,.06,.065,s*.24,1.09,-.84,0xc82820);
    part(.17,.05,.97,s*.32,.04,-.96,black);
    part(.17,.05,.27,s*.32,.105,-1.55,black).rotation.x=.55;
    part(.05,.29,.05,s*.32,.19,-.91,steel);
    part(.032,.032,.58,s*.33,.56,.81,steel);
    for(const z of [.54,1.08])part(.032,.24,.032,s*.33,.44,z,steel);
  }
  part(.68,.05,.06,0,.31,-.91,steel);
  part(.1,.05,.55,0,.3,-.67,black);
  part(.66,.032,.032,0,.56,1.08,steel);
  return bike;
}

export function createForest(software){
  const scene=new T.Scene(),bike=snowBike(),trees=[];
  scene.background=new T.Color(0xd4e1ed);
  scene.fog=new T.FogExp2(0xd4e1ed,.033);
  const sun=new T.DirectionalLight(0xffefd7,1.45);
  sun.position.set(-5,9,-3);
  scene.add(bike,sun,new T.HemisphereLight(0xe4efff,0x9aaabe,1.65));
  const snow=new T.Mesh(new T.PlaneGeometry(260,260),new T.MeshStandardMaterial({color:0xc2d4eb}));
  snow.rotation.x=-Math.PI/2;
  scene.add(snow);
  let seed=127;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const trail=z=>6*Math.sin(z*.075)*Math.min(1,Math.max(0,(Math.abs(z)-22)/20));
  for(let i=0;i<2400;i++){
    const x=random()*212-106,z=random()*212-106;
    if(!clearing(x,z) && Math.abs(x-trail(z))>3.1 && x*x+z*z>25)trees.push({x,z,size:.5+random()*.78});
  }
  let snowfall;
  if(!software){
    scene.remove(snow);
    sun.intensity=.48;
    sun.color.set(0xe4eeff);
    scene.children.find(child=>child.isHemisphereLight).intensity=.94;
    snowfall=winter(scene,bike,trees,trail,random);
  }else{
    function layer(geometry,color,level){
      const material=new T.MeshLambertMaterial({color});
      for(const {x,z,size} of trees){
        const tree=new T.Mesh(geometry,material);
        tree.position.set(x,level*size,z);
        tree.scale.setScalar(size);
        scene.add(tree);
      }
    }
    layer(new T.CylinderGeometry(.11,.2,3,6),0x55453e,1.5);
    for(let i=0;i<3;i++){
      const radius=1.5-i*.29;
      layer(new T.ConeGeometry(radius,3,8),0x25453e,2.6+i*1.35);
      layer(new T.ConeGeometry(radius*.92,2.83,8),0xe2edfc,2.96+i*1.35);
    }
    // Twin packed tracks through the clearing.
    for(const side of [-1,1]){
      const path=[];
      for(let z=-96;z<=96;z++)path.push(new T.Vector3(trail(z)+side*.34,-.147,z));
      scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),192,.18,8),new T.MeshBasicMaterial({color:0xb1c7df})));
    }
  }
  const doorX=trail(doorZ),cabin=createCabin(scene,doorX);
  let riding=false,speed=0,inside=false;
  const parked=new T.Vector3();
  function stop(){
    cabin.stop();
    inside=false;
  }
  function free(x,z,r){
    const margin=r>1?3:r;
    if(x>doorX-3.5-margin && x<doorX+2.2+margin && z>doorZ-4.6-margin && z<doorZ+margin)return false;
    if(Math.abs(x-doorX+2.38)<1+r && Math.abs(z-doorZ-.44)<.38+r)return false;
    return Math.max(Math.abs(x),Math.abs(z))<94 && !trees.some(t=>(t.x-x)**2+(t.z-z)**2<r*r);
  }
  function reset(camera){
    riding=false;
    speed=0;
    bike.position.set(0,0,0);
    bike.rotation.y=0;
    camera.position.set(1.35,1.69,2.35);
  }
  function update(camera,yaw,pitch,f,r,dt,action){
    const p=camera.position,b=bike.position;
    const distance=Math.hypot(p.x-doorX,p.z-doorZ);
    if(inside){
      const step=dt*2/Math.max(1,Math.hypot(f,r));
      const x=T.MathUtils.clamp(p.x+step*(Math.cos(yaw)*r-Math.sin(yaw)*f),-2.46,2.46);
      const z=T.MathUtils.clamp(p.z-step*(Math.cos(yaw)*f+Math.sin(yaw)*r),-1.76,2.94);
      const clear=(x,z)=> (Math.abs(x)>1.21 || z>.85) &&
        Math.hypot(x-1.43,z+1.16)>.84 && Math.hypot(x+1.68,z+1.47)>.7;
      if(clear(x,p.z))p.x=x;
      if(clear(p.x,z))p.z=z;
      if(Math.abs(p.x)<.49 && p.z>2.8)action=true;
    }
    if(action && inside){
      stop();
      p.copy(parked);
      yaw=Math.PI;
      pitch=-.16;
      camera.rotation.set(pitch,yaw,0,'YXZ');
      return {yaw,pitch,near:true,label:'E · Войти',hint:'Лесная будка'};
    }else if(action && !riding && distance<2.2 && p.z>doorZ){
      inside=true;
      parked.copy(p);
      p.set(0,1.42,T.MathUtils.clamp(.2+.97/camera.aspect,1.33,1.98));
      yaw=0;
      pitch=-.17;
      cabin.start();
    }
    if(inside){
      camera.rotation.set(pitch,yaw,0,'YXZ');
      return {yaw,pitch,near:true,label:'E · В лес',hint:cabin.animate(dt)};
    }
    if(action && riding){
      for(let i=0;i<16;i++){
        const angle=yaw+i*Math.PI/8;
        const x=b.x+1.95*Math.cos(angle),z=b.z-1.95*Math.sin(angle);
        if(!free(x,z,.44))continue;
        p.set(x,1.69,z);
        yaw=Math.atan2(x-b.x,z-b.z);
        pitch=-.47;
        if(distance<9){
          yaw=Math.atan2(x-doorX,z-doorZ);
          pitch=-.1;
        }
        riding=false;
        speed=0;
        break;
      }
    }else if(action && Math.hypot(p.x-b.x,p.z-b.z)<3.3){
      riding=true;
      yaw=bike.rotation.y;
      pitch=-.036;
    }
    if(riding){
      yaw-=r*dt*1.65;
      bike.rotation.y=yaw;
      speed=T.MathUtils.damp(speed,f*(f<0?4:12),3,dt);
      const x=b.x-Math.sin(yaw)*speed*dt,z=b.z-Math.cos(yaw)*speed*dt;
      if(free(x,z,1.84))b.set(x,0,z);
      else speed=0;
      p.set(b.x-.09*Math.sin(yaw),1.52,b.z-.09*Math.cos(yaw));
    }else{
      const step=dt*3/Math.max(1,Math.hypot(f,r));
      const x=p.x+(Math.cos(yaw)*r-Math.sin(yaw)*f)*step;
      const z=p.z-(Math.cos(yaw)*f+Math.sin(yaw)*r)*step;
      const clear=(x,z)=>free(x,z,.44)&&Math.hypot(x-b.x,z-b.z)>1.65;
      if(clear(x,p.z))p.x=x;
      if(clear(p.x,z))p.z=z;
    }
    snowfall?.(p,dt);
    const vibration=riding?speed*.00065*Math.sin(performance.now()*.012):0;
    camera.rotation.set(pitch+vibration,yaw,vibration*.45,'YXZ');
    const atDoor=!riding && Math.hypot(p.x-doorX,p.z-doorZ)<2.2 && p.z>doorZ;
    const hint=riding?(distance<7?'Слезь и подойди к двери':Math.round(Math.abs(speed)*3.6)+' км/ч · До будки '+Math.round(distance)+' м'):
      atDoor?'Лесная будка':Math.hypot(p.x-doorX,p.z-doorZ)<9?'Подойди к белой двери':null;
    return {yaw,pitch,riding,near:atDoor||Math.hypot(p.x-b.x,p.z-b.z)<3.3,label:atDoor?'E · Войти':null,hint};
  }
  return {get indoors(){return inside},get scene(){return inside?cabin.room:scene},reset,update,stop,replay:cabin.start};
}
