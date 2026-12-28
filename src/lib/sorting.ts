export type Algorithm = 'insertion' | 'selection'
export interface SortFrame {
  values: number[]
  pair: number[]
  comparisons: number
  swaps: number
  action: 'Ready' | 'Compare' | 'Swap' | 'Sorted'
}

// Keep both traces independent of the original sequence so they can be replayed in sync.
export function traceSort(input: number[], method: Algorithm) {
  const values = [...input]
  const frames: SortFrame[] = []
  let comparisons = 0
  let swaps = 0
  function capture(action: SortFrame['action'], ...pair: number[]) {
    frames.push({ values: [...values], action, pair, comparisons, swaps })
  }
  function less(i: number, j: number) {
    comparisons++
    capture('Compare', i, j)
    return values[i] < values[j]
  }
  function swap(i: number, j: number) {
    swaps++
    const temp = values[i]
    values[i] = values[j]
    values[j] = temp
    capture('Swap', i, j)
  }

  capture('Ready')
  if (method === 'insertion') {
    for (let i = 1; i < values.length; i++) {
      for (let j = i; j > 0 && less(j, j - 1); j--) swap(j, j - 1)
    }
  } else {
    for (let i = 0; i < values.length - 1; i++) {
      let min = i
      for (let j = i + 1; j < values.length; j++) {
        if (less(j, min)) min = j
      }
      if (min !== i) swap(i, min)
    }
  }
  capture('Sorted')
  return frames
}

export function shuffled(input: number[]) {
  const values = [...input]
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = values[i]
    values[i] = values[j]
    values[j] = temp
  }
  return values
}
