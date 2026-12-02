// Keep in step with backend/utils/passwords.js, which enforces the same rules.
export const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (value) => value.length >= 8 },
  { label: "An uppercase letter (A–Z)", test: (value) => /[A-Z]/.test(value) },
  { label: "A lowercase letter (a–z)", test: (value) => /[a-z]/.test(value) },
  { label: "A number (0–9)", test: (value) => /\d/.test(value) },
  {
    label: "A special character (e.g. ! @ # $ %)",
    test: (value) => /[^A-Za-z0-9]/.test(value),
  },
];

// The backend uses bcrypt, which only reads the first 72 bytes.
export const MAX_PASSWORD_LENGTH = 72;

export function passwordMeetsRules(password) {
  return (
    password.length <= MAX_PASSWORD_LENGTH &&
    PASSWORD_RULES.every((rule) => rule.test(password))
  );
}
