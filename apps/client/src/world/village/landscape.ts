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
      uniforms: { clouds: { value: clouds }, sunDir: { value: sun.position.clone().normalize() } },
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
      fragmentShader: `
      uniform sampler2D clouds;
      uniform vec3 sunDir;
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        float glow=max(0.,dot(d,sunDir));
        vec3 sky=mix(vec3(.86,.91,.94),vec3(.20,.46,.82),pow(h,.48));
        vec2 uv=.19*d.xz/(h+.08);
        vec2 cloud=texture2D(clouds,uv).rg;
        float density=cloud.r+.22*(texture2D(clouds,uv*3.7).g-.5);
        vec3 light=mix(vec3(.68,.76,.85),vec3(1.,.99,.96),clamp(.65+3.*(cloud.g-cloud.r),0.,1.));
        sky=mix(sky,light,smoothstep(.57,.74,density)*smoothstep(.015,.22,h));
        sky+=vec3(1.,.87,.63)*(.23*pow(glow,12.)+.65*pow(glow,380.));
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
      const tone = field[i] * 57 + (random() - 0.5) * 53
      pixels.data.set([99 + tone, 126 + tone * 0.85, 55 + tone * 0.46, 255], i * 4)
    }
    c.putImageData(pixels, 0, 0)
    for (let i = 0; i < 35000; i++) {
      c.fillStyle = i % 2 ? '#e4da8190' : '#2e431591'
      c.fillRect(random() * 512, random() * 512, 1, random() * 5)
    }
  })
  grass.map.repeat.set(78, 78)
  grass.map.anisotropy = 4
  grass.map.userData.base = '#657b38'

  const forest = canvasMap(1024, (c) => {
    for (let i = 0; i < 760; i++) {
      const x = random() * 1024,
        top = 285 + 55 * Math.sin(x * 0.019) + random() * 214
      c.fillStyle = 'hsl(105,20%,' + (18 + random() * 15) + '%)'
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
        c.fillStyle = 'hsl(66,21%,' + (value + random() * 9) + '%)'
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
