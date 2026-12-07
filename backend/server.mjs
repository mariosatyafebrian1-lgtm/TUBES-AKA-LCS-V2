import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const dataDir = path.join(root, 'facebook');
const frontendDist = path.join(root, 'frontend', 'dist');
const exePath = path.join(here, 'bin', process.platform === 'win32' ? 'circles_api.exe' : 'circles_api');
const port = Number(process.env.API_PORT || 8787);

function compileAdapter() {
  mkdirSync(path.dirname(exePath), { recursive: true });
  const compiler = process.env.CXX || 'g++';
  const result = spawnSync(compiler, [
    '-std=c++11', '-O2', '-Wall', '-Wextra',
    path.join(here, 'src', 'circles_api.cpp'),
    path.join(root, 'src', 'lcs.cpp'),
    '-o', exePath,
  ], { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 120000 });
  if (result.error || result.status !== 0) {
    const details = result.error?.message || result.stderr || 'Compiler mengembalikan status gagal.';
    throw new Error(`Gagal mengompilasi adapter C++:\n${details}`);
  }
  if (result.stderr.trim()) process.stderr.write(`${result.stderr.trim()}\n`);
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function runAdapter(args, timeout = 30000) {
  const result = spawnSync(exePath, args, {
    cwd: root,
    encoding: 'utf8',
    windowsHide: true,
    timeout,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw new Error(result.error.message);
  if (!result.stdout?.trim()) {
    throw new Error(result.stderr?.trim() || `Adapter berhenti dengan status ${result.status}.`);
  }
  let data;
  try {
    data = JSON.parse(result.stdout);
  } catch {
    throw new Error(`Respons adapter C++ tidak valid: ${result.stdout.slice(0, 300)}`);
  }
  return { data, exitCode: result.status };
}

function availableDatasets() {
  if (!existsSync(dataDir)) return [];
  return readdirSync(dataDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /^\d+\.circles$/.test(entry.name))
    .map((entry) => ({ id: entry.name.slice(0, -8), filename: entry.name }))
    .sort((a, b) => Number(a.id) - Number(b.id));
}

function datasetPath(egoId) {
  if (!/^\d+$/.test(egoId)) return null;
  const candidate = path.join(dataDir, `${egoId}.circles`);
  return existsSync(candidate) && statSync(candidate).isFile() ? candidate : null;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Ukuran request terlalu besar.'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(new Error('Body harus berupa JSON yang valid.')); }
    });
    req.on('error', reject);
  });
}

function serveFrontend(req, res, pathname) {
  const candidate = pathname === '/' ? path.join(frontendDist, 'index.html') : path.resolve(frontendDist, `.${pathname}`);
  if (!candidate.startsWith(frontendDist) || !existsSync(frontendDist)) {
    json(res, 404, { success: false, error: 'Frontend belum dibuild. Jalankan npm run build.' });
    return;
  }
  let target = existsSync(candidate) && statSync(candidate).isFile() ? candidate : path.join(frontendDist, 'index.html');
  const ext = path.extname(target).toLowerCase();
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
  res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
  res.end(readFileSync(target));
}

async function handle(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);
  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      json(res, 200, { success: true, service: 'circle-similarity-api', core: 'C++', datasetCount: availableDatasets().length });
      return;
    }
    if (req.method === 'GET' && pathname === '/api/datasets') {
      const datasets = availableDatasets();
      json(res, 200, { success: true, count: datasets.length, datasets });
      return;
    }
    const accountsMatch = pathname.match(/^\/api\/datasets\/(\d+)\/accounts$/);
    if (req.method === 'GET' && accountsMatch) {
      const file = datasetPath(accountsMatch[1]);
      if (!file) return json(res, 404, { success: false, error: `Ego network ${accountsMatch[1]} tidak tersedia sebagai file .circles.` });
      const { data } = runAdapter(['accounts', file]);
      return json(res, data.success ? 200 : 500, data);
    }
    if (req.method === 'POST' && pathname === '/api/analyze') {
      const body = await readBody(req);
      const egoId = String(body.egoId ?? '');
      const file = datasetPath(egoId);
      if (!file) return json(res, 400, { success: false, error: 'Ego network tidak ditemukan dalam dataset .circles.' });
      const accountA = Number(body.accountA);
      const accountB = Number(body.accountB);
      const inputSize = Number(body.inputSize);
      const threshold = Number(body.threshold);
      const algorithm = body.algorithm;
      if (!Number.isInteger(accountA) || accountA < 0 || !Number.isInteger(accountB) || accountB < 0) {
        return json(res, 400, { success: false, error: 'ID akun harus berupa bilangan bulat yang valid.' });
      }
      if (!Number.isInteger(inputSize) || inputSize < 1 || inputSize > 1000) {
        return json(res, 400, { success: false, error: 'Ukuran input harus berada pada rentang 1 sampai 1.000.' });
      }
      if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
        return json(res, 400, { success: false, error: 'Ambang Dice harus berada pada rentang 0 sampai 100%.' });
      }
      if (!['iterative', 'recursive'].includes(algorithm)) {
        return json(res, 400, { success: false, error: 'Pilih algoritma LCS yang tersedia.' });
      }
      const { data, exitCode } = runAdapter(['analyze', file, String(accountA), String(accountB), algorithm, String(inputSize), String(threshold)]);
      if (!data.success) return json(res, 422, data);
      if (exitCode !== 0 && data.status !== 'failed') return json(res, 500, { success: false, error: 'Perhitungan C++ gagal dijalankan.' });
      return json(res, data.status === 'failed' ? 500 : 200, data);
    }
    if (req.method === 'POST' && pathname === '/api/benchmark') {
      const body = await readBody(req);
      const sizes = body.sizes;
      const recursiveLimit = Number(body.recursiveLimit ?? 26);
      if (!Array.isArray(sizes) || sizes.length < 1 || sizes.length > 20 ||
          sizes.some((n) => !Number.isInteger(n) || n < 1 || n > 1000)) {
        return json(res, 400, { success: false, error: 'Masukkan 1 sampai 20 ukuran benchmark dengan rentang 1–1.000.' });
      }
      if (!Number.isInteger(recursiveLimit) || recursiveLimit < 0 || recursiveLimit > 26) {
        return json(res, 400, { success: false, error: 'Batas elemen rekursif harus berada pada rentang 0 sampai 26.' });
      }
      const { data } = runAdapter(['benchmark', sizes.join(','), String(recursiveLimit)], 60000);
      return json(res, data.success ? 200 : 500, data);
    }
    if (pathname.startsWith('/api/')) return json(res, 404, { success: false, error: 'Endpoint API tidak ditemukan.' });
    serveFrontend(req, res, pathname);
  } catch (error) {
    const status = error.message === 'Body harus berupa JSON yang valid.' ? 400 : 500;
    json(res, status, { success: false, error: error.message || 'Terjadi kesalahan pada server.' });
  }
}

try {
  compileAdapter();
  createServer(handle).listen(port, '127.0.0.1', () => {
    console.log(`Circle Similarity API aktif di http://127.0.0.1:${port}`);
    console.log(`${availableDatasets().length} file .circles ditemukan di ${dataDir}`);
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
