import { expect, it } from 'vitest'
import { newerVersion } from '../src/shared/version'

it('compara versões', () => {
  expect(newerVersion('46.0.0', '45.8.2')).toBe(true)
  expect(newerVersion('45.10.0', '45.8.2')).toBe(true)
  expect(newerVersion('45.8.2', '45.8.2')).toBe(false)
  expect(newerVersion('45.8.1', '45.8.2')).toBe(false)
  expect(newerVersion('46.0.0-beta.1', '45.8.2')).toBe(true)
})
