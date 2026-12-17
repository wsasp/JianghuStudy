const iterations = 600_000
const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
export const isPin = (value) => /^\d{6}$/.test(value)

async function digest(pin, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const algorithm = { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations }
  const bits = await crypto.subtle.deriveBits(algorithm, key, 256)
  return hex(new Uint8Array(bits))
}

export async function createPin(pin) {
  if (!isPin(pin)) throw new Error('请输入 6 位数字 PIN。')
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, hash: await digest(pin, salt) }
}

export async function verifyPin(pin, stored) {
  return isPin(pin) && stored && (await digest(pin, stored.salt)) === stored.hash
}
