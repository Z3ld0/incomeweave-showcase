import { beforeAll, describe, expect, it, vi } from 'vitest'
import { decryptBackup, encryptBackup, BackupError } from '../src/backup'
import type { BackupData } from '../src/backup'
import type { Idea, Plan, Scenario } from '../src/model'
import type { Snapshot } from '../src/snapshots'
import type { Source } from '../src/types'

const password = 'correct horse battery staple'
const hash = 'a'.repeat(64)

function source(overrides: Partial<Source> = {}): Source {
  return {
    id: 'source-1',
    name: 'Design work',
    payer: 'North Studio',
    currency: 'CAD',
    amount: 9_007_199_254_740_993_123_456n,
    frequency: 'monthly',
    hours: 4,
    stability: 'high',
    enabled: true,
    kind: 1,
    ...overrides,
  }
}

function idea(overrides: Partial<Idea> = {}): Idea {
  return {
    kind: 2,
    skills: '1,4',
    capital: 123_456_789_012_345_678_901n,
    hours: 5,
    weeks: 3,
    difficulty: 1,
    risk: 2,
    scale: 0,
    ...overrides,
  }
}

function scenario(overrides: Partial<Scenario> = {}): Scenario {
  return {
    currency: 'CAD',
    sources: [
      source(),
      source({
        id: 'demo-0',
        name: '',
        payer: 'Sample payer',
        amount: 0n,
        kind: 0,
      }),
    ],
    essentials: 25_000_000n,
    resources: { skills: '0,2,5', hours: 9.5, capital: 400_000_000n },
    ideas: [idea()],
    history: [
      {
        from: 'USD',
        to: 'CAD',
        rate: '1.375',
        date: '2026-02-28',
        origin: 'manual quote',
      },
    ],
    ...overrides,
  }
}

function plan(overrides: Partial<Plan> = {}): Plan {
  return {
    idea: idea(),
    currency: 'CAD',
    cap: 123_456_789_012_345_678_901n,
    schedule: 'Saturday morning',
    ...overrides,
  }
}

function snapshot(overrides: Partial<Snapshot> = {}): Snapshot {
  return {
    id: 'snapshot-1',
    month: '2026-02',
    currency: 'CAD',
    kind: 'observed',
    sample: true,
    total: '9007199254740993123456',
    leading: '9007199254740993123456',
    leader: hash,
    payerShare: 1,
    coverage: 1.25,
    expenseKey: hash,
    scenarioKey: null,
    fxKey: null,
    ...overrides,
  }
}

const allData: BackupData = {
  maps: [scenario()],
  plan: plan(),
  snapshots: [snapshot()],
}

function errorCode(error: unknown): string | undefined {
  return error instanceof BackupError ? error.code : undefined
}

function base64UrlBytes(text: string): Uint8Array {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function base64UrlText(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')
}

async function authenticatedBackup(
  plaintext: string,
  sourceEnvelope: string,
): Promise<string> {
  const original = JSON.parse(sourceEnvelope) as Record<string, unknown>
  const crypto = globalThis.crypto
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const header = {
    app: original.app,
    version: original.version,
    kdf: original.kdf,
    hash: original.hash,
    iterations: original.iterations,
    cipher: original.cipher,
    keyLength: original.keyLength,
    tagLength: original.tagLength,
    salt: base64UrlText(salt),
    iv: base64UrlText(iv),
  }
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations: original.iterations as number,
    },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  )
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
      additionalData: new TextEncoder().encode(JSON.stringify(header)),
      tagLength: 128,
    },
    key,
    new TextEncoder().encode(plaintext),
  )
  return JSON.stringify({
    ...header,
    ciphertext: base64UrlText(new Uint8Array(ciphertext)),
  })
}

