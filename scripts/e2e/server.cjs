// Servidor HTTP local com páginas de teste.
const http = require('node:http')

const pages = {
  '/': (n) => `<!doctype html><title>Teste ${n}</title><body style="background:#123;color:#fff;font:40px sans-serif"><h1>Página de teste ${n}</h1><input id="campo"><a id="blank" href="/alvo" target="_blank">abrir em nova aba</a></body>`,
  // página escura parecida com um blog, para as capturas de design
  '/site': (n, q) => `<!doctype html><title>${(q && q.get('t')) || 'Orbita Tech'}</title><body style="margin:0;background:#050b14;color:#e8f2ff;font:18px system-ui">
    <header style="display:flex;gap:40px;padding:34px 60px;align-items:center"><b style="font-size:24px">${(q && q.get('t')) || 'Orbita Tech'}</b><span>Início</span><span>Artigos</span><span>Tutoriais</span><span>Sobre</span></header>
    <section style="margin:0 50px;height:380px;border-radius:16px;background:radial-gradient(600px 300px at 75% 60%,#0aa6c8,transparent 60%),#0b1622;padding:60px">
    <h1 style="font-size:64px;margin:0 0 20px">O futuro da<br>web, agora.</h1><p style="color:#a9b6c6">Novas tecnologias e um navegador diferente.</p></section>
    <div style="display:flex;gap:20px;margin:30px 50px">${[1, 2, 3].map(() => '<div style="flex:1;height:200px;border-radius:14px;background:#0b1622"></div>').join('')}</div></body>`,
  '/alvo': () => '<!doctype html><title>Alvo</title><h1>alvo</h1>',
  '/login': () => `<!doctype html><title>Site com login</title><body><button id="b" onclick="window.open('/oauth','login','width=480,height=600')">Entrar</button><div id="r"></div>
  <script>window.addEventListener('message', (e) => { document.getElementById('r').textContent = 'logado:' + e.data; document.title = 'logado:' + e.data })</script></body>`,
  '/cam': () => `<!doctype html><title>Camera</title><body><div id="r">esperando</div><script>
    navigator.mediaDevices.getUserMedia({ video: true }).then(() => { document.title = 'cam:permitida' }).catch((e) => { document.title = 'cam:' + e.name })</script></body>`,
  '/popup-auto': () => `<!doctype html><title>Popup sozinho</title><script>setTimeout(() => window.open('/alvo', '_blank'), 2500)</script>`,
  '/download': () => '<!doctype html><title>Baixar</title><a id="d" href="/file.bin">baixar</a>',
  '/ads': () => `<!doctype html><title>Site com anúncios</title><body style="background:#123;color:#fff">
    <h1>Notícia</h1><div class="banner-anuncio" style="height:90px;background:#f0f">ANÚNCIO</div>
    <img src="/rastreador.gif?x=1"><script src="/anuncio.js"></script></body>`,
  '/autoplay': () => `<!doctype html><title>autoplay:esperando</title><body><script>
      const n = 8000, b = new ArrayBuffer(44 + n * 2), v = new DataView(b)
      const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)))
      w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true)
      v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
      w(36, 'data'); v.setUint32(40, n * 2, true)
      for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / 3) * 8000, true)
      const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })))
      a.play().then(() => { document.title = 'autoplay:tocou' }, (e) => { document.title = 'autoplay:' + e.name })
    </script></body>`,
  '/video': () => `<!doctype html><title>Vídeo</title><body style="background:#000"><canvas id="c" width="320" height="180" style="display:none"></canvas>
    <video id="v" width="640" height="360" muted autoplay></video><script>
    const c = document.getElementById('c'), g = c.getContext('2d'); let f = 0
    setInterval(() => { g.fillStyle = 'hsl(' + (f++ * 3 % 360) + ',80%,50%)'; g.fillRect(0, 0, 320, 180); g.fillStyle = '#fff'; g.font = '40px sans-serif'; g.fillText('Orbita ' + f, 40, 100) }, 40)
    const v = document.getElementById('v'); v.srcObject = c.captureStream(25); v.play()</script></body>`,
  '/busy': () => `<!doctype html><title>Ocupada</title><body><script>
    window.count = 0; setInterval(() => { const end = performance.now() + 18; while (performance.now() < end) {} window.count++ }, 20)</script></body>`,
  '/oauth': () => `<!doctype html><title>Provedor</title><body>provedor<script>setTimeout(() => { window.opener.postMessage('token123', '*'); window.close() }, 300)</script></body>`
}

/** PDF mínimo válido com uma linha de texto. */
function makePdf(text) {
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    null,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ]
  const stream = `BT /F1 28 Tf 60 760 Td (${text}) Tj ET`
  objs[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  let out = '%PDF-1.4\n'
  const offsets = []
  objs.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

function start(port = 0) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x')
      if (u.pathname === '/file.bin') {
        const body = Buffer.alloc(256 * 1024, 7)
        res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment; filename="relatorio-orbita.bin"', 'content-length': body.length })
        return res.end(body)
      }
      if (u.pathname === '/lento.zip') {
        // download lento (~2 min) para ver a tela de downloads com algo em andamento
        const total = 64 * 1024 * 1024
        res.writeHead(200, { 'content-type': 'application/zip', 'content-disposition': 'attachment; filename="projeto-orbita.zip"', 'content-length': total })
        let sent = 0
        const t = setInterval(() => {
          const n = Math.min(512 * 1024, total - sent)
          sent += n
          if (!res.write(Buffer.alloc(n, 1)) && sent >= total) clearInterval(t)
          if (sent >= total) { clearInterval(t); res.end() }
        }, 1000)
        res.on('close', () => clearInterval(t))
        return
      }
      if (u.pathname === '/anuncio.js') {
        res.writeHead(200, { 'content-type': 'text/javascript' })
        return res.end('window.adLoaded = true')
      }
      if (u.pathname === '/rastreador.gif') {
        res.writeHead(200, { 'content-type': 'image/gif' })
        return res.end(Buffer.from('R0lGODlhAQABAAAAACw=', 'base64'))
      }
      if (u.pathname === '/doc.pdf') {
        res.writeHead(200, { 'content-type': 'application/pdf' })
        return res.end(makePdf('Documento de teste do Orbita'))
      }
      if (u.pathname === '/cookie') {
        res.writeHead(200, { 'content-type': 'text/html', 'set-cookie': `marca=${u.searchParams.get('v') || '1'}; Path=/; Max-Age=86400` })
        return res.end('<!doctype html><title>Cookie</title>cookie definido')
      }
      const fn = pages[u.pathname]
      if (!fn) {
        res.writeHead(404)
        return res.end('nao')
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      res.end(fn(u.searchParams.get('n') || '', u.searchParams))
    })
    srv.listen(port, '127.0.0.1', () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}` }))
  })
}

module.exports = { start }
