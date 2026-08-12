type EncryptedValue = {
  __careloopEncrypted: true;
  v: 1;
  alg: 'AES-GCM';
  iv: string;
  data: string;
};

type EncryptionContext = {
  familyId: string;
  joinCode?: string;
};

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const keyCache = new Map<string, Promise<CryptoKey>>();
const encryptionSalt = 'careloop-family-data-v1';

const isEncryptedValue = (value: unknown): value is EncryptedValue => {
  return Boolean(
    value
      && typeof value === 'object'
      && (value as EncryptedValue).__careloopEncrypted === true
      && (value as EncryptedValue).alg === 'AES-GCM'
      && typeof (value as EncryptedValue).iv === 'string'
      && typeof (value as EncryptedValue).data === 'string',
  );
};

const bytesToBase64 = (bytes: Uint8Array) => {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
};

const base64ToBytes = (value: string) => {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
};

async function deriveFamilyKey(context: EncryptionContext) {
  if (!crypto.subtle) {
    throw new Error('CareLoop encryption requires a secure browser context.');
  }

  const secretMaterial = `${context.familyId}:${context.joinCode || context.familyId}`;
  const cacheKey = `${context.familyId}:${context.joinCode || ''}`;
  if (!keyCache.has(cacheKey)) {
    keyCache.set(cacheKey, crypto.subtle.importKey(
      'raw',
      encoder.encode(secretMaterial),
      'PBKDF2',
      false,
      ['deriveKey'],
    ).then((baseKey) => crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode(`${encryptionSalt}:${context.familyId}`),
        iterations: 210000,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    )));
  }

  return keyCache.get(cacheKey)!;
}

export async function encryptText(value: string, context: EncryptionContext): Promise<EncryptedValue> {
  const key = await deriveFamilyKey(context);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(value),
  );

  return {
    __careloopEncrypted: true,
    v: 1,
    alg: 'AES-GCM',
    iv: bytesToBase64(iv),
    data: bytesToBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptText(value: unknown, context: EncryptionContext): Promise<string> {
  if (!isEncryptedValue(value)) return typeof value === 'string' ? value : '';

  try {
    const key = await deriveFamilyKey(context);
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: base64ToBytes(value.iv) },
      key,
      base64ToBytes(value.data),
    );
    return decoder.decode(decrypted);
  } catch {
    return '[Encrypted content could not be opened on this device]';
  }
}

export async function encryptFields<T extends Record<string, any>>(
  value: T,
  fieldNames: string[],
  context: EncryptionContext,
) {
  const encrypted: Record<string, any> = { ...value };
  for (const fieldName of fieldNames) {
    if (typeof encrypted[fieldName] === 'string' && encrypted[fieldName].trim()) {
      encrypted[fieldName] = await encryptText(encrypted[fieldName], context);
    }
  }
  return encrypted as T;
}

export async function decryptFields<T extends Record<string, any>>(
  value: T,
  fieldNames: string[],
  context: EncryptionContext,
) {
  const decrypted: Record<string, any> = { ...value };
  for (const fieldName of fieldNames) {
    if (fieldName in decrypted) {
      decrypted[fieldName] = await decryptText(decrypted[fieldName], context);
    }
  }
  return decrypted as T;
}

export async function sha256Base64Url(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return bytesToBase64(new Uint8Array(hash))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}
