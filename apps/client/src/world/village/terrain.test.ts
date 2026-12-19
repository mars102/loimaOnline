import { expect, test } from 'vitest'
import * as T from 'three'
import { panelHomes } from './panelHomes'
import { walkingHeight } from './terrain'
import type { Footprint } from './types'

test('the turn by the bank descends to level ground in front of all three buildings', () => {
  const heights = [
    [-40, 23.2],
    [-34, 40.4],
    [-40, 58],
    [-48.8, 70.8],
  ].map(([x, z]) => walkingHeight(x, z))
  expect(heights[0]).toBeCloseTo(0)
  for (let i = 1; i < heights.length; i++) expect(heights[i]).toBeLessThan(heights[i - 1])
  const buildings: Footprint[] = []
  panelHomes({ scene: new T.Scene(), obstacles: [], buildings })
  expect(buildings).toHaveLength(3)
  for (const { x, z, w, d, angle } of buildings) {
    for (const u of [-w / 2, 0, w / 2])
      for (const v of [-d / 2, d / 2, 7]) {
        const y = walkingHeight(
          x + u * Math.cos(angle) + v * Math.sin(angle),
          z - u * Math.sin(angle) + v * Math.cos(angle),
        )
        expect(y).toBeCloseTo(heights[3])
      }
  }
})
