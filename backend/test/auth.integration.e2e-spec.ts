import { INestApplication } from '@nestjs/common';
import { UserRole, UserStatus } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { REFRESH_COOKIE_NAME } from '../src/auth/auth-cookies.js';
import {
  bearer,
  loginAs,
  seedAuthUser,
  TEST_PASSWORD,
} from './helpers/auth.js';
import { createTestApp } from './helpers/test-app.js';
import { getTestPrisma, resetDatabase } from './helpers/db.js';

describe('Auth & security (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    await getTestPrisma().$connect();
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await app?.close();
    await getTestPrisma().$disconnect();
  });

  async function seedCategory() {
    return getTestPrisma().category.create({
      data: { name: 'Cat', description: 'd' },
    });
  }

  it('login com credenciais válidas', async () => {
    await seedAuthUser({
      email: 'admin@test.local',
      name: 'Admin',
      role: UserRole.ADMIN,
    });
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@test.local', password: TEST_PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user.role).toBe('ADMIN');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    const cookies = res.headers['set-cookie'];
    expect(cookies?.some((c: string) => c.includes(REFRESH_COOKIE_NAME))).toBe(
      true,
    );
  });

  it('login com credenciais inválidas', async () => {
    await seedAuthUser({
      email: 'admin@test.local',
      name: 'Admin',
      role: UserRole.ADMIN,
    });
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@test.local', password: 'wrong-password-1' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Credenciais inválidas.');
  });

  it('login de usuário inativo', async () => {
    await seedAuthUser({
      email: 'off@test.local',
      name: 'Off',
      role: UserRole.ADMIN,
      status: UserStatus.INACTIVE,
    });
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'off@test.local', password: TEST_PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Credenciais inválidas.');
  });

  it('acesso sem token', async () => {
    const res = await request(app.getHttpServer()).get('/api/products');
    expect(res.status).toBe(401);
  });

  it('acesso com token inválido', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/products')
      .set(bearer('invalid.token.here'));
    expect(res.status).toBe(401);
  });

  it('renovação e rotação de refresh token', async () => {
    await seedAuthUser({
      email: 'u@test.local',
      name: 'U',
      role: UserRole.VIEWER,
    });
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'u@test.local', password: TEST_PASSWORD });
    const loginSetCookie = loginRes.headers['set-cookie'] as string[] | undefined;
    const loginCookie = loginSetCookie?.[0]?.split(';')[0] ?? '';

    const agent = request.agent(app.getHttpServer());
    const first = await agent
      .post('/api/auth/refresh')
      .set('Cookie', loginCookie)
      .send({});
    expect(first.status).toBe(200);

    const reuse = await request(app.getHttpServer())
      .post('/api/auth/refresh')
      .set('Cookie', loginCookie)
      .send({});
    expect(reuse.status).toBe(401);
  });

  it('logout revoga sessão', async () => {
    await seedAuthUser({
      email: 'u@test.local',
      name: 'U',
      role: UserRole.VIEWER,
    });
    const { agent, accessToken } = await loginAs(app, 'u@test.local');
    const logout = await agent.post('/api/auth/logout').send({});
    expect(logout.status).toBe(204);
    const refresh = await agent.post('/api/auth/refresh').send({});
    expect(refresh.status).toBe(401);
    expect(accessToken).toBeTruthy();
  });

  it('GET /api/auth/me', async () => {
    await seedAuthUser({
      email: 'me@test.local',
      name: 'Me User',
      role: UserRole.OPERATOR,
    });
    const { accessToken } = await loginAs(app, 'me@test.local');
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set(bearer(accessToken));
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('Me User');
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('RBAC: visualizador não registra movimentação', async () => {
    const category = await seedCategory();
    await seedAuthUser({
      email: 'view@test.local',
      name: 'View',
      role: UserRole.VIEWER,
    });
    const { accessToken } = await loginAs(app, 'view@test.local');
    const product = await getTestPrisma().product.create({
      data: {
        name: 'P',
        sku: 'V-SKU',
        description: 'd',
        categoryId: category.id,
        quantity: 3,
        minStock: 0,
        unitCost: 1,
      },
    });
    const res = await request(app.getHttpServer())
      .post('/api/movements')
      .set(bearer(accessToken))
      .send({
        productId: product.id,
        type: 'saida',
        quantity: 1,
        reason: 'tentativa',
      });
    expect(res.status).toBe(403);
  });

  it('RBAC: operador não cria produto', async () => {
    const category = await seedCategory();
    await seedAuthUser({
      email: 'op@test.local',
      name: 'Op',
      role: UserRole.OPERATOR,
    });
    const { accessToken } = await loginAs(app, 'op@test.local');
    const res = await request(app.getHttpServer())
      .post('/api/products')
      .set(bearer(accessToken))
      .send({
        name: 'X',
        sku: 'SKU-X',
        description: 'd',
        categoryId: category.id,
        minStock: 0,
        unitCost: 1,
      });
    expect(res.status).toBe(403);
  });

  it('movimentação usa usuário autenticado como responsável', async () => {
    const category = await seedCategory();
    const admin = await seedAuthUser({
      email: 'admin@test.local',
      name: 'Admin QA',
      role: UserRole.ADMIN,
    });
    const { accessToken } = await loginAs(app, 'admin@test.local');
    const product = await request(app.getHttpServer())
      .post('/api/products')
      .set(bearer(accessToken))
      .send({
        name: 'Produto P',
        sku: 'SKU-P',
        description: 'd',
        categoryId: category.id,
        minStock: 0,
        unitCost: 1,
        initialQuantity: 5,
      });
    const movement = await request(app.getHttpServer())
      .post('/api/movements')
      .set(bearer(accessToken))
      .send({
        productId: product.body.id,
        type: 'saida',
        quantity: 1,
        reason: 'Teste auth',
      });
    expect(movement.status).toBe(201);
    expect(movement.body.responsibleName).toBe('Admin QA');
    expect(movement.body.performedByUserId).toBe(admin.id);
  });

  it('rate limiting no login', async () => {
    await seedAuthUser({
      email: 'rl@test.local',
      name: 'RL',
      role: UserRole.VIEWER,
    });
  let throttled = false;
    for (let i = 0; i < 12; i++) {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'rl@test.local', password: 'wrong-password-x' });
      if (res.status === 429) {
        throttled = true;
        break;
      }
    }
    expect(throttled).toBe(true);
  });
});