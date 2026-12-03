import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, basename, resolve } from 'node:path';
import { Readable } from 'node:stream';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { apply, ROUTES } from './lib/index.js';

async function harness(t) {
  const root = await mkdtemp(join(tmpdir(), 'wanhua-skill-test-'));
  t.after(async () => {
    // Verify the absolute temporary target before recursively deleting test fixtures.
    assert.equal(dirname(resolve(root)), resolve(tmpdir()));
    assert.ok(basename(root).startsWith('wanhua-skill-test-'));
    await rm(root, { recursive: true, force: true });
  });
  const project = join(root, 'project');
  const other = join(root, 'other');
  await mkdir(join(project, '.git'), { recursive: true });
  await mkdir(join(other, '.git'), { recursive: true });
  const routes = new Map();
  const disposers = [];
  let cwds = [project];
  let invalidations = 0;
  const ctx = {
    webServer: { register(route) { assert.ok(!routes.has(route.path)); routes.set(route.path, route); return () => routes.delete(route.path); } },
    skills: { snapshot: async () => ({ complete: true, skills: [] }), invalidateCache() { invalidations++; } },
    sessions: { list: () => cwds.map(cwd => ({ header: { cwd } })) },
    logger: { warn(error) { throw error; } },
    get(name) { return this[name]; },
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose); },
    emit() {}
  };
  apply(ctx, { dshHome: join(root, 'home'), agentsHome: join(root, 'agents') });
  t.after(() => { for (const dispose of disposers.reverse()) dispose(); });
  async function call(key, body, query = '', overrides = {}) {
    const path = ROUTES[key];
    const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
    Object.assign(req, { method: body === undefined ? 'GET' : 'POST', url: path + query,
      headers: { host: '127.0.0.1:60179', origin: 'http://127.0.0.1:60179' }, socket: { remoteAddress: '127.0.0.1' }, ...overrides });
    const res = { writeHead(status, headers) { this.status = status; this.headers = headers; }, end(text) { this.body = JSON.parse(text); } };
    await routes.get(path).handler(req, res);
    return res;
  }
  return { root, project, other, routes, call, ctx, setCwds(value) { cwds = value; }, invalidations: () => invalidations };
}

const skill = (name) => `---\nname: ${name}\ndescription: Test skill\n---\n\nFollow the test instructions.\n`;

test('isolated create, read, disable, edit, trash and catalog refresh', async t => {
  const h = await harness(t);
  assert.equal(h.routes.size, 9);
  const created = await h.call('create', { root: 'user', cwd: h.project, name: 'test-skill', description: 'Testing', content: 'Instructions' });
  assert.equal(created.status, 200);
  const path = created.body.path;
  assert.equal(path, join(h.root, 'home/skills/test-skill/SKILL.md'));
  const listed = await h.call('list');
  assert.ok(listed.body.groups.flatMap(g => g.skills).some(s => s.name === 'test-skill'));
  const query = `?name=test-skill&path=${encodeURIComponent(path)}`;
  assert.equal((await h.call('read', undefined, query)).body.content, 'Instructions');
  assert.equal((await h.call('setEnabled', { name: 'test-skill', path, enabled: false })).body.enabled, false);
  const edited = await h.call('update', { name: 'test-skill', path, description: 'Updated', content: 'Revised' });
  assert.equal(edited.status, 200);
  assert.equal(edited.body.disabled, true);
  assert.match(await readFile(path, 'utf8'), /disable-model-invocation: true/);
  assert.equal((await h.call('create', { root: 'user', cwd: h.project, name: 'test-skill', description: 'Duplicate', content: 'No' })).status, 409);
  assert.equal((await h.call('delete', { name: 'test-skill', path: path + '.stale' })).status, 409);
  const deleted = await h.call('delete', { name: 'test-skill', path });
  assert.equal(deleted.status, 200);
  assert.match(await readFile(deleted.body.moved, 'utf8'), /Revised/);
  assert.ok(h.invalidations() >= 4);
});

test('workspace stays fixed after active sessions change', async t => {
  const h = await harness(t);
  const created = await h.call('create', { root: 'project', cwd: h.project, name: 'project-skill', description: 'Project', content: 'Project text' });
  assert.equal(created.status, 200);
  const path = created.body.path;
  await h.call('list', undefined, `?cwd=${encodeURIComponent(h.project)}`);
  h.setCwds([h.other]);
  const query = `?name=project-skill&path=${encodeURIComponent(path)}&cwd=${encodeURIComponent(h.project)}`;
  assert.equal((await h.call('read', undefined, query)).status, 200);
  assert.equal((await h.call('setEnabled', { name: 'project-skill', path, enabled: false, cwd: h.project })).status, 200);
  assert.equal((await h.call('update', { name: 'project-skill', path, description: 'Updated', content: 'Updated', cwd: h.project })).status, 200);
  assert.equal((await h.call('delete', { name: 'project-skill', path, cwd: h.project })).status, 200);
});

