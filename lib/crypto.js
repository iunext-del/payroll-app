import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function getSecretKey() {
  const secret = process.env.PAYROLL_ENCRYPTION_KEY;
  if (!secret) {
    console.warn("⚠️ PAYROLL_ENCRYPTION_KEY 환경변수가 설정되지 않았습니다. 임시 키를 사용합니다.");
    return crypto.createHash('sha256').update('fallback-temporary-secret').digest();
  }
  return crypto.createHash('sha256').update(secret).digest();
}

/**
 * 평문을 AES-256-GCM으로 암호화합니다.
 * @param {string} text
 * @returns {string} iv:authTag:ciphertext 형태의 문자열
 */
export function encrypt(text) {
  if (text === null || text === undefined) return '';
  const textStr = String(text).trim();
  if (textStr === '') return '';
  
  try {
    const key = getSecretKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(textStr, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag().toString('hex');
    
    return `${iv.toString('hex')}:${authTag}:${encrypted}`;
  } catch (error) {
    console.error("Encryption failed:", error);
    return textStr; // 실패 시 데이터 유실 방지를 위해 평문 그대로 반환
  }
}

/**
 * 암호문을 평문으로 복호화합니다.
 * @param {string} encryptedText
 * @returns {string} 복호화된 평문
 */
export function decrypt(encryptedText) {
  if (!encryptedText) return '';
  const textStr = String(encryptedText).trim();
  
  const parts = textStr.split(':');
  // 암호화된 포맷(iv:tag:cipher)이 아니라면 원본 평문 그대로 반환
  if (parts.length !== 3) {
    return textStr;
  }

  try {
    const key = getSecretKey();
    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  } catch (error) {
    console.error("⚠️ Decryption error: returning fallback warning label", error);
    return `[암호화 손상] ${textStr}`; // 복호화 오류 시 원본 유실 없이 손상 표시
  }
}
