// web/ -> www/ (phone app: SQLite) and web/ + pwa/ -> dist-pwa/ (home-screen version for iPhone). No server in either.
import { build } from 'esbuild'; import fs from 'node:fs'; import { createHash } from 'node:crypto'
const out = (dir, fill) => {
  fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync('web', dir, { recursive: true })
  let h = fs.readFileSync('web/index.html', 'utf8')
  for (const m of ['<!--NATIVE-->', '<!--PWA-->']) { if (h.split(m).length !== 2) throw Error('missing ' + m); h = h.replace(m, () => fill[m] || '') }
  if (!h.includes("connect-src 'self' data: blob:;")) throw Error('the page must not be allowed to reach other sites')
  fs.writeFileSync(dir + '/index.html', h); return h
}
if (process.argv[2] !== 'pwa') {
  out('www', { '<!--NATIVE-->': '<script src="native.js"></script>' })
  await build({ entryPoints: ['src/native.js'], bundle: true, minify: true, target: 'es2020', format: 'iife', outfile: 'www/native.js' })
} else {
  const h = out('dist-pwa', { '<!--PWA-->': '<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Fast Hand"><meta name="apple-mobile-web-app-status-bar-style" content="black"><meta name="robots" content="noindex">' })
  fs.cpSync('pwa', 'dist-pwa', { recursive: true })
  const files = ['./', ...fs.readdirSync('pwa'), ...fs.readdirSync('web/assets').map(f => 'assets/' + f)]
  const v = createHash('sha256').update(h); for (const f of files.slice(1)) v.update(fs.readFileSync('dist-pwa/' + f))
  fs.writeFileSync('dist-pwa/sw.js', `const C='fh-${v.digest('hex').slice(0, 10)}',L=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(L.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('fh-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
`)
}