describe('encrypted backup', () => {
  let text: string

  beforeAll(async () => {
    text = await encryptBackup(allData, password)
  })

  it('round-trips complete maps, ideas, resources, history, plan, snapshots, sample flags and exact BigInts', async () => {
    await expect(decryptBackup(text, password)).resolves.toEqual(allData)
    expect(text).not.toContain('North Studio')
    expect(text).not.toContain('manual quote')
    expect(text).not.toContain('correct horse battery staple')
  })

  it.each([
    [
      'maps',
      {
        maps: [
          scenario(),
          scenario({
            currency: 'USD',
            sources: [source({ id: 'demo-0', name: '', currency: 'USD' })],
            history: [],
          }),
        ],
      } satisfies BackupData,
    ],
    ['plan', { plan: plan() } satisfies BackupData],
    ['snapshots', { snapshots: [snapshot()] } satisfies BackupData],
  ])('supports a %s-only subset', async (_label, subset) => {
    const encrypted = await encryptBackup(subset, password)
    await expect(decryptBackup(encrypted, password)).resolves.toEqual(subset)
  })

  it('uses fresh salt and IV for each encryption', async () => {
    const another = await encryptBackup(allData, password)
    expect(another).not.toBe(text)
    const first = JSON.parse(text) as { salt: string; iv: string }
    const second = JSON.parse(another) as { salt: string; iv: string }
    expect(second.salt).not.toBe(first.salt)
    expect(second.iv).not.toBe(first.iv)
  })

  it('returns password for failed authentication and truncated ciphertext', async () => {
    await expect(decryptBackup(text, 'wrong password')).rejects.toSatisfy(
      (error: unknown) => errorCode(error) === 'password',
    )
    const envelope = JSON.parse(text) as {
      ciphertext: string
      [key: string]: unknown
    }
    const bytes = base64UrlBytes(envelope.ciphertext)
    envelope.ciphertext = base64UrlText(bytes.slice(0, -1))
    await expect(decryptBackup(JSON.stringify(envelope), password)).rejects.toSatisfy(
      (error: unknown) => errorCode(error) === 'password',
    )
  })

  it('distinguishes app and format version before authentication', async () => {
    const wrongApp = JSON.parse(text) as Record<string, unknown>
    wrongApp.app = 'OtherApp'
    await expect(decryptBackup(JSON.stringify(wrongApp), password)).rejects.toSatisfy(
      (error: unknown) => errorCode(error) === 'app',
    )
    const wrongVersion = JSON.parse(text) as Record<string, unknown>
    wrongVersion.version = 2
    await expect(
      decryptBackup(JSON.stringify(wrongVersion), password),
    ).rejects.toSatisfy((error: unknown) => errorCode(error) === 'version')
  })

  it('rejects authenticated content whose model fields are inconsistent', async () => {
    const invalidData = { maps: [scenario({ ideas: [idea({ kind: 7 })] })] }
    const plaintext = JSON.stringify(invalidData, (_key, value: unknown) =>
      typeof value === 'bigint'
        ? { '$incomeweave.bigint.v1': value.toString() }
        : value,
    )
    const invalid = await authenticatedBackup(plaintext, text)
    await expect(decryptBackup(invalid, password)).rejects.toSatisfy(
      (error: unknown) => errorCode(error) === 'invalid',
    )
  })
})

describe('backup validation', () => {
  it('rejects empty data and explicitly empty collections', async () => {
    const sparseMaps = new Array(1) as Scenario[]
    for (const value of [
      {},
      { maps: [] },
      { maps: sparseMaps },
      { snapshots: [] },
    ]) {
      await expect(encryptBackup(value, password)).rejects.toSatisfy(
        (error: unknown) => errorCode(error) === 'invalid',
      )
    }
  })

  it('rejects duplicate IDs, duplicate currencies and duplicate snapshot months', async () => {
    const duplicateSource = scenario({ sources: [source(), source()] })
    const duplicateSnapshots = [snapshot(), snapshot({ id: 'snapshot-2' })]
    const invalid: BackupData[] = [
      { maps: [duplicateSource] },
      { maps: [scenario(), scenario({ currency: 'CAD' })] },
      { snapshots: duplicateSnapshots },
    ]
    for (const value of invalid) {
      await expect(encryptBackup(value, password)).rejects.toSatisfy(
        (error: unknown) => errorCode(error) === 'invalid',
      )
    }
  })

  it('rejects snapshots with impossible totals, source shares, payer shares or coverage keys', async () => {
    const invalid: BackupData[] = [
      {
        snapshots: [
          snapshot({
            total: '-1',
            leading: '0',
            leader: null,
            payerShare: null,
            coverage: null,
            expenseKey: null,
          }),
        ],
      },
      {
        snapshots: [
          snapshot({ leading: '0', leader: null, payerShare: 0 }),
        ],
      },
      { snapshots: [snapshot({ payerShare: 0.74 })] },
      { snapshots: [snapshot({ expenseKey: null })] },
    ]
    for (const value of invalid) {
      await expect(encryptBackup(value, password)).rejects.toSatisfy(
        (error: unknown) => errorCode(error) === 'invalid',
      )
    }
  })

  it('rejects inconsistent currencies, malformed dates and unsupported model values', async () => {
    const invalid: BackupData[] = [
      { maps: [scenario({ sources: [source({ currency: 'USD' })] })] },
      {
        maps: [
          scenario({ history: [{
            from: 'USD',
            to: 'CAD',
            rate: '1.2',
            date: '2026-02-30',
            origin: 'quote',
          }] }),
        ],
      },
      { maps: [scenario({ ideas: [idea({ kind: 7 })] })] },
      { plan: plan({ cap: 1n }) },
      { snapshots: [snapshot({ sample: 'true' as unknown as boolean })] },
    ]
    for (const value of invalid) {
      await expect(encryptBackup(value, password)).rejects.toSatisfy(
        (error: unknown) => errorCode(error) === 'invalid',
      )
    }
  })

  it('classifies empty passwords and malformed envelopes with stable codes', async () => {
    await expect(encryptBackup({ plan: plan() }, '')).rejects.toSatisfy(
      (error: unknown) => errorCode(error) === 'invalid',
    )
    await expect(decryptBackup('not json', password)).rejects.toSatisfy(
      (error: unknown) => errorCode(error) === 'invalid',
    )
  })

  it('reports unavailable Web Crypto without exposing partial output', async () => {
    vi.stubGlobal('crypto', undefined)
    try {
      await expect(encryptBackup({ plan: plan() }, password)).rejects.toSatisfy(
        (error: unknown) => errorCode(error) === 'unavailable',
      )
    } finally {
      vi.unstubAllGlobals()
    }
  })
})
