// Malazarte — service worker mínimo: permite instalar o app e mostra um aviso quando estiver sem internet.
// Não guarda cópia das páginas, então nunca mostra versão antiga do app.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Malazarte</title>' +
    '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0D0D0D;color:#eee;font-family:system-ui;text-align:center;padding:24px">' +
    '<div><img src="/logo.png" width="96" style="border-radius:50%" onerror="this.remove()"><h2 style="color:#E6C35C">Sem internet</h2>' +
    '<p style="color:#aaa">Confira o Wi-Fi ou os dados móveis e tente de novo.</p>' +
    '<button onclick="location.reload()" style="margin-top:12px;padding:12px 22px;border:0;border-radius:12px;background:#D4AF37;font-weight:700">Tentar de novo</button></div></body>',
    { headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )))
})
