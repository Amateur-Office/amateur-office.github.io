// Serves two things: the small page when there is no internet, and the program
// files that page.js unpacked on this device after checking them.
'use strict';
const OWN = ["writer","pdf","present","sheet"]; // Written by build-office-page.mjs: the programs with a page of their own.
const SHELL = 'office-shell-2', ROOT = new URL('./', self.location.href);
const FILES = ['./', 'index.html', 'page.css', 'page.js', 'program.js', 'config.js', 'icon.png', ...OWN.flatMap(id => [id + '/', id + '/icon.png'])];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('office-shell-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (!u.href.startsWith(ROOT.href)) return;
  const rel = u.pathname.slice(ROOT.pathname.length), key = u.origin + u.pathname;
  if (rel.startsWith('app/')) {
    // Never from the network: only what was checked and unpacked here.
    e.respondWith(caches.match(key, { cacheName: 'office-app-' + rel.split('/')[1] }).then(r => r || new Response('Not on this device.', { status: 404, headers: { 'content-type': 'text/plain' } })));
    return;
  }
  if (OWN.includes(rel)) return e.respondWith(Response.redirect(ROOT.href + rel + '/'));
  if (e.request.method !== 'GET' || !FILES.includes(rel || './')) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(SHELL).then(c => c.put(key, copy))); }
    return r;
  }).catch(() => caches.match(key).then(r => r || Response.error())));
});
