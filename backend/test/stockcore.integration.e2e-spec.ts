import { INestApplication } from '@nestjs/common';
import { MovementType } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bearer, seedDefaultAdmin } from './helpers/auth.js';
import { createTestApp } from './helpers/test-app.js';
import { getTestPrisma, resetDatabase } from './helpers/db.js';

describe('StockCore API (integration)', () => {
  let app: INestApplication;
  let authHeader: ReturnType<typeof bearer>;

  beforeAll(async () => {
    await getTestPrisma().$connect();
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
    const { accessToken } = await seedDefaultAdmin(app);
    authHeader = bearer(accessToken);
  });

  afterAll(async () => {
    await app?.close();
    await getTestPrisma().$disconnect();
  });

  async function seedCategory(name = 'Eletrônicos') {
    return getTestPrisma().category.create({
      data: { name, description: 'Teste' },
    });
  }

  it('GET /api/health', async () => {
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('up');
  });

  it('cadastra produto e registra estoque inicial por movimentação', async () => {
    const category = await seedCategory();
    const res = await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send({
        name: 'Produto A',
        sku: 'SKU-A',
        description: 'Desc',
        categoryId: category.id,
        minStock: 2,
        unitCost: 10.5,
        initialQuantity: 5,
      });
    expect(res.status).toBe(201);
    expect(res.body.quantity).toBe(5);
    const movements = await getTestPrisma().stockMovement.findMany({
      where: { productId: res.body.id },
    });
    expect(movements).toHaveLength(1);
    expect(movements[0].balanceAfter).toBe(5);
    expect(movements[0].responsibleName).toBe('E2E Admin');
  });

  it('rejeita SKU duplicado', async () => {
    const category = await seedCategory();
    const payload = {
      name: 'P1',
      sku: 'DUP-1',
      description: 'd',
      categoryId: category.id,
      minStock: 0,
      unitCost: 1,
    };
    await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send(payload);
    const res = await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send({
        ...payload,
        name: 'P2',
      });
    expect(res.status).toBe(400);
  });

  it('entrada e saída atualizam estoque e histórico', async () => {
    const category = await seedCategory();
    const created = await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send({
        name: 'Mov',
        sku: 'MOV-1',
        description: 'd',
        categoryId: category.id,
        minStock: 1,
        unitCost: 2,
        initialQuantity: 10,
      });
    const productId = created.body.id as string;

    const out = await request(app.getHttpServer())
      .post('/api/movements')
      .set(authHeader)
      .send({
        productId,
        type: 'saida',
        quantity: 3,
        reason: 'Teste saída',
      });
    expect(out.status).toBe(201);
    expect(out.body.balanceBefore).toBe(10);
    expect(out.body.balanceAfter).toBe(7);
    expect(out.body.responsibleName).toBe('E2E Admin');

    const product = await getTestPrisma().product.findUnique({ where: { id: productId } });
    expect(product?.quantity).toBe(7);
  });

  it('impede estoque negativo', async () => {
    const category = await seedCategory();
    const created = await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send({
        name: 'Low',
        sku: 'LOW-1',
        description: 'd',
        categoryId: category.id,
        minStock: 0,
        unitCost: 1,
        initialQuantity: 2,
      });
    const productId = created.body.id as string;
    const res = await request(app.getHttpServer())
      .post('/api/movements')
      .set(authHeader)
      .send({
        productId,
        type: 'saida',
        quantity: 5,
        reason: 'x',
      });
    expect(res.status).toBe(400);
    const product = await getTestPrisma().product.findUnique({ where: { id: productId } });
    expect(product?.quantity).toBe(2);
  });

  it('inativa produto com movimentações no DELETE', async () => {
    const category = await seedCategory();
    const created = await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send({
        name: 'Del',
        sku: 'DEL-1',
        description: 'd',
        categoryId: category.id,
        minStock: 0,
        unitCost: 1,
        initialQuantity: 1,
      });
    const id = created.body.id as string;
    const del = await request(app.getHttpServer())
      .delete(`/api/products/${id}`)
      .set(authHeader);
    expect(del.status).toBe(200);
    expect(del.body.status).toBe('INACTIVE');
    expect(await getTestPrisma().stockMovement.count({ where: { productId: id } })).toBe(1);
  });

  it('dashboard consistente com produtos e movimentações', async () => {
    const category = await seedCategory();
    await request(app.getHttpServer()).post('/api/products').set(authHeader).send({
      name: 'Dash',
      sku: 'DASH-1',
      description: 'd',
      categoryId: category.id,
      minStock: 5,
      unitCost: 10,
      initialQuantity: 3,
    });
    const summary = await request(app.getHttpServer())
      .get('/api/dashboard/summary')
      .set(authHeader);
    expect(summary.status).toBe(200);
    expect(summary.body.totalActiveProducts).toBe(1);
    expect(summary.body.stockValue).toBe(30);
    expect(summary.body.movementsInPeriod).toBeGreaterThan(0);
  });

  it('paginação e filtro em produtos', async () => {
    const category = await seedCategory();
    for (let i = 0; i < 3; i++) {
      await request(app.getHttpServer())
        .post('/api/products')
        .set(authHeader)
        .send({
          name: `Item ${i}`,
          sku: `PAG-${i}`,
          description: 'd',
          categoryId: category.id,
          minStock: 0,
          unitCost: 1,
        });
    }
    const res = await request(app.getHttpServer())
      .get('/api/products')
      .set(authHeader)
      .query({ page: 1, limit: 2, search: 'Item' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.meta.total).toBe(3);
  });

  it('movimentações simultâneas não deixam estoque inconsistente', async () => {
    const category = await seedCategory();
    const created = await request(app.getHttpServer())
      .post('/api/products')
      .set(authHeader)
      .send({
        name: 'Concurrent',
        sku: 'CONC-1',
        description: 'd',
        categoryId: category.id,
        minStock: 0,
        unitCost: 1,
        initialQuantity: 5,
      });
    const productId = created.body.id as string;
    const results = await Promise.all([
      request(app.getHttpServer()).post('/api/movements').set(authHeader).send({
        productId,
        type: 'saida',
        quantity: 3,
        reason: 'c1',
      }),
      request(app.getHttpServer()).post('/api/movements').set(authHeader).send({
        productId,
        type: 'saida',
        quantity: 3,
        reason: 'c2',
      }),
    ]);
    const ok = results.filter((r) => r.status === 201);
    const fail = results.filter((r) => r.status === 400 || r.status === 409);
    expect(ok.length).toBe(1);
    expect(fail.length).toBe(1);
    expect(results.every((r) => r.status !== 500)).toBe(true);
    const product = await getTestPrisma().product.findUnique({ where: { id: productId } });
    expect(product?.quantity).toBe(2);
    const movements = await getTestPrisma().stockMovement.findMany({ where: { productId } });
    expect(movements.length).toBe(2);
    expect(
      movements.filter((m) => m.type === MovementType.SAIDA).length,
    ).toBe(1);
  });
});