/** Perfis separados: cada um tem a própria pasta de dados (cookies, histórico, favoritos, abas). */
export const DEFAULT_PROFILE = 'Pessoal'

export interface ProfilesFile {
  list: string[]
  current: string
}

export function validProfileName(name: unknown): name is string {
  return typeof name === 'string' && /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,31}$/u.test(name) && name.trim() === name
}

/** Nome da pasta do perfil (sem acentos nem espaços). O perfil padrão usa a pasta raiz. */
export function profileDir(name: string): string | null {
  if (name === DEFAULT_PROFILE) return null
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug || 'perfil'
}

export function parseProfiles(raw: unknown): ProfilesFile {
  const f = (raw && typeof raw === 'object' ? raw : {}) as Partial<ProfilesFile>
  const list = Array.isArray(f.list) ? f.list.filter(validProfileName) : []
  if (!list.includes(DEFAULT_PROFILE)) list.unshift(DEFAULT_PROFILE)
  const current = typeof f.current === 'string' && list.includes(f.current) ? f.current : DEFAULT_PROFILE
  return { list, current }
}

export function addProfile(f: ProfilesFile, name: string): ProfilesFile {
  if (!validProfileName(name)) throw new Error('Nome de perfil inválido')
  if (f.list.some((p) => p.toLowerCase() === name.toLowerCase())) throw new Error('Já existe um perfil com esse nome')
  const dir = profileDir(name)
  if (f.list.some((p) => profileDir(p) === dir)) throw new Error('Nome muito parecido com outro perfil')
  return { ...f, list: [...f.list, name] }
}
