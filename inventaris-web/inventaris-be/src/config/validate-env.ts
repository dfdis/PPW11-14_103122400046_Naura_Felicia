export function validateEnv(config: Record<string, unknown>) {
  const databaseUrl = config.DATABASE_URL;
  if (typeof databaseUrl !== 'string' || databaseUrl.trim() === '') {
    throw new Error(
      'DATABASE_URL wajib diisi di file .env atau environment variables',
    );
  }

  const secret = config.JWT_SECRET;
  if (typeof secret !== 'string' || secret.trim() === '') {
    throw new Error(
      'JWT_SECRET wajib diisi di file .env (aplikasi tidak mau start tanpa secret)',
    );
  }

  return config;
}
