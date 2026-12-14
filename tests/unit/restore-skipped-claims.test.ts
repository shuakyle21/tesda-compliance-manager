import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const SCRIPT = resolve('.github/scripts/restore-skipped-claims.mjs')
const PAGE = 'openwiki/modules/a.md'
const CLAIMS = 'openwiki/.claims/modules/a.json'
const sha = (text: string) => `sha256:${createHash('sha256').update(text).digest('hex')}`

let dir: string
const git = (...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'commit.gpgsign=false', ...args], { cwd: dir })
const run = () => execFileSync(process.execPath, [SCRIPT], { cwd: dir, encoding: 'utf8' })
const claims = () => readFileSync(join(dir, CLAIMS), 'utf8')

function write(page: string, claimsVersion: string) {
  writeFileSync(join(dir, PAGE), page)
  writeFileSync(join(dir, CLAIMS), JSON.stringify({ pageVersion: claimsVersion, claims: [] }))
  writeFileSync(
    join(dir, 'openwiki/.page-manifest.json'),
    JSON.stringify({ pages: { [`/${PAGE}`]: { pageVersion: sha(page) } } }),
  )
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'claims-'))
  mkdirSync(join(dir, 'openwiki/modules'), { recursive: true })
  mkdirSync(join(dir, 'openwiki/.claims/modules'), { recursive: true })
  write('old page', sha('old page'))
  git('init', '-q')
  git('add', '.')
  git('commit', '-qm', 'base')
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe('restore-skipped-claims', () => {
  it('restores the claims file of a skipped page', () => {
    const good = claims()
    write('old page', 'sha256:never-saved')
    expect(run()).toContain(`Restored ${CLAIMS}`)
    expect(claims()).toBe(good)
  })

  it('leaves an updated page alone', () => {
    write('new page', sha('new page'))
    expect(run()).toBe('')
    expect(JSON.parse(claims()).pageVersion).toBe(sha('new page'))
  })

  it('warns and changes nothing when HEAD has no matching copy', () => {
    write('new page', 'sha256:never-saved')
    expect(run()).toContain('::warning::')
    expect(JSON.parse(claims()).pageVersion).toBe('sha256:never-saved')
  })
})
