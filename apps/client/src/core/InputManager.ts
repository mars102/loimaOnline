export const compact = matchMedia('(pointer:coarse), (max-width:820px), (max-height:520px)')

export function setupControls(keys: Set<string>) {
  const get = (id: string) => document.getElementById(id)!
  const places = get('places'),
    bar = document.querySelector('.controlbar')!
  const map = get('mapToggle'),
    head = document.querySelector('.map-head')!
  const stick = get('stick'),
    knob = stick.firstElementChild as HTMLElement
  const motion = { forward: 0, right: 0 }
  let pointer: number | null = null

  function release() {
    pointer = null
    motion.forward = motion.right = 0
    knob.style.transform = ''
  }
  function move(e: PointerEvent) {
    if (pointer !== e.pointerId) return
    const rect = stick.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    const distance = Math.hypot(x, y)
    const radius = rect.width * 0.3
    const scale = Math.max(radius, distance)
    knob.style.transform = `translate(${(x * radius) / scale}px,${(y * radius) / scale}px)`
    motion.right = distance < 6 ? 0 : x / scale
    motion.forward = distance < 6 ? 0 : -y / scale
  }
  stick.onpointerdown = (e) => {
    if (pointer !== null) return
    pointer = e.pointerId
    stick.setPointerCapture(pointer)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture =
    stick.onpointercancel =
    stick.onpointerup =
      (e) => {
        if (pointer === e.pointerId) release()
      }
  function closePlaces() {
    bar.classList.remove('open')
    places.setAttribute('aria-expanded', 'false')
  }
  function showMap(open: boolean) {
    get('mapWrap').classList.toggle('hidden', !open)
    map.textContent = compact.matches ? '⌖' : open ? '−' : '+'
    map.title = open ? 'Скрыть карту' : 'Показать карту'
    map.setAttribute('aria-expanded', String(open))
  }
  function reset() {
    release()
    keys.clear()
    closePlaces()
  }
  function layout() {
    reset()
    ;(compact.matches ? document.querySelector('.tools')! : head).append(map)
    showMap(!compact.matches && innerWidth >= 1250 && innerHeight >= 760)
  }
  map.onclick = () => {
    closePlaces()
    showMap(get('mapWrap').classList.contains('hidden'))
  }
  places.onclick = () => {
    showMap(false)
    places.setAttribute('aria-expanded', String(bar.classList.toggle('open')))
  }
  bar.addEventListener('click', closePlaces)
  get('world').addEventListener('pointerdown', closePlaces)
  get('info').addEventListener('click', reset)
  if (!document.fullscreenEnabled) get('full').hidden = true
  compact.addEventListener('change', layout)
  window.addEventListener('blur', reset)
  window.addEventListener('resize', reset)
  document.addEventListener('visibilitychange', reset)
  layout()
  return motion
}
