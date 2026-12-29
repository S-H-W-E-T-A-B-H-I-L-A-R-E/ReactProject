// Hashing keeps the plain password out of local storage. It does not make this
// real authentication: anyone with this browser can read or edit the data.

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex) => Uint8Array.from(hex.match(/../g), (h) => parseInt(h, 16))

export async function hashPassword(password, salt = toHex(crypto.getRandomValues(new Uint8Array(16)))) {
  if (!crypto.subtle) throw new Error('Open the app over HTTPS or on localhost to sign in.')
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromHex(salt), iterations: 100000 },
    key,
    256,
  )
  return { salt, hash: toHex(new Uint8Array(bits)) }
}
