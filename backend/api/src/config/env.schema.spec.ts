import { validateEnv } from './env.schema';

describe('validateEnv', () => {
  it('applies safe defaults in development', () => {
    const env = validateEnv({});
    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3001);
    expect(env.API_PREFIX).toBe('api/v1');
    expect(env.swaggerEnabled).toBe(true);
    expect(env.CORS_ALLOWED_ORIGINS).toEqual([]);
  });

  it('disables Swagger by default in production unless explicitly enabled', () => {
    const validSecret = 'a'.repeat(40);
    const prod = validateEnv({ NODE_ENV: 'production', JWT_ACCESS_SECRET: validSecret });
    expect(prod.swaggerEnabled).toBe(false);

    const override = validateEnv({
      NODE_ENV: 'production',
      JWT_ACCESS_SECRET: validSecret,
      SWAGGER_ENABLED: 'true',
    });
    expect(override.swaggerEnabled).toBe(true);
  });

  it('requires strong JWT_ACCESS_SECRET in staging/production', () => {
    expect(() => validateEnv({ NODE_ENV: 'production' })).toThrow(/JWT_ACCESS_SECRET/);
    expect(() =>
      validateEnv({ NODE_ENV: 'production', JWT_ACCESS_SECRET: 'too-short' }),
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('parses CORS origins and strips slashes from API_PREFIX', () => {
    const env = validateEnv({
      API_PREFIX: '/api/v1/',
      CORS_ALLOWED_ORIGINS: 'http://localhost:3000, https://example.com ',
    });
    expect(env.API_PREFIX).toBe('api/v1');
    expect(env.CORS_ALLOWED_ORIGINS).toEqual(['http://localhost:3000', 'https://example.com']);
  });

  it('rejects invalid port values without echoing unrelated secrets', () => {
    expect(() =>
      validateEnv({
        PORT: 'not-a-port',
        DATABASE_URL: 'postgresql://super:secret@host/db',
      }),
    ).toThrow(/PORT/);
    try {
      validateEnv({
        PORT: '99999',
        DATABASE_URL: 'postgresql://super:secret@host/db',
      });
    } catch (err) {
      expect(String(err)).not.toContain('secret');
    }
  });
});
