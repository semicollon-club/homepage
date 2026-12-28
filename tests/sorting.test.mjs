import test from 'node:test'
import assert from 'node:assert/strict'
import { shuffled, traceSort } from '../src/lib/sorting.ts'

for (const method of ['insertion', 'selection']) {
  test(method + ' replays the same input without mutating it', () => {
    for (const values of [[], [1], [3, 2, 1], [2, 7, 3, 2, 0], shuffled([4, 5, 3, 1, 2])]) {
      const input = [...values]
      const frames = traceSort(input, method)
      const final = frames.at(-1)
      assert.deepEqual(input, values)
      assert.deepEqual(frames[0].values, values)
      assert.deepEqual(final.values, values.toSorted((a, b) => a - b))
      assert.equal(final.comparisons, frames.filter(frame => frame.action === 'Compare').length)
      assert.equal(final.swaps, frames.filter(frame => frame.action === 'Swap').length)
    }
  })
}

test('the nearly sorted example has a single inversion', () => {
  const input = [1, 2, 3, 4, 6, 5, 7, 8, 9, 10]
  const insertion = traceSort(input, 'insertion').at(-1)
  const selection = traceSort(input, 'selection').at(-1)
  assert.equal(insertion.comparisons, 10)
  assert.equal(selection.comparisons, 45)
  assert.equal(insertion.swaps, 1)
  assert.equal(selection.swaps, 1)
})
