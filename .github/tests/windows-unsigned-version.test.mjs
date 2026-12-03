/** Exercise the workflow's version step with isolated GitHub responses and environment. */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { load } from 'js-yaml'
import { gt } from 'semver'
import { validateDesktopBuildVersion } from '../../apps/desktop/scripts/desktop-build-version.mjs'

const workflow = load(readFileSync(new URL('../workflows/windows-x64-unsigned.yml', import.meta.url), 'utf8'))
const step = workflow.jobs.package.steps.find(step => step.id === 'version')
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor
const execute = new AsyncFunction('require', 'github', 'context', 'core', 'process', step.with.script)
const require = createRequire(import.meta.url)

async function resolveVersion({ product = '0.2.3-alpha.3', manual = '', attempt = '1', createdAt = '2026-12-02T16:00:00Z', pages } = {}) {
  const current = { id: 42, run_number: 105, workflow_id: 7, head_branch: 'pure-ci', created_at: createdAt }
  const queries = []
  const outputs = {}
  const github = {
    rest: { actions: {
      getWorkflowRun: async () => ({ data: current }),
      listWorkflowRuns: async query => {
        queries.push(query)
        return { data: (pages ?? [{ total_count: 1, workflow_runs: [current] }])[query.page - 1] }
      },
    } },
  }
  const core = {
    exportVariable: (name, value) => { outputs[name] = value },
    setOutput: (name, value) => { outputs[name] = value },
    info() {},
    summary: { addTable() { return this }, async write() {} },
  }
  await execute(name => name === 'node:fs'
    ? { readFileSync: () => JSON.stringify({ version: product }) } : require(name),
  github, { repo: { owner: 'test', repo: 'test' }, runId: 42, sha: 'abc' }, core,
  { env: { PACKAGE_BUILD_VERSION: manual, GITHUB_RUN_ATTEMPT: attempt } })
  assert.equal(outputs.PACKAGE_BUILD_VERSION, outputs.version)
  assert.equal(validateDesktopBuildVersion(outputs.version, product), outputs.version)
  return { version: outputs.version, queries }
}

test('first build uses the Shanghai creation date and a branch-scoped daily query', async () => {
  const { version, queries: [query] } = await resolveVersion()
  assert.equal(version, '0.2.3-alpha.3.20261203.1')
  assert.equal(query.branch, 'pure-ci')
  assert.equal(query.workflow_id, 7)
  assert.equal(query.created, '2026-12-02T16:00:00.000Z..2026-12-03T15:59:59.000Z')
})

test('counts failed and cancelled runs across pages, excluding newer runs', async () => {
  const { version } = await resolveVersion({ pages: [
    { total_count: 103, workflow_runs: Array.from({ length: 100 }, (_, i) => ({ id: 43 + i, run_number: 106 + i })) },
    { total_count: 103, workflow_runs: [{ id: 42, run_number: 105 }, { id: 41, run_number: 104, conclusion: 'failure' }, { id: 40, run_number: 103, conclusion: 'cancelled' }] },
  ] })
  assert.equal(version, '0.2.3-alpha.3.20261203.3')
})

test('reruns retain their date and append an ordered attempt', async () => {
  const first = await resolveVersion()
  const rerun = await resolveVersion({ attempt: '2' })
  assert.equal(rerun.version, '0.2.3-alpha.3.20261203.1.2')
  assert.ok(gt(rerun.version, first.version))
  assert.ok(gt('0.2.3-alpha.3.20261203.2', rerun.version))
})

test('next Shanghai day starts at one and sorts after the preceding day', async () => {
  const before = await resolveVersion({ createdAt: '2026-12-03T15:59:59Z' })
  const after = await resolveVersion({ createdAt: '2026-12-03T16:00:00Z' })
  assert.equal(after.version, '0.2.3-alpha.3.20261204.1')
  assert.ok(gt(after.version, before.version))
})

test('stable products receive the supported test prerelease', async () => {
  assert.equal((await resolveVersion({ product: '0.2.3' })).version, '0.2.3-test.20261203.1')
})

test('manual versions bypass history access', async () => {
  const { version, queries } = await resolveVersion({ manual: ' 0.2.3-alpha.3.20261203.9 ' })
  assert.equal(version, '0.2.3-alpha.3.20261203.9')
  assert.deepEqual(queries, [])
})

test('missing current run and truncated search results fail instead of reusing a number', async () => {
  await assert.rejects(resolveVersion({ pages: [{ total_count: 0, workflow_runs: [] }] }), /missing from workflow history/u)
  await assert.rejects(resolveVersion({ pages: [{ total_count: 1001, workflow_runs: [] }] }), /search limit/u)
  await assert.rejects(resolveVersion({ attempt: '0' }), /Invalid GITHUB_RUN_ATTEMPT/u)
  await assert.rejects(resolveVersion({ manual: 'bad\nversion' }), /single-line/u)
})
