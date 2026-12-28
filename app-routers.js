// TelegramYengil: API kalitlari va APK yangilanishi
const fs = require('fs'), path = require('path');
const { pipeline } = require('stream/promises');

module.exports = async function appRoutes(req, res, DIR, same) {
  const url = new URL(req.url, 'http://x');
  if (!url.pathname.startsWith('/app/')) return false;
  const APK = path.join(DIR, 'app.apk'), META = path.join(DIR, 'version.json');
  const send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); return true; };
  let meta = { code: 0 };
  try { meta = JSON.parse(fs.readFileSync(META)); } catch {}
  if (url.pathname === '/app/config') return send(200, { apiId: Number(process.env.API_ID), apiHash: process.env.API_HASH });
  if (url.pathname === '/app/version') return send(200, meta);
  if (url.pathname === '/app/apk' && meta.code) {
    res.writeHead(200, { 'content-type': 'application/vnd.android.package-archive', 'content-length': meta.size });
    await pipeline(fs.createReadStream(APK), res);
    return true;
  }
  if (url.pathname === '/app/upload' && req.method === 'PUT') {
    if (!same(req.headers.authorization || '', 'Bearer ' + encodeURIComponent(process.env.APP_PASSWORD)))
      return send(401, { error: "Parol noto'g'ri" });
    const code = Number(url.searchParams.get('code'));
    if (!Number.isInteger(code) || code <= meta.code) return send(400, { error: 'Versiya kodi ' + meta.code + ' dan katta bo\'lsin' });
    await pipeline(req, fs.createWriteStream(APK + '.tmp'));
    fs.renameSync(APK + '.tmp', APK);
    meta = { code, size: fs.statSync(APK).size };
    fs.writeFileSync(META, JSON.stringify(meta));
    return send(200, meta);
  }
  return send(404, { error: 'Topilmadi' });
};
