const REQUIRED = [
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'DATABASE_URL',
] as const;

type RequiredEnv = (typeof REQUIRED)[number];

/** Call once at startup — throws if any required variable is missing. */
export function validateEnv(): void {
  const missing: RequiredEnv[] = REQUIRED.filter(
    (key) => !process.env[key],
  ) as RequiredEnv[];

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`,
    );
  }
}