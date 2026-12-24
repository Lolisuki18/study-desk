import { expect, it } from 'vitest'
import { splitAtPauses } from './pieces'
import { SAMPLE_RATE } from './protocol'

/** a steady voice, silent between the given seconds */
const speech = (seconds: number, ...pauses: [number, number][]) =>
  Float32Array.from({ length: seconds * SAMPLE_RATE }, (_, i) => (pauses.some(([a, b]) => i >= a * SAMPLE_RATE && i < b * SAMPLE_RATE) ? 0 : i % 2 ? 0.5 : -0.5))
const lengths = (pieces: Float32Array[]) => pieces.map((p) => p.length / SAMPLE_RATE)

it('leaves a short recording whole', () => {
  expect(lengths(splitAtPauses(speech(28)))).toEqual([28])
})

it('cuts inside the pauses, loses nothing, and keeps every piece short enough for the model', () => {
  const parts = lengths(splitAtPauses(speech(65, [20, 21], [40, 41])))
  expect(parts).toHaveLength(3)
  expect(parts[0]).toBeGreaterThan(20)
  expect(parts[0]).toBeLessThan(21)
  expect(parts[0] + parts[1]).toBeGreaterThan(40)
  expect(parts[0] + parts[1]).toBeLessThan(41)
  expect(parts[0] + parts[1] + parts[2]).toBeCloseTo(65)
})

it('still cuts a speaker who never pauses', () => {
  const parts = lengths(splitAtPauses(speech(65)))
  expect(Math.max(...parts)).toBeLessThanOrEqual(28)
  expect(parts.reduce((a, b) => a + b)).toBeCloseTo(65)
})

it('drops silence, for which the model would make up words', () => {
  expect(splitAtPauses(speech(5, [0, 5]))).toEqual([])
})
