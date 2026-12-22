export type VoiceFrame = {
  speaker?: 'local' | 'phone'
  id: string
  name: string
  distance: number
  audio: string
}
type Area = 'forest' | 'village'
type Channel = {
  broadcast?: string
  area: Area
  receive: (frames: VoiceFrame[]) => void
  frames: Uint8Array[]
}
let active: Channel | undefined
export function voiceChannel(channel?: Channel) {
  active = channel
}
export function voicePacket(area: Area) {
  const current = active
  if (current?.area !== area) return
  const frames = current.frames.splice(0)
  const audio = frames.length
    ? btoa(frames.map((f) => String.fromCharCode(...f)).join(''))
    : undefined
  return {
    payload: { audio, broadcast: current.broadcast },
    receive(frames: VoiceFrame[]) {
      if (active === current) current.receive(frames)
    },
  }
}
