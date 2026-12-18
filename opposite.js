import {elevation} from './terrain.js';
import * as T from './three.module.js';

export function opposite({scene,box,mesh,mat,flat,buildings,obstacles,dirt,concrete}){
  const g=new T.Group(),angle=.54;
  g.position.set(-11.6,0,-25);
  g.rotation.y=angle;
  scene.add(g);
  const add=(...args)=>box(...args,g);
  function footprint(x,z,w,d,label){
    const p=g.localToWorld(new T.Vector3(x,0,z));
    const b={x:p.x,z:p.z,w,d,angle,label};
    obstacles.push(b);
    if(label)buildings.push(b);
  }
  let seed=812;
  const r=()=> (seed=seed*16807%2147483647)/2147483647;
  function surface(color,draw,repeat=1){
    const c=document.createElement('canvas');c.width=c.height=512;
    const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,512,512);
    draw(ctx);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.x=repeat;map.anisotropy=4;map.userData.base=color;
    return new T.MeshStandardMaterial({map,side:T.DoubleSide});
  }
  const plaster=surface('#d6d5c8',c=>{
    for(let i=0;i<32000;i++){
      c.fillStyle=r()<.5?'#625d5121':'#fffde537';
      c.fillRect(r()*512,r()*512,r()*8,r()*5);
    }
    for(let i=0;i<260;i++){
      c.fillStyle='#48453317';c.fillRect(r()*512,512,r()*9,-(r()**3)*95);
    }
    const a=c.createLinearGradient(0,0,0,512);
    a.addColorStop(0,'#1b1b16af');a.addColorStop(.14,'#15192100');
    a.addColorStop(.8,'#39372000');a.addColorStop(1,'#38402293');
    c.fillStyle=a;c.fillRect(0,0,512,512);
  },7);
  const zinc=surface('#c6cbd0',c=>{
    for(let x=0;x<512;x+=64){
      c.fillStyle='#52585e';c.fillRect(x,0,2,512);
      c.fillStyle='#ffffff';c.fillRect(x+2,0,3,512);
    }
    for(let i=0;i<4500;i++){c.fillStyle='#51493514';c.fillRect(r()*512,r()*512,2,r()*30);}
  },6);
  const blue=mat('#12678a','roof',2),frame=flat('#dfddcc'),steel=flat('#643e31');
  const charcoal=flat('#272720'),wood=mat('#86644a','wood',1);
  const panes=surface('#37413c',c=>{
    const a=c.createLinearGradient(0,0,0,512);
    ['#13282e','#779094','#364637','#6f7054','#293634'].forEach((s,i)=>a.addColorStop(i/4,s));
    c.fillStyle=a;c.fillRect(0,0,512,512);
    for(let i=0;i<1400;i++){c.fillStyle='#0a1a1770';c.fillRect(r()*512,140+r()*185,4,r()*25);}
  });
  function gable(x,z,w,d,y,h,material,end,turn=false){
    const group=new T.Group();g.add(group);group.position.set(x,y,z);
    if(turn)group.rotation.y=Math.PI/2;
    const shape=new T.Shape();shape.moveTo(-d/2,0);shape.lineTo(0,h);shape.lineTo(d/2,0);
    for(const side of [-1,1]){
      const slope=box(w+.64,.11,Math.hypot(d/2,h)+.45,0,h/2,side*d/4,material,group);
      slope.rotation.x=side*Math.atan2(h,d/2);
      const wall=mesh(new T.ShapeGeometry(shape),end,group);
      wall.position.x=side*w/2;wall.rotation.y=side*Math.PI/2;
    }
  }
  add(33,4.2,14,0,2.1,0,plaster);
  footprint(0,0,33,14,'Белое здание');
  gable(-3.2,0,26.6,14,4.23,2.6,zinc,wood);
  gable(13.1,0,14.2,7,4.24,2.9,zinc,mat('#494744','wood'),true);
  function windowAt(x,z,y,w,h){
    add(w+.18,h+.2,.13,x,y,z,frame);
    add(w,h,.09,x,y,z+.08,panes);
    add(.055,h,.06,x,y,z+.15,frame);
    add(w,.055,.06,x,y+h*.29,z+.15,frame);
    add(w+.26,.08,.28,x,y-h/2-.1,z+.04,concrete);
  }
  for(const x of [-15,-12.5,-10,-7.5,-2.5])windowAt(x,7,1.96,1.49,1.76);
  for(const x of [-1,1.6,5.4])add(.19,4.1,.19,x,2.05,7,plaster);
  add(9.4,2.52,2,12,1.26,8,plaster);
  footprint(12,8,9.4,2);
  add(10,.14,2.55,12,2.6,8.15,zinc).rotation.x=.07;
  for(let i=0;i<5;i++)windowAt(8.15+i*1.35,9,1.43,1.2,1.86);
  windowAt(15.27,9,1.12,1.52,2.08);
  add(3.2,3.32,2.4,-5,1.66,8.2,blue);
  footprint(-5,8.2,3.2,2.4);
  gable(-5,8.35,2.85,3.42,3.32,.81,blue,blue,true);
  add(1.19,2.25,.1,-5.64,1.68,9.45,steel);
  add(1.03,2.12,.1,-5.64,1.66,9.52,charcoal);
  add(.42,.64,.04,-4.43,2.16,9.44,flat('#db6339'));
  add(.24,.13,.16,-5.04,3.14,9.46,frame);
  for(let i=0;i<4;i++)add(1.45,.15,1.32-i*.31,-5.64,.08+i*.15,10.06-i*.155,steel);
  for(const x of [-6.34,-4.94]){
    add(.065,.95,.065,x,.52,10.7,steel);
    add(.075,.075,1.54,x,1.24,10.05,steel).rotation.x=.39;
  }
  for(let i=0;i<7;i++)add(.184,.07,6,-6.22+i*.193,.06,13.7,wood);
  add(3.45,.035,6.6,-3.18,-.008,13.8,dirt);

  // Roadside shelter, open towards the shop.
  const teal=flat('#1c9fae'),lining=mat('#aeb5b4','roof',1);
  const sx=-10.1,sz=17.45;
  add(3.72,.085,1.97,sx,.045,sz,concrete);
  const beacon=new T.MeshBasicMaterial({color:0xbaff57,side:T.DoubleSide});
  const ring=new T.Mesh(new T.RingGeometry(.59,.68,64),beacon);
  ring.rotation.x=-Math.PI/2;
  ring.position.set(sx,.103,sz);
  g.add(ring);
  const marker=surface('#163d36',c=>{
    c.fillStyle='#bcff69';
    c.fillRect(0,0,512,512);
    c.fillStyle='#14332b';
    c.fillRect(6,16,500,480);
    c.textAlign='center';
    c.fillStyle='#bcff69';
    c.font='bold 54px Arial';
    c.save();c.scale(1,3);c.fillText('ЗИМНИЙ ЛЕС',256,80);c.restore();
    c.font='bold 37px Arial';
    c.scale(1,3);c.fillText('Войди в круг',256,137);
  });
  const signpost=new T.Mesh(new T.PlaneGeometry(2.25,.68),new T.MeshBasicMaterial({map:marker.map}));
  signpost.position.set(sx,1.62,sz-.79);
  g.add(signpost);
  for(let i=0;i<2;i++){
    for(const side of [-1,1]){
      const arm=new T.Mesh(new T.BoxGeometry(.4,.065,.045),beacon);
      arm.position.set(sx+side*.155,.54+i*.25,sz);
      arm.rotation.z=side*.65;
      g.add(arm);
    }
  }
  for(const side of [-1,1]){
    const x=sx+side*1.75;
    add(.06,1.53,1.67,x,1.32,sz,lining);
    add(.38,.09,1.57,x-side*.21,.48,sz,wood);
    for(const dz of [-.84,.84]){
      add(.058,2.24,.058,x,1.13,sz+dz,steel);
      add(.046,.45,.046,x-side*.34,.25,sz+dz*.83,steel);
    }
    footprint(x-side*.16,sz,.38,1.7);
  }
  add(3.5,1.53,.06,sx,1.32,sz-.84,lining);
  footprint(sx,sz-.84,3.5,.1,'Остановка');
  for(let i=0;i<16;i++){
    const a=(i-7.5)*.11;
    add(3.95,.058,.17,sx,.99+1.57*Math.cos(a),sz+1.57*Math.sin(a),teal).rotation.x=a;
  }
  for(let i=0;i<11;i++){
    const x=-25+i*1.81;
    add(.043,.87,.043,x,.43,16,charcoal);
    if(i<10)for(const angle of [-.39,.39])add(1.95,.029,.03,x+.905,.44,16,charcoal).rotation.z=angle;
  }
  footprint(-15.95,16,18.1,.05);

  // Layered sprays of leaves on branching trunks.
  const spray=surface('transparent',c=>{
    for(let i=0;i<275;i++){
      const a=r()*6.28,d=Math.sqrt(r())*221,x=256+d*Math.cos(a),y=256+d*Math.sin(a);
      c.fillStyle='hsl(79, 35%, '+(17+r()*27+(512-y)*.028)+'%)';
      for(let j=0;j<10;j++){
        c.beginPath();c.ellipse(x+r()*42-21,y+r()*42-21,3+r()*5,2+r()*2,r()*3,0,6.29);c.fill();
      }
    }
  });
  spray.alphaTest=.47;
  const leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),spray,4900);
  const dummy=new T.Object3D();g.add(leaves);leaves.castShadow=leaves.receiveShadow=true;
  let count=0;
  function tree(x,z,h,birch=false){
    const world=g.localToWorld(new T.Vector3(x,0,z));
    const base=elevation(world.x,world.z);
    const trunk=mesh(new T.CylinderGeometry(.034*h,.014*h,h*.55,9),birch?frame:wood,g);
    trunk.rotation.z=Math.PI;trunk.position.set(x,base+h*.27,z);
    if(birch){
      for(const sign of [-1,1]){
        const limb=mesh(new T.CylinderGeometry(.035,.12,h*.52,8),frame,g);
        limb.position.set(x+sign*.65,base+h*.57,z+.6);
        limb.rotation.z=-sign*.24;
      }
    }
    if(h>3)footprint(x,z,.56,.56);
    for(let i=0;i<14;i++){
      const a=i*2.4,d=h*(.12+r()*.28),y=h*(.49+r()*.44)-d*.35;
      const tip=new T.Vector3(x+Math.cos(a)*d,base+y,z+Math.sin(a)*d);
      const start=new T.Vector3(x,base+h*.25,z),dir=tip.clone().sub(start);
      const branch=mesh(new T.CylinderGeometry(.015,h*.014,dir.length(),6),wood,g);
      branch.position.copy(start).addScaledVector(dir,.5);
      branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());
      for(let j=0;j<4;j++){
        dummy.position.copy(tip);dummy.rotation.set(r()-.5,j*.81,r()*2);
        dummy.scale.setScalar(h*(.34+r()*.18));dummy.updateMatrix();
        leaves.setMatrixAt(count++,dummy.matrix);
      }
    }
  }
  for(const t of [[-11.8,13.6,8.9],[-14,13,7.7],[2.5,12.7,7.2],[3.6,13,6.2],
    [-14,15,2.3],[-13,14.8,2],[-8,14,1.6],[1.3,15,2.6],[2.7,15,2.1],[4,14,1.7],[-8,9,1.35]])tree(...t);
  for(const [x,z,h] of [[-7,19,4.2],[-8,18,3.3],[-9,19,3.8],[-11,19,2.6],[-10,23,7.7],[-20,39,9.1],[-22,41,7.4],[-25,42,8.2],[-29,41,4.4],[-18,38,3.5],[-44,44,7.4],[-49,46,8.2],[-57,49,9.8],[-53,23,2.6],[-57,24,2.3],[-59,26,2],[-61,27,3.6],[-65,28,8.7],[-71,36,9.3],[-75,39,9.8],[-83,45,11],[-87,50,10],[-93,54,10],[-66,56,11],[-75,63,12],[-82,68,11],[-91,75,10],[13.8,-9.6,1.3],[14,-8.4,1.6],[14,-11,1.1],[14.4,-12,1.2],[15.4,-8,1.7],[16,-8.4,1.5],[18,-8,1.8],[36,-22,9],[39,-24,8],[42,-23,10],[34,-3,8],[15,-9,3.7],[15,-10.9,3.1],[14,-12,1.65],[18,-9.6,3.3],[23,-16,11],[25,-18,12],[26,-20,11],[32,-19,8],[21,3.6,2.8],[29,1,6]]){
    const p=g.worldToLocal(new T.Vector3(x,0,z));
    tree(p.x,p.z,h,h>=8);
  }
  // Shrubs along the fence, leaving the boardwalk clear.
  for(const [u,v,h] of [[-10,10,6.1],[-9,12,2.8],[-7.5,12,2.7],[-6,11,2.4],[-5,12,1.9],
    [-4.6,13,1.15],[-.4,11,2.25],[1.2,11,1],[3.6,12,1.48],[6.3,12,1.1],[-16,1,6],[-20,2,7]]){
    const p=g.worldToLocal(new T.Vector3(-41.6+u*Math.cos(.52)+v*Math.sin(.52),0,-2.8-u*Math.sin(.52)+v*Math.cos(.52)));
    tree(p.x,p.z,h);
  }
  leaves.count=count;
  return g;
}