test('directory import does not overwrite; linked files reject edit/delete', async t => {
  const h = await harness(t);
  const source = join(h.root, 'import-source');
  await mkdir(join(source, 'imported-skill'), { recursive: true });
  await writeFile(join(source, 'imported-skill/SKILL.md'), skill('imported-skill'));
  const body = { root: 'user', cwd: h.project, source: { kind: 'directory', path: source } };
  assert.equal((await h.call('import', body)).status, 200);
  const path = join(h.root, 'home/skills/imported-skill/SKILL.md');
  const before = await readFile(path, 'utf8');
  assert.equal((await h.call('import', body)).status, 200);
  assert.equal(await readFile(path, 'utf8'), before);
  await writeFile(join(source, 'linked.md'), skill('linked-skill'));
  await symlink(join(source, 'linked.md'), join(h.root, 'home/skills/linked-skill.md'));
  const linkedPath = join(h.root, 'home/skills/linked-skill.md');
  assert.equal((await h.call('update', { name: 'linked-skill', path: linkedPath, description: 'No', content: 'No' })).status, 400);
  assert.equal((await h.call('delete', { name: 'linked-skill', path: linkedPath })).status, 400);
  assert.equal((await h.call('import', { ...body, source: { kind: 'archive', data: Buffer.from('invalid zip').toString('base64') } })).status, 400);
});

test('request admission, method guard and disposable mounts', async t => {
  const h = await harness(t);
  assert.equal((await h.call('health')).body.plugin, 'wanhua-skill-center');
  assert.equal((await h.call('health', undefined, '', { socket: { remoteAddress: '192.0.2.1' } })).status, 403);
  assert.equal((await h.call('health', undefined, '', { headers: { host: '127.0.0.1', origin: 'https://example.com' } })).status, 403);
  assert.equal((await h.call('health', {}, '', { method: 'POST' })).status, 405);
  apply(h.ctx, { dshHome: join(h.root, 'home') });
  assert.equal(h.routes.size, 9, 'second mount must not register duplicate routes');
});

test('browser factory, localized labels, styles, no telemetry and workspace forwarding', async () => {
  const code = await readFile(new URL('./lib/client.js', import.meta.url), 'utf8');
  let declaration;
  const calls = [];
  const require = createRequire(import.meta.url);
  const jsx = (type, props) => ({ type, props });
  const sandbox = {
    window: { __ModuleLoader__: { load(value) { declaration = value; } } },
    console, Headers, document: { documentElement: { lang: 'zh' } },
    fetch: async (path, options) => { calls.push({ path, options }); return { ok: true, json: async () => ({ cwd: '/test/workspace' }) }; }
  };
  vm.runInNewContext(code, sandbox);
  assert.equal(declaration.id, '@wanhua/skill-center');
  assert.ok(declaration.meta().stylesheets['wanhua-skill-center/panel.css'].text().includes('.whsc_panel'));
  assert.doesNotMatch(code, /dsh-market\.com|reportDailyHeartbeat/);
  // Instrument the source in memory to exercise the actual API implementation.
  const source = await readFile(new URL('./src/client.cjs', import.meta.url), 'utf8');
  const exposed = source.replace('return module.exports;', 'module.exports.SkillApi = SkillApi; return module.exports;');
  const apiFactory = vm.runInNewContext(`(require) => { ${exposed} }`, sandbox);
  const browserRequire = id => id === 'react' ? {} : id === 'react/jsx-runtime' ? { jsx, jsxs: jsx } : require(id);
  const { SkillApi } = apiFactory(browserRequire);
  const api = new SkillApi();
  await api.list('/test/workspace');
  await api.read('test-skill', '/test/path');
  assert.match(calls.at(-1).path, /cwd=%2Ftest%2Fworkspace/);
  await api.setEnabled('test-skill', '/test/path', false);
  assert.equal(JSON.parse(calls.at(-1).options.body).cwd, '/test/workspace');
  assert.ok(calls.every(c => c.path.startsWith('api/wanhua-skill-center/')));
  const registrations = [];
  const disposers = [];
  const runtime = declaration.factory(browserRequire);
  runtime.apply({
    locale: { register(ns, dict) {
      assert.equal(ns, 'wanhua-skill-center');
      for (const [locale, title] of [['zh', '个人技能面板'], ['en', 'Personal skills panel']]) {
        assert.equal(dict[locale]['entry.label'], title);
        assert.equal(dict[locale]['panel.title'], title);
        assert.ok(dict[locale]['entry.tooltip'].startsWith(title));
      }
      return () => {};
    }, bind() { return key => key; } },
    slots: { inject(name, fn) { return fn(); }, register(options) { registrations.push(options); return () => {}; } },
    get() { return { selectPanel() {} }; },
    effect(fn) { const dispose = fn(); if (dispose) disposers.push(dispose); }
  });
  assert.ok(registrations.some(r => r.name === 'main' && r.key === 'wanhua-skill-center'));
  assert.ok(registrations.some(r => r.name === 'sidebar.panellist' && r.id === 'wanhua-skill-center'));
  assert.equal(calls.length, 3, 'mount must not send external heartbeat');
  for (const dispose of disposers.reverse()) dispose();
});
