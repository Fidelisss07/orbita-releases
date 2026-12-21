import { app } from 'electron'
import type { MetricsRecord, MetricsSnapshot } from '../shared/types'
import type { Browser } from './browser'
import type { RestMode } from './rest/RestMode'

const KEY = 'metrics:records'

/** Medição de RAM e CPU de todos os processos do navegador (process.getAppMetrics). */
export class Metrics {
  constructor(
    private browser: Browser,
    private rest: RestMode
  ) {}

  snapshot(): MetricsSnapshot {
    const labels = new Map<number, string[]>()
    for (const t of this.browser.tabs.tabs) {
      try {
        const pid = t.wc?.getOSProcessId()
        if (pid) labels.set(pid, [...(labels.get(pid) ?? []), t.title || t.url])
      } catch {
        /* aba sem processo */
      }
    }
    const overlayPid = this.browser.overlay.pid()
    for (const [pid, name] of this.browser.panels.pids()) labels.set(pid, [...(labels.get(pid) ?? []), name])
    const processes = app.getAppMetrics().map((m) => ({
      pid: m.pid,
      type: m.type,
      memMB: Math.round((m.memory.workingSetSize / 1024) * 10) / 10,
      cpu: Math.round(m.cpu.percentCPUUsage * 10) / 10,
      label:
        m.type === 'Browser'
          ? 'Processo principal'
          : m.type === 'GPU'
            ? 'Placa de vídeo'
            : m.pid === overlayPid
              ? 'Interface (barra, dock, seletor)'
              : (labels.get(m.pid)?.join(', ') ?? m.name ?? m.serviceName ?? m.type)
    }))
    processes.sort((a, b) => b.memMB - a.memMB)
    const tabs = { live: 0, frozen: 0, discarded: 0 }
    for (const t of this.browser.tabs.tabs) tabs[t.life]++
    return {
      at: Date.now(),
      totalMemMB: Math.round(processes.reduce((s, p) => s + p.memMB, 0)),
      totalCpu: Math.round(processes.reduce((s, p) => s + p.cpu, 0) * 10) / 10,
      processes,
      tabs,
      windowHidden: this.rest.isAway(),
      restEnabled: this.browser.settings.get().rest.enabled,
      blockedToday: this.browser.stats.blockedToday(),
      electron: process.versions.electron,
      chrome: process.versions.chrome
    }
  }

  history(): MetricsRecord[] {
    return this.browser.db.get<MetricsRecord[]>(KEY) ?? []
  }

  save(label: string): MetricsRecord[] {
    const s = this.snapshot()
    const rec: MetricsRecord = {
      at: s.at,
      label: label.trim() || 'Medição',
      totalMemMB: s.totalMemMB,
      totalCpu: s.totalCpu,
      tabs: s.tabs,
      windowHidden: s.windowHidden,
      electron: s.electron
    }
    const list = [rec, ...this.history()].slice(0, 100)
    this.browser.db.set(KEY, list)
    return list
  }

  clear(): MetricsRecord[] {
    this.browser.db.set(KEY, [])
    return []
  }
}
