import { winterAir } from './WinterAir'
import * as T from 'three'

export const climate = {
  day: { value: 1 },
  storm: { value: 0 },
  wind: { value: 0 },
  reach: 56,
  particles: 0.64,
  accumulated: 0,
  squall: 0,
  automatic: false,
  snow: 0.45,
  fog: 0,
  light: false,
}
let elapsed = 0
export function weather(
  dt: number,
  period: string,
  forecast: string,
  light: boolean,
  shared?: number,
) {
  elapsed = shared ?? elapsed + dt
  const sun = Math.cos((elapsed * Math.PI) / 180)
  const front = Math.sin((elapsed * Math.PI) / 49)
  const day =
    period === 'auto' ? T.MathUtils.smoothstep(sun, -0.65, 0.65) : period === 'day' ? 1 : 0
  climate.automatic = forecast === 'auto'
  const storm =
    forecast === 'auto'
      ? Math.max(climate.squall, T.MathUtils.smoothstep(front, 0.32, 1))
      : Number(forecast === 'storm')
  climate.day.value = day
  climate.storm.value = storm
  climate.wind.value += dt * (1 + storm * 2)
  climate.fog =
    forecast === 'auto' ? T.MathUtils.smoothstep(-front, 0.4, 1) : Number(forecast === 'fog')
  climate.snow = forecast === 'auto' ? Math.max(storm, 0.35 + front * 0.65) : storm
  climate.accumulated += dt * climate.snow
  climate.light = light
}

export function outdoorLighting(
  scene: T.Scene,
  sun: T.DirectionalLight,
  sky: T.HemisphereLight,
  forest: boolean,
) {
  const air = winterAir(scene, sun, forest)
  const base = sun.intensity,
    ambient = sky.intensity
  const fog = scene.fog as T.FogExp2
  const density = fog.density
  const original = fog.color.clone(),
    night = new T.Color(0x152440),
    grey = new T.Color(0xa6b8c8)
  const noon = sun.color.clone(),
    sunset = new T.Color(0xffa372),
    moon = new T.Color(0x9abaff)
  const torch = new T.SpotLight(0xffeed2, 23, 22, 0.63, 0.74, 1.35)
  scene.add(torch, torch.target)
  return (camera: T.PerspectiveCamera) => {
    const day = climate.day.value,
      storm = climate.storm.value
    const clearNight = (1 - day) * (1 - storm) * (1 - climate.fog)
    air(elapsed, clearNight)
    const twilight = 4 * day * (1 - day) * (1 - storm)
    sun.color.copy(moon).lerp(noon, day).lerp(sunset, twilight)
    sun.intensity = base * (0.07 + 0.93 * day + 0.21 * clearNight) * (1 - 0.68 * storm)
    sky.intensity = ambient * (0.34 + 0.66 * day)
    fog.density =
      (forest ? Math.max(2.85 / climate.reach, density * Math.sqrt(56 / climate.reach)) : density) +
      (forest ? 0.033 : 0.046) * climate.fog +
      0.025 * storm
    fog.color
      .copy(original)
      .lerp(grey, storm)
      .lerp(night, 1 - day)
    if (scene.background instanceof T.Color) scene.background.copy(fog.color)
    torch.visible = climate.light
    if (torch.visible) {
      torch.position.copy(camera.position)
      camera.getWorldDirection(torch.target.position).add(camera.position)
    }
  }
}
