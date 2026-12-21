// Tira screenshot das telas da pré-visualização em 1920×1080 e monta lado a lado com a referência.
// Uso: node scripts/compara-telas.cjs 01 02 ...   (precisa de `npm run preview:telas` rodando)
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

const NOMES = {
  '01': '01-repouso', '02': '02-barra-topo', '03': '03-roda-de-abas', '04': '04-ctrl-tab', '05': '05-nova-aba',
  '06': '06-configuracoes', '07': '07-barra-endereco', '08': '08-historico', '09': '09-downloads', '10': '10-aba-anonima'
}
const saida = process.env.SAIDA || path.resolve('design/comparacao')
const raiz = path.resolve('.')

;(async () => {
  fs.mkdirSync(saida, { recursive: true })
  const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined })
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })
  const telas = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(NOMES)
  for (const t of telas) {
    await page.goto(`http://localhost:5199/preview/?limpo#${t}`)
    await page.waitForTimeout(Number(process.env.ESPERA || 1500))
    const shot = path.join(saida, `tela-${t}.png`)
    await page.screenshot({ path: shot })
    const ref = path.join(raiz, 'design', `${NOMES[t]}.png`)
    const lado = path.join(saida, `lado-a-lado-${t}.jpg`)
    // referência (esquerda) redimensionada para 1920×1080 | tela em código (direita)
    execFileSync('python3', ['-c', `
from PIL import Image, ImageDraw
a=Image.open(${JSON.stringify(ref)}).convert('RGB').resize((1920,1080))
b=Image.open(${JSON.stringify(shot)}).convert('RGB')
s=Image.new('RGB',(3860,1140),(20,20,20))
s.paste(a,(0,60)); s.paste(b,(1940,60))
d=ImageDraw.Draw(s)
d.text((20,15),'Referência: design/${NOMES[t]}.png',fill=(255,255,255))
d.text((1960,15),'Código: /preview#${t} (1920x1080)',fill=(255,255,255))
s.save(${JSON.stringify(lado)}, quality=82)
`])
    console.log(lado)
  }
  await browser.close()
})()
