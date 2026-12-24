import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  const user = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'demo@example.com',
    passwordHash: '',
  };
  const prismaMock = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    category: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    product: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      count: vi.fn(),
    },
    $queryRaw: vi.fn(),
  };

  beforeEach(async () => {
    process.env.JWT_SECRET = 'modul12-e2e-secret';
    process.env.JWT_EXPIRES_IN = '1d';
    vi.clearAllMocks();
    prismaMock.category.findMany.mockResolvedValue([
      { id: '550e8400-e29b-41d4-a716-446655440002', name: 'Minuman' },
    ]);
    prismaMock.product.findMany.mockResolvedValue([]);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('POST /auth/register menghasilkan accessToken', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue(user);

    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'demo@example.com', password: 'password123' })
      .expect(201);

    expect(response.body.accessToken).toBeTypeOf('string');
  });

  it('POST /auth/login menolak email yang tidak terdaftar', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'missing@example.com', password: 'password123' })
      .expect(401);
  });

  it('GET /categories memerlukan JWT', async () => {
    await request(app.getHttpServer()).get('/categories').expect(401);
  });

  it('GET /categories dapat diakses dengan JWT', async () => {
    prismaMock.user.findUnique.mockImplementation(
      ({ where }: { where: { email?: string; id?: string } }) =>
        Promise.resolve(
          where.id === '550e8400-e29b-41d4-a716-446655440001'
            ? { ...user, email: 'tester@example.com' }
            : null,
        ),
    );
    prismaMock.user.create.mockResolvedValue({
      ...user,
      email: 'tester@example.com',
    });

    const register = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'tester@example.com', password: 'password123' });

    await request(app.getHttpServer())
      .get('/categories')
      .set('Authorization', `Bearer ${register.body.accessToken}`)
      .expect(200);
  });

  afterEach(async () => {
    await app.close();
  });
});
