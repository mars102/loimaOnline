import { climate } from '../Weather'
import * as T from 'three'

// Keep visual variation independent of village layout.
let seed = 2413
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function canvasMap(size: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!)
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

// Tileable noise baked once. The sky and ground only sample the finished maps.
function noise(size: number) {
  const values = new Float32Array(size * size)
  for (let n = 4; n <= size; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, random)
    const weight = Math.pow(4 / n, 0.62)
    for (let i = 0; i < values.length; i++) {
      const x = ((i % size) * n) / size,
        y = (Math.floor(i / size) * n) / size
      const u = x | 0,
        v = y | 0,
        a = (u + 1) % n,
        b = (v + 1) % n
      const tx = x - u,
        ty = y - v
      const top = grid[v * n + u] * (1 - tx) + grid[v * n + a] * tx
      const bottom = grid[b * n + u] * (1 - tx) + grid[b * n + a] * tx
      values[i] += weight * ((1 - ty) * top + ty * bottom - 0.5)
    }
  }
  return values
}

export function landscape(scene: T.Scene, grass: T.MeshStandardMaterial, sun: T.DirectionalLight) {
  const size = 512,
    field = noise(size)
  const clouds = canvasMap(size, (c) => {
    const pixels = c.createImageData(size, size)
    for (let i = 0; i < field.length; i++) {
      pixels.data[i * 4] = 119 + field[i] * 170
      pixels.data[i * 4 + 1] = 119 + field[(i + size * 5) % field.length] * 170
      pixels.data[i * 4 + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  clouds.colorSpace = T.NoColorSpace
  const sky = new T.Mesh(
    new T.SphereGeometry(325, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        daylight: climate.day,
        storm: climate.storm,
        wind: climate.wind,
        clouds: { value: clouds },
        sunDir: { value: sun.position.clone().normalize() },
      },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: `
      uniform float daylight, storm, wind; uniform sampler2D clouds;
      uniform vec3 sunDir;
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        float glow=max(0.,dot(d,sunDir));
        vec3 sky=mix(vec3(.99,.835,.695),vec3(.19,.39,.64),pow(h,.47));
        vec2 uv=.19*d.xz/(h+.08)+vec2(.002*wind,0.);
        vec2 cloud=texture2D(clouds,uv).rg;
        float density=cloud.r+.22*(texture2D(clouds,uv*3.7).g-.5);
        vec3 light=mix(vec3(.57,.64,.76),vec3(1.,.93,.84),clamp(.65+3.*(cloud.g-cloud.r),0.,1.));
        sky=mix(sky,light,smoothstep(.44,.68,density)*smoothstep(.015,.22,h));
        sky+=vec3(1.,.72,.44)*(.24*pow(glow,14.)+.28*pow(glow,220.));
        sky=mix(min(sky,vec3(1.)),vec3(1.,1.,.99),smoothstep(.99965,.99987,glow));
        vec3 dusk=mix(vec3(.1,.16,.28),vec3(.025,.045,.11),sqrt(h));
        float moon=smoothstep(.9992,.9996,glow);
        dusk+=vec3(.73,.83,.97)*moon;
        vec2 cell=d.xz/(1.+h)*210.;
        vec2 id=floor(cell);
        float seed=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
        float stars=(1.-smoothstep(.02,.17,length(fract(cell)-.5)))*step(.976,seed);
        dusk+=vec3(.8,.9,1.)*stars*smoothstep(.08,.38,h)*(1.-smoothstep(.4,.62,density));
        float twilight=4.*daylight*(1.-daylight);
        sky=mix(dusk,sky,daylight);
        sky=mix(sky,vec3(1.,.51,.27),twilight*exp(-h*4.)*(.25+.65*glow));
        sky=mix(sky,mix(vec3(.11,.18,.27),vec3(.61,.69,.78),daylight),storm*.82);
        gl_FragColor=vec4(sky,1.);
      }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 10
  scene.add(sky)

  grass.map = canvasMap(size, (c) => {
    const pixels = c.createImageData(size, size)
    for (let i = 0; i < field.length; i++) {
      const tone = field[i] * 30 + (random() - 0.5) * 23
      pixels.data.set([215 + tone, 228 + tone, 242 + tone, 255], i * 4)
    }
    c.putImageData(pixels, 0, 0)
    for (let i = 0; i < 35000; i++) {
      c.fillStyle = i % 2 ? '#ffffff65' : '#849cc024'
      c.fillRect(random() * 512, random() * 512, 1, random() * 5)
    }
  })
  grass.map.repeat.set(78, 78)
  grass.map.anisotropy = 4
  grass.map.userData.base = '#d7e4f2'

  const forest = canvasMap(1024, (c) => {
    for (let i = 0; i < 760; i++) {
      const x = random() * 1024,
        top = 285 + 55 * Math.sin(x * 0.019) + random() * 214
      c.fillStyle = 'hsl(210,18%,' + (18 + random() * 15) + '%)'
      c.beginPath()
      c.moveTo(x, top)
      c.lineTo(x - 14, top + 345)
      c.lineTo(x + 14, top + 345)
      c.fill()
      c.fillRect(x - 13, top + 330, 26, 550)
    }
  })
  forest.repeat.x = 10
  const horizon = new T.Mesh(
    new T.CylinderGeometry(206, 206, 35, 80, 1, true),
    new T.MeshBasicMaterial({ map: forest, side: T.BackSide, alphaTest: 0.43 }),
  )
  horizon.position.y = 8
  scene.add(horizon)
}

export function foliage() {
  const map = canvasMap(512, (c) => {
    for (let i = 0; i < 185; i++) {
      const angle = random() * 6.28,
        radius = Math.sqrt(random()) * 217
      const x = 256 + radius * Math.cos(angle),
        y = 256 + radius * Math.sin(angle)
      const value = 32 + random() * 47 + (1 - y / 512) * 22
      for (let j = 0; j < 14; j++) {
        c.fillStyle = 'hsl(208,12%,' + (value + random() * 9) + '%)'
        c.beginPath()
        c.ellipse(
          x + random() * 44 - 22,
          y + random() * 54 - 27,
          3 + random() * 5,
          3,
          random() * 3,
          0,
          6.29,
        )
        c.fill()
      }
    }
  })
  map.minFilter = T.LinearFilter
  map.generateMipmaps = false
  const vertices = [],
    uv = []
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4,
      tilt = i % 2 ? 0.28 : -0.24
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      const x = u * 2 - 1,
        y = v * 2 - 1
      vertices.push(
        x * Math.cos(a) - y * tilt * Math.sin(a),
        y,
        x * Math.sin(a) + y * tilt * Math.cos(a),
      )
      uv.push(u, v)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return { geo, material: new T.MeshBasicMaterial({ map, side: T.DoubleSide, alphaTest: 0.66 }) }
}
