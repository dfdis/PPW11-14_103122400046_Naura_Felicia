import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter.js';
import { TimingInterceptor } from '../src/common/interceptors/timing.interceptor.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
}

describe('Inventaris API (e2e)', () => {
  let app: INestApplication<App>;
  const users = new Map<string, StoredUser>();

  const prismaMock = {
    $queryRaw: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    user: {
      findUnique: vi.fn(
        ({ where }: { where: { id?: string; email?: string } }) => {
          if (where.id) return Promise.resolve(users.get(where.id) ?? null);
          if (where.email) {
            const match = [...users.values()].find(
              (u) => u.email === where.email,
            );
            return Promise.resolve(match ?? null);
          }
          return Promise.resolve(null);
        },
      ),
      create: vi.fn(
        ({ data }: { data: { email: string; passwordHash: string } }) => {
          const user: StoredUser = {
            id: `user-${users.size + 1}`,
            email: data.email,
            passwordHash: data.passwordHash,
          };
          users.set(user.id, user);
          return Promise.resolve(user);
        },
      ),
    },
    product: {
      findMany: vi.fn().mockResolvedValue([]),
    },
    category: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  };

  beforeAll(async () => {
    process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
    process.env.JWT_SECRET ??= 'e2e-test-jwt-secret-key-minimum-32-chars';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.useGlobalInterceptors(new TimingInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns 200 with database status and X-Response-Time header', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'connected' });
    expect(res.headers['x-response-time']).toMatch(/^\d+ms$/);
  });

  it('GET /products and /categories without JWT return 401', async () => {
    await request(app.getHttpServer()).get('/products').expect(401);
    await request(app.getHttpServer()).get('/categories').expect(401);
  });

  it('POST /auth/register rejects short password with 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'pendek@example.com', password: '123' })
      .expect(400);
  });

  it('registers user, accesses protected /products with valid JWT, and rejects tampered JWT', async () => {
    const registerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'e2e@example.com', password: 'rahasia123' })
      .expect(201);

    const { accessToken } = registerRes.body as { accessToken: string };
    expect(typeof accessToken).toBe('string');

    await request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .get('/products')
      .set('Authorization', `Bearer ${accessToken}x`)
      .expect(401);
  });
});
