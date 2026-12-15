import { validateBackupData, type BackupData } from './backup-validation'

export type { BackupData } from './backup-validation'

export type BackupErrorCode =
  | 'app'
  | 'version'
  | 'invalid'
  | 'password'
  | 'unavailable'

export class BackupError extends Error {
  readonly code: BackupErrorCode

  constructor(code: BackupErrorCode) {
    super(`Backup ${code}`)
    this.name = 'BackupError'
    this.code = code
  }
}

const APP_ID = 'IncomeWeave'
const FORMAT_VERSION = 1
const KDF = 'PBKDF2'
const HASH = 'SHA-256'
const CIPHER = 'AES-GCM'
const KEY_LENGTH = 256
const TAG_LENGTH = 128
// OWASP Password Storage Cheat Sheet, PBKDF2-HMAC-SHA256 recommendation.
// https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
const PBKDF2_ITERATIONS = 600_000
const SALT_BYTES = 16
const IV_BYTES = 12
const BIGINT_TAG = '$incomeweave.bigint.v1'
const encoder = new TextEncoder()

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  return buffer
}

type BackupHeader = {
  app: string
  version: number
  kdf: string
  hash: string
  iterations: number
  cipher: string
  keyLength: number
  tagLength: number
  salt: string
  iv: string
}

type BackupEnvelope = BackupHeader & { ciphertext: string }

function fail(code: BackupErrorCode): never {
  throw new BackupError(code)
}

function webCrypto(): Crypto {
  const api = globalThis.crypto
  if (!api?.subtle || typeof api.getRandomValues !== 'function')
    return fail('unavailable')
  return api
}

function assertPassword(password: unknown, code: 'invalid' | 'password'): asserts password is string {
  if (typeof password !== 'string' || password.length === 0) fail(code)
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    const chunk = bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length))
    binary += String.fromCharCode(...chunk)
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')
}

function decodeBase64Url(value: unknown): Uint8Array {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]*$/.test(value))
    return fail('invalid')
  const padded = value.replaceAll('-', '+').replaceAll('_', '/')
  try {
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
    if (encodeBase64Url(bytes) !== value) return fail('invalid')
    return bytes
  } catch (error) {
    if (error instanceof BackupError) throw error
    return fail('invalid')
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype ||
      Object.getPrototypeOf(value) === null)
  )
}

function hasKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const ownKeys = Reflect.ownKeys(value)
  return (
    ownKeys.length === keys.length &&
    ownKeys.every((key) => typeof key === 'string' && keys.includes(key)) &&
    keys.every((key) => Object.hasOwn(value, key))
  )
}

const headerKeys = [
  'app',
  'version',
  'kdf',
  'hash',
  'iterations',
  'cipher',
  'keyLength',
  'tagLength',
  'salt',
  'iv',
] as const
const envelopeKeys = [...headerKeys, 'ciphertext'] as const

function headerOf(envelope: BackupEnvelope): BackupHeader {
  return {
    app: envelope.app,
    version: envelope.version,
    kdf: envelope.kdf,
    hash: envelope.hash,
    iterations: envelope.iterations,
    cipher: envelope.cipher,
    keyLength: envelope.keyLength,
    tagLength: envelope.tagLength,
    salt: envelope.salt,
    iv: envelope.iv,
  }
}

function parseEnvelope(text: unknown): {
  envelope: BackupEnvelope
  salt: Uint8Array
  iv: Uint8Array
  ciphertext: Uint8Array
} {
  if (typeof text !== 'string') return fail('invalid')
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return fail('invalid')
  }
  if (!isRecord(parsed)) return fail('invalid')
  if (typeof parsed.app === 'string' && parsed.app !== APP_ID) fail('app')
  if (
    typeof parsed.app !== 'string' ||
    !Number.isSafeInteger(parsed.version)
  )
    return fail('invalid')
  if (parsed.version !== FORMAT_VERSION) fail('version')
  if (!hasKeys(parsed, envelopeKeys)) return fail('invalid')
  if (
    parsed.kdf !== KDF ||
    parsed.hash !== HASH ||
    parsed.iterations !== PBKDF2_ITERATIONS ||
    parsed.cipher !== CIPHER ||
    parsed.keyLength !== KEY_LENGTH ||
    parsed.tagLength !== TAG_LENGTH ||
    typeof parsed.salt !== 'string' ||
    typeof parsed.iv !== 'string' ||
    typeof parsed.ciphertext !== 'string'
  )
    return fail('invalid')
  const envelope = parsed as BackupEnvelope
  if (JSON.stringify(envelope) !== text) return fail('invalid')
  const salt = decodeBase64Url(envelope.salt)
  const iv = decodeBase64Url(envelope.iv)
  const ciphertext = decodeBase64Url(envelope.ciphertext)
  if (salt.length !== SALT_BYTES || iv.length !== IV_BYTES) return fail('invalid')
  if (ciphertext.length < TAG_LENGTH / 8) return fail('password')
  return { envelope, salt, iv, ciphertext }
}

