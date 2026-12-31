import { UserRole, UserStatus, type User } from '@prisma/client';
import type { INestApplication } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import request, { type Agent } from 'supertest';
import { getTestPrisma } from './db.js';

export const TEST_PASSWORD = 'Test@12345';

export async function seedAuthUser(params: {
  email: string;
  name: string;
  role: UserRole;
  status?: UserStatus;
  password?: string;
}): Promise<User> {
  const passwordHash = await bcrypt.hash(params.password ?? TEST_PASSWORD, 10);
  return getTestPrisma().user.create({
    data: {
      email: params.email.toLowerCase(),
      name: params.name,
      role: params.role,
      status: params.status ?? UserStatus.ACTIVE,
      passwordHash,
    },
  });
}

export async function loginAs(
  app: INestApplication,
  email: string,
  password = TEST_PASSWORD,
): Promise<{ agent: Agent; accessToken: string }> {
  const agent = request.agent(app.getHttpServer());
  const res = await agent.post('/api/auth/login').send({ email, password });
  if (res.status !== 201) {
    throw new Error(`login failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return { agent, accessToken: res.body.accessToken as string };
}

export function bearer(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export async function seedDefaultAdmin(app: INestApplication) {
  await seedAuthUser({
    email: 'admin@e2e.local',
    name: 'E2E Admin',
    role: UserRole.ADMIN,
  });
  const { accessToken } = await loginAs(app, 'admin@e2e.local');
  return { accessToken, email: 'admin@e2e.local' as const };
}