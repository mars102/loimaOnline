import {clearing} from './cabin.js';
import * as T from './three.module.js';

// Draw each branch once, then reuse the canopy on intersecting planes.
function canopy(random,kind){
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=1024;
  const c=canvas.getContext('2d');
  c.lineCap='round';
  function line(x,y,u,v,width,color){
    c.strokeStyle=color;
    c.lineWidth=width;
    c.beginPath();
    c.moveTo(x,y);
    c.lineTo(u,v);
    c.stroke();
  }
  function twig(x,y,dx,dy,w,depth){
    const u=x+dx,v=y+dy;
    line(x,y,u,v,w,'#252d36');
    line(x,y-w*.5,u,v-w*.5,w*.55,'#acbccd');
    if(!depth)return;
    for(let i=0;i<4;i++){
      const t=.32+i*.21;
      twig(x+dx*t,y+dy*t,dx*(.25+random()*.32),dy*.35+(random()-.58)*Math.abs(dx),w*.58,depth-1);
    }
  }
  if(kind===1){
    for(let i=0;i<44;i++){
      const y=70+random()*780;
      twig(256,y,(i%2?1:-1)*(45+random()*89),random()*136-98,5+random()*5,3);
    }
  }else{
    for(let i=0;i<100;i++){
      const y=945-i*9,x=256+(random()-.5)*35;
      const length=(i%2?1:-1)*(30+y*.21)*(.36+random()*.59);
      const drop=20+random()*93;
      for(let j=0;j<24;j++){
        const t=j/24,u=x+t*length,v=y+drop*t*t;
        for(let n=0;n<6;n++)line(u,v,u+random()*36-18,v+random()*55,3+random()*5,n%2?'#182e30':'#304342');
      }
      const thickness=(kind===2?35:13)*(.6+random());
      for(let j=0;j<23;j++){
        const t=j/23,u=x+t*length,v=y+drop*t*t+random()*7;
        const w=thickness*(.7+random()*.45);
        line(u,v,u+length/20,v+3,w,'#758599');
        line(u,v-w*.27,u+length/20,v-w*.25,w*.86, i%3?'#d8e2eb':'#b1c2d4');
      }
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshLambertMaterial({map,alphaTest:.42,side:T.DoubleSide});
}

export function winter(scene,bike,trees,trail,random){
  scene.background=new T.Color(0x899ab5);
  scene.fog=new T.FogExp2(0x617493,.051);
  const groups=[[],[],[]];
  for(const tree of trees)groups[random()<.43?1:0].push(tree);
  for(let z=-102;z<102;z+=.85){
    if(clearing(0,z))continue;
    for(const side of [-1,1]){
      const x=trail(z)+side*(2.45+random()*1.9);
      groups[2].push({x,z,size:.14+random()*.26});
      if(random()<.55){
        const tree={x:x+side*1.6,z,size:1+random()*.6};
        trees.push(tree);
        groups[random()<.5?1:0].push(tree);
      }
    }
  }
  const dummy=new T.Object3D();
  function batch(items,geometry,material,count,height){
    const mesh=new T.InstancedMesh(geometry,material,items.length*count);
    items.forEach(({x,z,size},i)=>{
      const angle=random()*Math.PI;
      dummy.position.set(x,height*size-.08,z);
      dummy.scale.setScalar(size);
      for(let j=0;j<count;j++){
        dummy.rotation.y=angle+j*Math.PI/count;
        dummy.updateMatrix();
        mesh.setMatrixAt(i*count+j,dummy.matrix);
      }
    });
    scene.add(mesh);
  }
  batch(trees,new T.CylinderGeometry(.065,.21,12,7),new T.MeshLambertMaterial({color:0x413c39}),1,6);
  groups.forEach((items,i)=>batch(items,new T.PlaneGeometry(i===2?7:5,12),canopy(random,i),3,6));

  // Concentrate terrain vertices near the trail to resolve the narrow ruts.
  const ground=new T.PlaneGeometry(1,1,160,900);
  ground.rotateX(-Math.PI/2);
  const positions=ground.attributes.position,colors=[];
  for(let i=0;i<positions.count;i++){
    const z=positions.getZ(i)*220,k=i%161-80;
    const d=Math.abs(k)<=50?k*.065:Math.sign(k)*(3.25+Math.pow(Math.abs(k)-50,1.4));
    const x=trail(z)+d;
    const edge=T.MathUtils.smoothstep(Math.abs(d),.68,2.7);
    const rut=Math.exp(-(((Math.abs(d)-.32)/.115)**2));
    const ripple=Math.sin(x*3+z)*Math.cos(z*2.7)+Math.sin(z*.73+x);
    const h=edge*(.23+.085*ripple)-rut*.054+.006*ripple+random()*(.005+edge*.05);
    positions.setXYZ(i,x,h,z);
    const shade=.91-.24*edge+.055*ripple+random()*.06-.14*rut;
    colors.push(shade*.77,shade*.86,shade);
  }
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  ground.computeVertexNormals();
  scene.add(new T.Mesh(ground,new T.MeshLambertMaterial({vertexColors:true})));
  const lamp=new T.SpotLight(0xfff9ed,44,16,.68,.85,1.35);
  lamp.position.set(0,1.07,-1);
  lamp.target.position.set(0,0,-6);
  bike.add(lamp,lamp.target);

  const flakes=new Float32Array(900*3);
  for(let i=0;i<flakes.length;i++)flakes[i]=random()*19-9.5;
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(flakes,3));
  const snow=new T.Points(geometry,new T.PointsMaterial({color:0xeff8ff,size:.027,opacity:.66,transparent:true,depthWrite:false}));
  snow.frustumCulled=false;
  scene.add(snow);
  return (p,dt)=>{
    for(let i=0;i<flakes.length;i++){
      const center=i%3===0?p.x:i%3===1?p.y:p.z;
      flakes[i]+=dt*(i%3===1?-1.35:.23);
      flakes[i]-=19*Math.round((flakes[i]-center)/19);
    }
    geometry.attributes.position.needsUpdate=true;
  };
}
