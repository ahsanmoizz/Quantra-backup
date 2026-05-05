import crypto from "crypto";

// Simple TOTP implementation (Time-based One-Time Password)
// For production, use a library like 'speakeasy' or 'notp'

export function generateSecret(name: string, issuer: string = "QUANTRA"): string {
  // Generate 32 random bytes and convert to base32
  const secret = crypto.randomBytes(20);
  return base32Encode(secret);
}

export function generateQRCodeURL(email: string, secret: string, issuer: string = "QUANTRA"): string {
  // Generate Google Authenticator compatible QR code URL
  const encodedSecret = encodeURIComponent(secret);
  const encodedEmail = encodeURIComponent(email);
  const encodedIssuer = encodeURIComponent(issuer);

  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${encodedSecret}&issuer=${encodedIssuer}`;
}

export function verifyToken(secret: string, token: string, window: number = 1): boolean {
  // Verify TOTP token within time window
  if (!/^\d{6}$/.test(token)) return false;

  const time = Math.floor(Date.now() / 1000 / 30);

  for (let i = -window; i <= window; i++) {
    if (calculateTOTP(secret, time + i) === token) {
      return true;
    }
  }

  return false;
}

function calculateTOTP(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const buffer = Buffer.alloc(8);

  for (let i = 7; i >= 0; i--) {
    buffer[i] = counter & 0xff;
    counter >>= 8;
  }

  const hmac = crypto.createHmac("sha1", key);
  hmac.update(buffer);
  const digest = hmac.digest();

  const offset = digest[digest.length - 1] & 0xf;
  const code = (
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff)
  ) % 1000000;

  return code.toString().padStart(6, "0");
}

function base32Encode(buffer: Buffer): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let output = "";

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }

  return output;
}

function base32Decode(encoded: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let index = 0;
  const buffer = Buffer.alloc(Math.floor(encoded.length * 5 / 8));

  for (let i = 0; i < encoded.length; i++) {
    const charIndex = alphabet.indexOf(encoded[i]);
    if (charIndex === -1) {
      throw new Error(`Invalid character: ${encoded[i]}`);
    }

    value = (value << 5) | charIndex;
    bits += 5;

    if (bits >= 8) {
      buffer[index++] = (value >>> (bits - 8)) & 0xff;
      bits -= 8;
    }
  }

  return buffer.slice(0, index);
}
