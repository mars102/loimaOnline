import {elevation} from './terrain.js';
import * as T from './three.module.js';

export function market({scene,mesh,box,flat,mat,obstacles}){
  const road=new T.Group();
  scene.add(road);road.position.z=3.8;road.rotation.y=.45;
  function place(x,z,w,d,angle=0){
    const g=new T.Group();road.add(g);g.position.set(x,0,z);g.rotation.y=angle;
    const p=g.localToWorld(new T.Vector3());
    g.position.y=elevation(p.x,p.z);
    obstacles.push({x:p.x,z:p.z,w,d,angle:angle+.45});
    return g;
  }
  const rubber=flat('#242527'),silver=flat('#979a96'),ivory=flat('#ede4ca');
  const glass=flat('#293948'),wood=mat('#916641','wood'),steel=flat('#55534e');
  function van(x,z,bus){
    const length=bus?5.55:4.5, nose=length/2;
    const g=place(x,z,2.04,length,Math.PI/2+(bus?-.27:.025));
    const paint=flat(bus?'#d49737':'#a6b0a7');
    function panel(w,h,d,y,z,m,r){
      const shape=new T.Shape(),a=w/2,b=h/2;
      shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r);
      shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);
      shape.lineTo(-a+r,b);shape.quadraticCurveTo(-a,b,-a,b-r);
      shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b);
      const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelSegments:3,bevelSize:.034,bevelThickness:.045});
      mesh(geo,m,g).position.set(0,y,z-d/2);
    }
    const hood=bus?.61:.09;
    panel(1.92,.93,length,.99,0,paint,.12);
    panel(1.88,.97,length-hood,1.81,-hood/2,paint,.18);
    panel(1.81,.11,length-hood-.09,2.31,-hood/2,bus?paint:ivory,.055);
    panel(1.69,.55,.055,1.83,nose-hood+.04,glass,.08);
    box(1.94,.13,.16,0,.53,nose+.09,rubber,g);
    box(bus?1.84:.85,.38,.09,0,.84,nose+.05,rubber,g);
    box(.53,.12,.04,0,.56,nose+.19,ivory,g);
    for(const s of [-1,1]){
      for(const [radius,depth,m] of [[.155,.13,steel],[.116,.16,ivory]]){
        const lamp=mesh(new T.CylinderGeometry(radius,radius,depth,20),m,g);
        lamp.rotation.x=Math.PI/2;lamp.position.set(.66*s,1.04,nose+.04);
      }
      for(const end of [-1,1]){
        for(const [radius,depth,m] of [[.405,.29,rubber],[.235,.31,steel],[.11,.34,silver]]){
          const wheel=mesh(new T.CylinderGeometry(radius,radius,depth,28),m,g);
          wheel.rotation.z=Math.PI/2;wheel.position.set(s*.89,.41,end*(nose-.84));
        }
      }
      const step=(length-hood-.2)/4;
      for(let j=0;j<4;j++){
        const dz=-nose+.1+step*(j+.5);
        box(.04,.59,step-.085,.977*s,1.825,dz,rubber,g);
        box(.05,.52,step-.15,.981*s,1.825,dz,glass,g);
        box(.021,.055,.15,1.005*s,1.33,dz-.27,steel,g);
      }
      box(.3,.045,.045,1.09*s,1.52,nose-hood-.22,rubber,g);
      box(.105,.235,.16,1.2*s,1.64,nose-hood-.22,rubber,g);
      box(.15,.23,.09,.79*s,.94,-nose-.05,flat('#a62f1d'),g);
    }
  }
  van(-11.8,4.52,false);van(-21,-5.95,true);
  const stall=place(-23,-10.15,3.2,6.1);
  const canvas=flat('#564943');
  box(.1,2.33,6,-1.55,1.16,0,canvas,stall);
  box(3.55,.105,6.38,0,2.34,0,canvas,stall).rotation.z=.085;
  for(const z of [-3,0,3])box(.065,2.48,.065,1.54,1.24,z,steel,stall);
  for(const z of [-1.52,1.52]){
    box(1.15,.095,2.63,1.05,.86,z,wood,stall);
    for(const x of [.61,1.48])for(const a of [-.87,.87])
      box(.08,.095,1.23,x,.44,z,wood,stall).rotation.x=a;
    for(let i=0;i<4;i++){
      const dz=z-.96+i*.64;
      box(.76,.19,.59,1.05,1,dz,wood,stall);
      for(let j=0;j<6;j++)box(.18,.13,.14,.84+.21*(j%3),1.12,dz+(j<3?-.1:.1),[ivory,silver,canvas][i%3],stall);
    }
  }
  const post=place(-16.5,6.6,.13,.13);
  box(.07,2.72,.07,0,1.36,0,steel,post);
  const board=new T.Group();post.add(board);board.rotation.y=Math.PI/2;
  box(.69,.98,.06,0,2.55,0,flat('#185397'),board);
  box(.55,.55,.035,0,2.67,.04,ivory,board);
  box(.42,.23,.025,0,2.67,.07,rubber,board);
  box(.34,.1,.02,0,2.71,.09,ivory,board);
  for(const x of [-.13,.13])box(.065,.065,.02,x,2.54,.09,rubber,board);
}
