import CryptoJS from "crypto-js";

const ENCRYPTION_KEY: string = process.env.ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || (() => { throw new Error("ENCRYPTION_KEY or NEXTAUTH_SECRET must be set"); })();

export function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
}

export function decrypt(ciphertext: string): string {
  const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
}