async function deriveKey(
  password: string,
  salt: Uint8Array,
  usage: KeyUsage,
  crypto: Crypto,
): Promise<CryptoKey> {
  try {
    const material = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      KDF,
      false,
      ['deriveKey'],
    )
    return await crypto.subtle.deriveKey(
      {
        name: KDF,
        hash: HASH,
        salt: asArrayBuffer(salt),
        iterations: PBKDF2_ITERATIONS,
      },
      material,
      { name: CIPHER, length: KEY_LENGTH },
      false,
      [usage],
    )
  } catch {
    return fail('unavailable')
  }
}

function stringifyData(data: BackupData): string {
  try {
    const result = JSON.stringify(data, (_key, value: unknown) =>
      typeof value === 'bigint' ? { [BIGINT_TAG]: value.toString() } : value,
    )
    if (typeof result !== 'string') return fail('invalid')
    return result
  } catch (error) {
    if (error instanceof BackupError) throw error
    return fail('invalid')
  }
}

function restoreBigInts(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(restoreBigInts)
  if (!isRecord(value)) return value
  const keys = Reflect.ownKeys(value)
  if (keys.length === 1 && keys[0] === BIGINT_TAG) {
    const integer = value[BIGINT_TAG]
    if (typeof integer !== 'string' || !/^(?:0|-?[1-9]\d*)$/.test(integer))
      return fail('invalid')
    try {
      return BigInt(integer)
    } catch {
      return fail('invalid')
    }
  }
  const result: Record<string, unknown> = Object.create(null) as Record<
    string,
    unknown
  >
  for (const key of keys) {
    if (typeof key !== 'string') return fail('invalid')
    Object.defineProperty(result, key, {
      value: restoreBigInts(value[key]),
      enumerable: true,
      configurable: true,
      writable: true,
    })
  }
  return result
}

export async function encryptBackup(
  data: BackupData,
  password: string,
): Promise<string> {
  assertPassword(password, 'invalid')
  const validated = validateBackupData(data)
  if (!validated) return fail('invalid')
  const plaintext = encoder.encode(stringifyData(validated))
  const crypto = webCrypto()
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const header: BackupHeader = {
    app: APP_ID,
    version: FORMAT_VERSION,
    kdf: KDF,
    hash: HASH,
    iterations: PBKDF2_ITERATIONS,
    cipher: CIPHER,
    keyLength: KEY_LENGTH,
    tagLength: TAG_LENGTH,
    salt: encodeBase64Url(salt),
    iv: encodeBase64Url(iv),
  }
  const additionalData = encoder.encode(JSON.stringify(header))
  const key = await deriveKey(password, salt, 'encrypt', crypto)
  try {
    const encrypted = await crypto.subtle.encrypt(
      {
        name: CIPHER,
        iv: asArrayBuffer(iv),
        additionalData: asArrayBuffer(additionalData),
        tagLength: TAG_LENGTH,
      },
      key,
      asArrayBuffer(plaintext),
    )
    return JSON.stringify({ ...header, ciphertext: encodeBase64Url(new Uint8Array(encrypted)) })
  } catch {
    return fail('unavailable')
  }
}

export async function decryptBackup(
  text: string,
  password: string,
): Promise<BackupData> {
  assertPassword(password, 'password')
  const { envelope, salt, iv, ciphertext } = parseEnvelope(text)
  const crypto = webCrypto()
  const key = await deriveKey(password, salt, 'decrypt', crypto)
  let plaintext: ArrayBuffer
  try {
    plaintext = await crypto.subtle.decrypt(
      {
        name: CIPHER,
        iv: asArrayBuffer(iv),
        additionalData: asArrayBuffer(
          encoder.encode(JSON.stringify(headerOf(envelope))),
        ),
        tagLength: TAG_LENGTH,
      },
      key,
      asArrayBuffer(ciphertext),
    )
  } catch {
    return fail('password')
  }
  let parsed: unknown
  let decoded: string
  try {
    decoded = new TextDecoder('utf-8', { fatal: true }).decode(plaintext)
    parsed = JSON.parse(decoded)
  } catch {
    return fail('invalid')
  }
  const restored = restoreBigInts(parsed)
  const validated = validateBackupData(restored)
  if (!validated || stringifyData(validated) !== decoded) return fail('invalid')
  return validated
}
