import { EventEmitter } from 'node:events'
import { mergeSettings, setPath, type Settings } from '../shared/settings'
import type { Database } from './db/Database'

/** Configurações guardadas no banco, com aviso quando mudam. */
export class SettingsStore extends EventEmitter {
  private value: Settings

  constructor(private db: Database) {
    super()
    this.value = mergeSettings(db.get('settings'))
  }

  get(): Settings {
    return this.value
  }

  set(path: string, v: unknown): Settings {
    this.value = setPath(this.value, path, v)
    this.db.set('settings', this.value)
    this.emit('change', this.value, path)
    return this.value
  }
}
