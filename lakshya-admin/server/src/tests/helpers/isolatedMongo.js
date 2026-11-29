const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const net = require('net');
const mongoose = require('mongoose');

const DEFAULT_MONGOD = process.env.TEST_MONGOD_PATH || 'C:\\Program Files\\MongoDB\\Server\\9.0\\bin\\mongod.exe';
const activeIsolatedTargets = new Map();

function isTrustedIsolatedConnection(conn) {
  if (!conn || conn.readyState !== 1 || !conn.name) return false;
  const entry = activeIsolatedTargets.get(conn.name);
  if (!entry) return false;
  return Number(conn.port) === Number(entry.port);
}

function findFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function waitForPort(port, host = '127.0.0.1', timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const sock = net.createConnection({ port, host });
      sock.once('connect', () => {
        sock.destroy();
        resolve();
      });
      sock.once('error', () => {
        sock.destroy();
        if (Date.now() - start > timeoutMs) {
          reject(new Error(`Timed out waiting for isolated mongod on ${host}:${port}`));
        } else {
          setTimeout(attempt, 150);
        }
      });
    };
    attempt();
  });
}

function assertSafeTestUri(uri) {
  if (!uri || (!uri.startsWith('mongodb://127.0.0.1:') && !uri.startsWith('mongodb://localhost:'))) {
    throw new Error(`Unsafe test MongoDB URI rejected: ${uri}`);
  }
}

async function startIsolatedMongo() {
  if (!fs.existsSync(DEFAULT_MONGOD)) {
    throw new Error(`mongod binary not found at ${DEFAULT_MONGOD}`);
  }
  const port = await findFreePort();
  const dbPath = fs.mkdtempSync(path.join(os.tmpdir(), 'lakshya-admin-test-mongo-'));
  const dbName = `lakshya_admin_test_${crypto.randomBytes(4).toString('hex')}`;
  const uri = `mongodb://127.0.0.1:${port}/${dbName}`;
  assertSafeTestUri(uri);

  const proc = spawn(DEFAULT_MONGOD, ['--port', String(port), '--dbpath', dbPath, '--bind_ip', '127.0.0.1'], {
    stdio: 'ignore',
    windowsHide: true,
  });

  await waitForPort(port);
  await mongoose.connect(uri);
  activeIsolatedTargets.set(dbName, { port, uri, pid: proc.pid });

  return {
    uri,
    dbName,
    port,
    async stop() {
      activeIsolatedTargets.delete(dbName);
      try {
        if (mongoose.connection.readyState !== 0) {
          await mongoose.connection.dropDatabase().catch(() => {});
          await mongoose.disconnect();
        }
      } finally {
        proc.kill('SIGTERM');
        await new Promise((r) => setTimeout(r, 800));
        try {
          fs.rmSync(dbPath, { recursive: true, force: true });
        } catch {
          // Windows file lock may linger briefly after mongod exit
        }
      }
    },
  };
}

module.exports = { startIsolatedMongo, assertSafeTestUri, isTrustedIsolatedConnection };

