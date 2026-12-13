import assert from 'node:assert/strict'
import test from 'node:test'
import { parseGpu } from '../index.js'

test('GPU samples preserve device names, convert MiB to GiB and keep missing readings null', () => {
  const csv = 'Card A, 50, 512, 8192, 61\r\nCard B, PCI, 0, 0, 4096, N/A\r\n'
  assert.deepEqual(parseGpu(csv), [
    { device: 'Card A', gpuUsage: 50, memoryUsage: 0.5, memoryTotal: 8, temperature: 61 },
    { device: 'Card B, PCI', gpuUsage: 0, memoryUsage: 0, memoryTotal: 4, temperature: null },
  ])
  assert.deepEqual(parseGpu(''), [])
})

test('the built client exposes a factory under the Graph Resources bundle ID', async () => {
  let bundle
  globalThis.window = { __ModuleLoader__: { load(value) { bundle = value } } }
  try {
    await import('../client.js')
    assert.equal(bundle.id, '@film6912/dsh-graph-resources')
    assert.equal(typeof bundle.factory, 'function')
  } finally {
    delete globalThis.window
  }
})
