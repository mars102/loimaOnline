import voiceUrl from '../assets/audio/friday.wav?url'

// The village registers its first frame during module initialization.
export async function loadGame() {
  const game = await import('./Game')
  game.configureAudio(voiceUrl)
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  return game
}
