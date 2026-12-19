import * as T from 'three'

export function winterAir(scene: T.Scene, sun: T.DirectionalLight, forest: boolean) {
  const time = { value: 0 },
    strength = { value: 0 }
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      uniforms: { time, strength, moonDir: { value: sun.position.clone().normalize() } },
      defines: { FOREST: forest ? 1 : 0 },
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
 varying vec3 ray;
 void main(){
 ray=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
 }`,
      fragmentShader: `
 uniform float time,strength;
 uniform vec3 moonDir;
 varying vec3 ray;
 void main(){
 vec3 d=normalize(ray);
 float h=d.y;
 if(h<.025) discard;
 float a=atan(d.x,-d.z);
 float t=time*.105;
 float fade=smoothstep(.03,.24,h)*(1.-smoothstep(.72,.97,h));
 vec3 light=vec3(0.);
 for(int i=0;i<2;i++){
 float k=float(i);
 float wave=a+sin(3.*a+t)*.12+sin(7.*a-t)*.045;
 float edge=.29+.13*k+.09*sin(wave*3.+t+2.*k)+.045*sin(wave*8.-t);
 float v=h-edge;
 float rays=.72+.18*sin(67.*wave+t*3.)+.10*cos(124.*wave-t);
 float band=smoothstep(-.04,.02,v)*exp(-max(0.,v)*9.)*rays;
 vec3 tint=mix(vec3(.08,.84,.55),vec3(.42,.21,.76),smoothstep(.015,.20,v));
 light+=tint*band*fade*(.32+.17*cos(4.*wave+t+k));
 }
 #if FOREST
 float m=max(0.,dot(d,moonDir));
 light+=vec3(.74,.83,1.)*(smoothstep(.99945,.99965,m)+.28*pow(m,75.));
 vec2 cell=d.xz/(1.+h)*210.;
 float star=fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
 light+=vec3(.85,.91,1.)*step(.977,star)*(1.-smoothstep(.01,.17,length(fract(cell)-.5)))*smoothstep(.08,.36,h);
 #endif
 gl_FragColor=vec4(light,strength);
 }`,
    }),
  )
  sky.name = 'Северное сияние'
  sky.frustumCulled = false
  sky.renderOrder = -10
  scene.add(sky)
  const breath = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { time },
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float time;
 varying vec2 coord;
 varying float age;
 void main(){
 age=mod(time,3.8)/1.95;
 coord=uv;
 vec2 center=vec2(-.045-.12*age,-.142+.2*age);
 vec2 extent=vec2(.1,.065)+age*vec2(.54,.32);
 gl_Position=projectionMatrix*vec4(center+position.xy*extent,-.32-.49*age,1.);
 }`,
      fragmentShader: `
 varying vec2 coord;
 varying float age;
 void main(){
 vec2 p=coord*2.-1.;
 p.y+=.105*sin(8.*p.x+age*7.)+.06*cos(13.*p.x-5.*age);
 float mist=(1.-smoothstep(.04,1.,length(p)))*(.82+.18*cos(p.y*11.+p.x*5.-age*9.));
 gl_FragColor=vec4(.84,.9,1.,mist*.21*smoothstep(0.,.16,age)*(1.-smoothstep(.23,1.,age)));
 }`,
    }),
  )
  breath.name = 'Пар дыхания'
  breath.frustumCulled = false
  breath.renderOrder = 20
  scene.add(breath)
  return (seconds: number, clearNight: number) => {
    time.value = seconds
    strength.value = clearNight
    sky.visible = clearNight > 0.01
    breath.visible = seconds % 3.8 < 1.95
  }
}
