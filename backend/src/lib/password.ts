import bcrypt from "bcryptjs";

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword({ hash, password }: { hash: string; password: string }) {
  return bcrypt.compare(password, hash);
}
