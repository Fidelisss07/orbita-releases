// Memória real (PSS, que divide a memória compartilhada entre os processos) de uma árvore de processos no Linux.
const fs = require('node:fs')

function children(pid) {
  const out = []
  for (const d of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(d)) continue
    try {
      const stat = fs.readFileSync(`/proc/${d}/stat`, 'utf8')
      const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1])
      if (ppid === pid) out.push(Number(d))
    } catch { /* processo já terminou */ }
  }
  return out
}
function tree(pid) {
  const all = [pid]
  for (let i = 0; i < all.length; i++) all.push(...children(all[i]))
  return all
}
function pssMB(pid) {
  let kb = 0
  for (const p of tree(pid)) {
    try {
      const m = /Pss:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/smaps_rollup`, 'utf8'))
      if (m) kb += Number(m[1])
    } catch { /* processo já terminou */ }
  }
  return Math.round(kb / 1024)
}
/** Tempo de CPU (s) da árvore, para medir uso médio num intervalo. */
function cpuSeconds(pid) {
  let ticks = 0
  for (const p of tree(pid)) {
    try {
      const st = fs.readFileSync(`/proc/${p}/stat`, 'utf8')
      const f = st.slice(st.lastIndexOf(')') + 2).split(' ')
      ticks += Number(f[11]) + Number(f[12])
    } catch { /* processo já terminou */ }
  }
  return ticks / 100
}
async function cpuPercent(pid, ms) {
  const a = cpuSeconds(pid)
  await new Promise((r) => setTimeout(r, ms))
  return Math.round(((cpuSeconds(pid) - a) / (ms / 1000)) * 1000) / 10
}
module.exports = { tree, pssMB, cpuPercent }
