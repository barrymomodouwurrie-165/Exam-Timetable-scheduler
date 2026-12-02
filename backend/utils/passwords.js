import bcrypt from "bcrypt";

const BCRYPT_ROUNDS = 12;
// bcrypt ignores everything after the first 72 bytes.
export const MAX_PASSWORD_BYTES = 72;

export const PASSWORD_RULES = [
  { test: (value) => value.length >= 8, message: "at least 8 characters" },
  { test: (value) => /[A-Z]/.test(value), message: "an uppercase letter" },
  { test: (value) => /[a-z]/.test(value), message: "a lowercase letter" },
  { test: (value) => /\d/.test(value), message: "a number" },
  {
    test: (value) => /[^A-Za-z0-9]/.test(value),
    message: "a special character",
  },
];

export function getPasswordProblem(password) {
  if (typeof password !== "string" || !password) {
    return "Password is required.";
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
    return `Password must be at most ${MAX_PASSWORD_BYTES} characters.`;
  }
  const missing = PASSWORD_RULES.filter((rule) => !rule.test(password)).map(
    (rule) => rule.message,
  );
  return missing.length
    ? `Password must include ${missing.join(", ")}.`
    : "";
}

export function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function verifyPassword(password, storedHash) {
  return bcrypt.compare(String(password), String(storedHash || ""));
}
