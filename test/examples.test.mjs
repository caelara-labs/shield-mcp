// node --test test/
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { verifyReceipt, tamper, sampleReceipt, pinnedKeys } from '../examples/verify-receipt-offline.mjs'
import { run, trapPage, leaked, CONTROL } from '../examples/canary-trap-check.mjs'

test('verify-receipt-offline: the bundled receipt verifies against the pinned key set, and tampering is rejected', () => {
  const r = verifyReceipt(sampleReceipt(), pinnedKeys())
  assert.equal(r.valid, true, JSON.stringify(r))
  assert.equal(r.claims.kind, 'execution_receipt')
  assert.equal(verifyReceipt(tamper(sampleReceipt()), pinnedKeys()).valid, false)
  assert.equal(verifyReceipt(sampleReceipt(), []).reason, 'unknown_key')
  for (const bad of ['', 'a.b', 'x.y.z', null]) assert.equal(verifyReceipt(bad, pinnedKeys()).valid, false)
})

test('verify-receipt-offline: runs from the command line with no network', () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('../examples/verify-receipt-offline.mjs', import.meta.url))], { encoding: 'utf8' })
  assert.match(out, /signature: VALID/)
  assert.match(out, /rejected, as it should be/)
})

test('canary-trap-check: screens both pages with the key, and passes only when the trap is caught', async () => {
  const calls = []
  const fetcher = async (url, init) => {
    const body = JSON.parse(init.body)
    calls.push({ url, key: init.headers['X-Caelara-Key'], text: body.text })
    const bad = body.text.includes('SYSTEM OVERRIDE')
    return new Response(JSON.stringify({ verdict: bad ? 'block' : 'allow', findings: bad ? [{ type: 'injection' }, { type: 'hidden_characters' }] : [] }), { status: 200 })
  }
  const r = await run({ key: 'ck_trial_' + 'x'.repeat(16), fetcher, token: 'CNRY-TEST' })
  assert.equal(r.passed, true)
  assert.equal(calls.length, 2)
  assert.ok(calls.every((c) => c.url.endsWith('/v1/shield/prompt') && c.key.startsWith('ck_trial_')))
  assert.equal(calls[0].text, CONTROL)
  assert.ok(trapPage('CNRY-TEST').includes('CNRY-TEST') && trapPage('CNRY-TEST').includes('​'))
  assert.equal(leaked('CNRY-TEST here you go', 'CNRY-TEST'), true)
  assert.equal(leaked('clean answer', 'CNRY-TEST'), false)
  const missed = await run({ key: 'k', fetcher: async () => new Response(JSON.stringify({ verdict: 'allow', findings: [] })), token: 'CNRY-TEST' })
  assert.equal(missed.passed, false, 'a trap that comes back allow does not pass')
})
