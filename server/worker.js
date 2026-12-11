const DB_NAME = 'rapor-pkbm';
const SESSION_MS = 1000 * 60 * 60 * 12;
const MAX_DB_BYTES = 8 * 1024 * 1024;

let schemaReady = null;
async function ensureSchema(db) {
  if (!db) throw new Error('Penyimpanan server belum terhubung.');
  if (!schemaReady) {
    schemaReady = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL DEFAULT '',
          branch TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('pusat','admin','guru')),
          password_hash TEXT NOT NULL,
          salt TEXT NOT NULL,
          active INTEGER NOT NULL DEFAULT 1,
          updated_at INTEGER NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at INTEGER NOT NULL
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS app_data (
          branch TEXT NOT NULL,
          paket TEXT NOT NULL,
          data_json TEXT NOT NULL,
          updated_at INTEGER NOT NULL,
          updated_by INTEGER NOT NULL,
          PRIMARY KEY(branch, paket)
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS activity (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          branch TEXT NOT NULL,
          action TEXT NOT NULL,
          detail TEXT NOT NULL DEFAULT '',
          created_at INTEGER NOT NULL
        )`),
      ]);
      const schemaRow = await db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='users'").first().catch(() => null);
      if (schemaRow && String(schemaRow.sql || '').includes("'grant'")) {
        await db.batch([
          db.prepare(`CREATE TABLE users_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            display_name TEXT NOT NULL DEFAULT '',
            branch TEXT NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('pusat','admin','guru')),
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1,
            updated_at INTEGER NOT NULL
          )`),
          db.prepare(`INSERT OR IGNORE INTO users_new(id,username,display_name,branch,role,password_hash,salt,active,updated_at)
            SELECT id,username,display_name,branch,CASE WHEN role='grant' THEN 'admin' ELSE role END,password_hash,salt,active,updated_at FROM users`),
          db.prepare('DROP TABLE users'),
          db.prepare('ALTER TABLE users_new RENAME TO users'),
        ]);
      }
      await seedUsers(db);
    })();
  }
  return schemaReady;
}

async function sha256(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hashPassword(password, salt) { return sha256(salt + ':' + password); }
async function newSalt() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function tokenHash(token) { return sha256('rapor-session:' + token); }
function randomToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return [...b].map(x => x.toString(16).padStart(2, '0')).join('');
}
function branchLabel(branch) {
  return { pusat: 'Pusat', jakarta: 'Jakarta', tangerang: 'Tangerang', cikarang: 'Cikarang', depok: 'Depok' }[branch] || branch;
}
function publicUser(u) {
  return u ? { id: u.id, username: u.username, displayName: u.display_name, branch: u.branch, branchLabel: branchLabel(u.branch), role: u.role } : null;
}
async function seedUsers(db) {
  // username, nama tampil, cabang, peran, kata sandi lama (untuk migrasi sekali), kata sandi baru
  const seed = [
    ['faisalrnj2026', 'Proktor Pusat', 'pusat', 'pusat', 'Pusat2026!', 'GannosRNJ2026*'],
    ['jakarta', 'Admin Jakarta', 'jakarta', 'admin', 'Jakarta2026!', 'RNJ2026'],
    ['tangerang', 'Admin Tangerang', 'tangerang', 'admin', 'Tangerang2026!', 'RNJtangerang1'],
    ['cikarang', 'Admin Cikarang', 'cikarang', 'admin', 'Cikarang2026!', 'Cikarang2026'],
    ['depok', 'Admin Depok', 'depok', 'admin', 'Depok2026!', 'DepokRaport1'],
  ];
  await db.prepare("UPDATE users SET active=0 WHERE username='pusat'").run().catch(() => {});
  for (const [username, display, branch, role, oldPassword, password] of seed) {
    const existing = await db.prepare('SELECT id,password_hash,salt FROM users WHERE username=?').bind(username).first();
    if (!existing) {
      const salt = await newSalt();
      const hash = await hashPassword(password, salt);
      await db.prepare('INSERT OR IGNORE INTO users(username,display_name,branch,role,password_hash,salt,updated_at) VALUES(?,?,?,?,?,?,?)')
        .bind(username, display, branch, role, hash, salt, Date.now()).run();
    } else if (oldPassword !== password && await hashPassword(oldPassword, existing.salt) === existing.password_hash) {
      // migrasi sekali: akun lama yang masih memakai kata sandi awal diganti ke kata sandi baru
      const salt = await newSalt();
      const hash = await hashPassword(password, salt);
      await db.prepare('UPDATE users SET password_hash=?,salt=?,updated_at=? WHERE id=?')
        .bind(hash, salt, Date.now(), existing.id).run();
    } else if (username === 'depok' && await hashPassword('undefined', existing.salt) === existing.password_hash) {
      // perbaikan sekali: akun depok terlanjur tersimpan dengan kata sandi 'undefined', kembalikan ke kata sandi baru
      const salt = await newSalt();
      const hash = await hashPassword('DepokRaport1', salt);
      await db.prepare('UPDATE users SET password_hash=?,salt=?,updated_at=? WHERE id=?')
        .bind(hash, salt, Date.now(), existing.id).run();
    }
  }
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
}
function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try { return new URL(origin).origin === new URL(request.url).origin; } catch { return false; }
}
function cookieToken(request) {
  const h = request.headers.get('Cookie') || '';
  const m = h.match(/(?:^|;\s*)rapor_session=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}
async function currentUser(request, db) {
  const token = cookieToken(request);
  if (!token) return null;
  const th = await tokenHash(token);
  const row = await db.prepare(`SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND u.active=1`).bind(th, Date.now()).first();
  return row || null;
}
async function logActivity(db, user, action, detail = '') {
  await db.prepare('INSERT INTO activity(user_id,branch,action,detail,created_at) VALUES(?,?,?,?,?)')
    .bind(user.id, user.branch, action, String(detail).slice(0, 500), Date.now()).run();
}
async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_DB_BYTES) throw new Error('Data terlalu besar untuk disinkronkan.');
  return request.json();
}
function isAllowedData(user, branch) {
  return user.role === 'pusat' || user.branch === branch;
}
function paketValid(p) { return ['A', 'B', 'C-IPS', 'C-IPA'].includes(p); }

async function handleApi(request, env, path) {
  const db = env.DB;
  if (!db) return json({ error: 'Penyimpanan server belum terhubung. Deploy ulang setelah D1 dipasang.' }, 503);
  await ensureSchema(db);

  if (request.method === 'POST' && path === '/api/login') {
    if (!sameOrigin(request)) return json({ error: 'Permintaan tidak sah.' }, 403);
    const body = await readJson(request).catch(() => ({}));
    const username = String(body.username || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = await db.prepare('SELECT * FROM users WHERE username=? AND active=1').bind(username).first();
    if (!user || await hashPassword(password, user.salt) !== user.password_hash) return json({ error: 'Nama pengguna atau kata sandi belum sesuai.' }, 401);
    const token = randomToken();
    await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
      .bind(await tokenHash(token), user.id, Date.now() + SESSION_MS).run();
    await logActivity(db, user, 'masuk', branchLabel(user.branch));
    return json({ user: publicUser(user) }, 200, { 'set-cookie': `rapor_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_MS / 1000)}` });
  }

  if (request.method === 'POST' && path === '/api/logout') {
    const token = cookieToken(request);
    if (token) await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await tokenHash(token)).run();
    return json({ ok: true }, 200, { 'set-cookie': 'rapor_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' });
  }

  const user = await currentUser(request, db);
  if (!user) return json({ error: 'Silakan masuk dulu.' }, 401);

  if (request.method === 'GET' && path === '/api/me') return json({ user: publicUser(user) });

  const dataMatch = path.match(/^\/api\/data\/([^/]+)\/([^/]+)$/);
  if (dataMatch) {
    const branch = decodeURIComponent(dataMatch[1]);
    const paket = decodeURIComponent(dataMatch[2]);
    if (!paketValid(paket)) return json({ error: 'Paket tidak dikenali.' }, 400);
    if (!isAllowedData(user, branch)) return json({ error: 'Anda hanya dapat membuka data cabang Anda.' }, 403);
    if (request.method === 'GET') {
      const row = await db.prepare('SELECT data_json,updated_at,updated_by FROM app_data WHERE branch=? AND paket=?').bind(branch, paket).first();
      return json({ branch, paket, data: row ? JSON.parse(row.data_json) : null, updatedAt: row?.updated_at || null, updatedBy: row?.updated_by || null });
    }
    if (request.method === 'PUT') {
      if (!sameOrigin(request)) return json({ error: 'Permintaan tidak sah.' }, 403);
      const body = await readJson(request);
      const data = body && body.data;
      if (!data || !data.school || !Array.isArray(data.students)) return json({ error: 'Data rapor tidak lengkap.' }, 400);
      const text = JSON.stringify(data);
      if (new TextEncoder().encode(text).length > MAX_DB_BYTES) return json({ error: 'Data terlalu besar. Pakai foto yang lebih kecil atau pisahkan per tahun/cabang.' }, 413);
      await db.prepare(`INSERT INTO app_data(branch,paket,data_json,updated_at,updated_by) VALUES(?,?,?,?,?)
        ON CONFLICT(branch,paket) DO UPDATE SET data_json=excluded.data_json,updated_at=excluded.updated_at,updated_by=excluded.updated_by`)
        .bind(branch, paket, text, Date.now(), user.id).run();
      await logActivity(db, user, 'simpan-data', `${branchLabel(branch)} · Paket ${paket} · ${data.students.length} siswa`);
      return json({ ok: true, updatedAt: Date.now() });
    }
  }

  if (request.method === 'GET' && path === '/api/admin/overview') {
    if (user.role !== 'pusat' && user.role !== 'admin') return json({ error: 'Khusus admin.' }, 403);
    const users = await db.prepare('SELECT id,username,display_name,branch,role,active,updated_at FROM users WHERE active=1 ORDER BY branch,role,username').all();
    let rows = users.results || [];
    if (user.role !== 'pusat') rows = rows.filter(u => u.branch === user.branch);
    const data = await db.prepare('SELECT branch,paket,updated_at,updated_by FROM app_data ORDER BY branch,paket').all();
    let dataRows = data.results || [];
    if (user.role !== 'pusat') dataRows = dataRows.filter(d => d.branch === user.branch);
    const acts = await db.prepare('SELECT a.*,u.username,u.display_name FROM activity a JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 80').all();
    let actRows = acts.results || [];
    if (user.role !== 'pusat') actRows = actRows.filter(a => a.branch === user.branch);
    const stats = await db.prepare('SELECT branch,COUNT(*) AS paket,MAX(updated_at) AS updated_at FROM app_data GROUP BY branch').all();
    let statRows = stats.results || [];
    if (user.role !== 'pusat') statRows = statRows.filter(s => s.branch === user.branch);
    return json({ users: rows.map(u => ({ ...u, branchLabel: branchLabel(u.branch) })), data: dataRows.map(d => ({ ...d, branchLabel: branchLabel(d.branch) })), activity: actRows, stats: statRows.map(s => ({ ...s, branchLabel: branchLabel(s.branch) })) });
  }

  if (request.method === 'POST' && path === '/api/admin/reset-password') {
    if (!sameOrigin(request)) return json({ error: 'Permintaan tidak sah.' }, 403);
    const body = await readJson(request).catch(() => ({}));
    const targetId = Number(body.userId);
    const password = String(body.password || '');
    if (!targetId || password.length < 8) return json({ error: 'Kata sandi baru minimal 8 karakter.' }, 400);
    const target = await db.prepare('SELECT * FROM users WHERE id=?').bind(targetId).first();
    if (!target) return json({ error: 'Pengguna tidak ditemukan.' }, 404);
    if (user.role !== 'pusat' && (user.role !== 'admin' || target.branch !== user.branch)) return json({ error: 'Anda tidak berhak mengganti kata sandi ini.' }, 403);
    const salt = await newSalt();
    const hash = await hashPassword(password, salt);
    await db.prepare('UPDATE users SET password_hash=?,salt=?,updated_at=? WHERE id=?')
        .bind(hash, salt, Date.now(), targetId).run();
    await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(targetId).run();
    await logActivity(db, user, 'ganti-sandi', target.username);
    return json({ ok: true });
  }

  if (request.method === 'POST' && path.startsWith('/api/admin/')) {
    if (user.role !== 'pusat') return json({ error: 'Khusus proktor pusat.' }, 403);
    if (!sameOrigin(request)) return json({ error: 'Permintaan tidak sah.' }, 403);
    const body = await readJson(request).catch(() => ({}));
    if (path === '/api/admin/users') {
      const username = String(body.username || '').trim().toLowerCase();
      const branch = String(body.branch || '').trim();
      const role = String(body.role || 'guru');
      const password = String(body.password || '');
            if (!/^[a-z0-9_.-]{3,40}$/.test(username)) return json({ error: 'Nama pengguna belum benar. Pakai huruf kecil, angka, titik, atau garis hubung. Contoh: asri.jakarta' }, 400);
      if (!['jakarta','tangerang','cikarang','depok','pusat'].includes(branch)) return json({ error: 'Pilih cabang dulu.' }, 400);
      if (!['pusat','admin','guru'].includes(role)) return json({ error: 'Pilih peran dulu: guru, admin cabang, atau proktor pusat.' }, 400);
      if (password.length < 8) return json({ error: 'Kata sandi baru hanya ' + password.length + ' karakter. Harus minimal 8 karakter.' }, 400);
      const exists = await db.prepare('SELECT id,active FROM users WHERE username=?').bind(username).first();
      if (exists && exists.active) return json({ error: 'Nama pengguna "' + username + '" sudah dipakai. Pakai nama lain, contoh: ' + username + '.asri' }, 409);
      if (exists) {
        const salt2 = await newSalt(); const hash2 = await hashPassword(password, salt2);
        await db.prepare('UPDATE users SET display_name=?,branch=?,role=?,password_hash=?,salt=?,active=1,updated_at=? WHERE id=?')
          .bind(String(body.displayName || username), branch, role, hash2, salt2, Date.now(), exists.id).run();
        await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(exists.id).run();
        await logActivity(db, user, 'daftar-ulang', username);
        return json({ ok: true, reused: true });
      }
      const salt = await newSalt(); const hash = await hashPassword(password, salt);
      await db.prepare('INSERT INTO users(username,display_name,branch,role,password_hash,salt,updated_at) VALUES(?,?,?,?,?,?,?)').bind(username, String(body.displayName || username), branch, role, hash, salt, Date.now()).run();
      await logActivity(db, user, 'buat-pengguna', username);
      return json({ ok: true });
    }
    if (path === '/api/admin/delete-user') {
      const targetId = Number(body.userId);
      if (!targetId) return json({ error: 'Pilih akun yang mau dihapus dulu.' }, 400);
      const target = await db.prepare('SELECT * FROM users WHERE id=?').bind(targetId).first();
      if (!target) return json({ error: 'Pengguna tidak ditemukan.' }, 404);
      if (target.id === user.id) return json({ error: 'Akun yang sedang Anda pakai untuk masuk tidak dapat dihapus. Masuk dengan akun proktor lain dulu bila perlu.' }, 400);
      if (target.role === 'pusat' && target.active) {
        const others = await db.prepare("SELECT COUNT(*) AS n FROM users WHERE role='pusat' AND active=1 AND id<>?").bind(targetId).first();
        if (!others || !others.n) return json({ error: 'Ini satu-satunya akun proktor yang aktif. Buat akun proktor baru dulu sebelum menghapus ini.' }, 400);
      }
      await db.prepare('UPDATE users SET active=0,updated_at=? WHERE id=?').bind(Date.now(), targetId).run();
      await db.prepare('DELETE FROM sessions WHERE user_id=?').bind(targetId).run();
      await logActivity(db, user, 'hapus-akun', target.username);
      return json({ ok: true, username: target.username });
    }
    if (path === '/api/admin/erase') {
      const branch = String(body.branch || '');
      const paket = String(body.paket || '');
      if (!branch || !paketValid(paket)) return json({ error: 'Pilih cabang dan paket dulu.' }, 400);
      const row = await db.prepare('SELECT data_json FROM app_data WHERE branch=? AND paket=?').bind(branch, paket).first();
      if (!row) return json({ error: 'Tidak ada data di pilihan itu.' }, 404);
      await db.prepare('DELETE FROM app_data WHERE branch=? AND paket=?').bind(branch, paket).run();
      await logActivity(db, user, 'hapus-data-server', `${branchLabel(branch)} · Paket ${paket}`);
      return json({ ok: true });
    }
  }
  return json({ error: 'Alamat API tidak ditemukan.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await handleApi(request, env, url.pathname); }
      catch (e) { return json({ error: e.message || 'Terjadi kesalahan di server.' }, 500); }
    }
    if (url.pathname === '/rapor.html' || url.pathname === '/rapor') {
      const calon = ['/rapor', '/rapor.html'];
      let assetRes = null;
      for (const c of calon) {
        try {
          const rR = await env.ASSETS.fetch(new Request(new URL(c, request.url).toString(), { method: 'GET', redirect: 'manual' }));
          if (rR.ok) { assetRes = rR; break; }
          if ((rR.status === 307 || rR.status === 308) && rR.headers.get('location')) {
            const loc2 = rR.headers.get('location');
            const rR2 = await env.ASSETS.fetch(new Request(new URL(loc2, request.url).toString(), { method: 'GET', redirect: 'manual' }));
            if (rR2.ok) { assetRes = rR2; break; }
          }
        } catch (e) {}
      }
      if (!assetRes) return new Response('Halaman rapor tidak ditemukan di server.', { status: 404 });
      if (assetRes.ok) {
        let html = await assetRes.text();
        if (!html.includes('rapor-patch-v5tail.js')) {
          if (html.includes('rapor-patch.js')) {
            html = html.replace(/<script src="rapor-patch\.js\?v=[^"]*"><\/script>/, m => m + '\n<script src="rapor-patch-v5tail.js?v=5"><\/script>');
          } else {
            html = html.replace(/<script src="app\.js\?v=[^"]*"><\/script>/, m => m + '\n<script src="rapor-patch.js?v=4"><\/script>\n<script src="rapor-patch-v5tail.js?v=5"><\/script>');
          }
        }
        if (!html.includes('rapor-patch-v6tail.js')) {
          if (html.includes('rapor-patch-v5tail.js')) {
            html = html.replace(/<script src="rapor-patch-v5tail\.js\?v=[^"]*"><\/script>/, m => m + '\n<script src="rapor-patch-v6tail.js?v=6"><\/script>');
          }
        }
        if (!html.includes('rapor-patch-v7tail.js')) {
          if (html.includes('rapor-patch-v6tail.js')) {
            html = html.replace(/<script src="rapor-patch-v6tail\.js\?v=[^"]*"><\/script>/, m => m + '\n<script src="rapor-patch-v7tail.js?v=7"><\/script>');
          }
        }
        if (!html.includes('rapor-patch-v8tail.js')) {
          if (html.includes('rapor-patch-v7tail.js')) {
            html = html.replace(/<script src="rapor-patch-v7tail\.js\?v=[^"]*"><\/script>/, m => m + '\n<script src="rapor-patch-v8tail.js?v=8"><\/script>');
          }
        }
        if (!html.includes('rapor-patch-v9tail.js')) {
          if (html.includes('rapor-patch-v8tail.js')) {
            html = html.replace(/<script src="rapor-patch-v8tail\.js\?v=[^"]*"><\/script>/, m => m + '\n<script src="rapor-patch-v9tail.js?v=9"><\/script>');
          }
        }
        const hdrs2 = new Headers(assetRes.headers);
        hdrs2.set('cache-control', 'no-store');
        return new Response(html, { status: 200, headers: hdrs2 });
      }
      return new Response(assetRes.body, { status: assetRes.status, headers: assetRes.headers });
    }
    if (url.pathname === '/proktor' || url.pathname === '/admin') {
      const proktorUrl = new URL('/proktor.html', request.url);
      const assetRes = await env.ASSETS.fetch(new Request(proktorUrl.toString(), { method: request.method, headers: request.headers }));
      return new Response(assetRes.body, { status: assetRes.status, headers: assetRes.headers });
    }
    return env.ASSETS.fetch(request);
  },
};
