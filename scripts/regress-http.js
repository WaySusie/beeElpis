const http = require('http');
const path = require('path');
const { createRequire } = require('module');

const requireFromFramework = createRequire(
  path.join(__dirname, '..', 'package.json'),
);
const md5 = requireFromFramework('md5');
const { serverStart } = requireFromFramework('.');

const SIGN_KEY = 'klx05hb3n1c9ujp8uhxbs2ikkiowp212';

function signHeaders() {
  const st = Date.now();
  return { s_t: String(st), s_sign: md5(`${SIGN_KEY}_${st}`) };
}

function request(method, urlPath, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: '127.0.0.1',
      port: 8080,
      path: urlPath,
      method,
      headers: { ...headers },
    };
    const req = http.request(opts, res => {
      let data = '';
      res.on('data', c => (data += c));
      res.on('end', () =>
        resolve({ status: res.statusCode, headers: res.headers, body: data }),
      );
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

const results = [];

async function check(name, fn) {
  try {
    const ok = await fn();
    results.push({ name, ok: !!ok, detail: ok === true ? '' : String(ok) });
  } catch (e) {
    results.push({ name, ok: false, detail: e.message });
  }
}

async function main() {
  process.chdir(path.resolve(__dirname, '..', '..', 'beeElpis-demo'));
  const app = await serverStart({
    name: 'beeElpis',
    homePage: '/view/project-list',
  });
  await new Promise(r => setTimeout(r, 800));

  await check('GET /api/project/list 无签名 → 445', async () => {
    const r = await request('GET', '/api/project/list');
    const j = JSON.parse(r.body);
    return r.status === 200 && j.code === 445;
  });

  await check('GET /api/project/list 全量 6 条', async () => {
    const r = await request('GET', '/api/project/list', { headers: signHeaders() });
    const j = JSON.parse(r.body);
    return j.success && j.data.length === 6;
  });

  await check('GET /api/project 缺 proj_key → 442', async () => {
    const r = await request('GET', '/api/project', { headers: signHeaders() });
    const j = JSON.parse(r.body);
    return j.code === 442;
  });

  await check('GET /api/project?proj_key=jd', async () => {
    const r = await request('GET', '/api/project?proj_key=jd', {
      headers: signHeaders(),
    });
    const j = JSON.parse(r.body);
    return j.success && j.data?.key === 'jd' && j.data?.menu;
  });

  await check('GET /api/project/model_list', async () => {
    const r = await request('GET', '/api/project/model_list', {
      headers: signHeaders(),
    });
    const j = JSON.parse(r.body);
    return j.success && j.data.length === 3;
  });

  await check('GET /api/demo/health + 签名', async () => {
    const r = await request('GET', '/api/demo/health', { headers: signHeaders() });
    const j = JSON.parse(r.body);
    return r.status === 200 && j.status === 'ok';
  });

  await check('POST /api/auth/login 错密码', async () => {
    const r = await request('POST', '/api/auth/login', {
      headers: { ...signHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'wrong' }),
    });
    const j = JSON.parse(r.body);
    return !j.success && j.code === 50000 && j.message === '账号或密码错误';
  });

  await check('GET /static/logo.jpg', async () => {
    const r = await request('GET', '/static/logo.jpg');
    return r.status === 200;
  });

  await check('GET /view/project-list', async () => {
    const r = await request('GET', '/view/project-list?proj_key=jd');
    return r.status === 200 && r.body.includes('id="root"');
  });

  await check('GET /view/dashboard/schema 深路径', async () => {
    const r = await request('GET', '/view/dashboard/schema?proj_key=jd');
    return r.status === 200 && r.body.includes('id="root"');
  });

  await check('GET /unknown → 302 homePage', async () => {
    const r = await request('GET', '/unknown-path-xyz');
    return r.status === 302 && String(r.headers.location || '').includes('project-list');
  });

  for (const row of results) {
    console.log(
      `${row.ok ? 'PASS' : 'FAIL'} | ${row.name}${row.detail ? ` | ${row.detail}` : ''}`,
    );
  }
  const failed = results.filter(r => !r.ok).length;
  await app.close();
  process.exit(failed ? 1 : 0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});