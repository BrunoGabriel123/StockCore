import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole, UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { hashRefreshToken } from './auth.tokens.js';

describe('AuthService', () => {
  const prisma = {
    user: { findUnique: vi.fn() },
    authSession: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('access.jwt.token'),
  };

  const config = {
    get: vi.fn((key: string) => {
      if (key === 'JWT_ACCESS_TTL_SECONDS') return '900';
      if (key === 'REFRESH_TOKEN_TTL_DAYS') return '7';
      return undefined;
    }),
  };

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(
      prisma as never,
      jwtService as unknown as JwtService,
      config as unknown as ConfigService,
    );
  });

  it('rejeita login com senha inválida', async () => {
    const hash = await bcrypt.hash('correct-pass', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'a@test.local',
      name: 'A',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      passwordHash: hash,
    });
    await expect(
      service.login({ email: 'a@test.local', password: 'wrong' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rota refresh token revoga sessão anterior', async () => {
    const refresh = 'plain-refresh-token';
    const session = {
      id: 's1',
      userId: 'u1',
      user: {
        id: 'u1',
        email: 'a@test.local',
        name: 'A',
        role: UserRole.VIEWER,
        status: UserStatus.ACTIVE,
      },
    };
    prisma.authSession.findFirst.mockResolvedValue(session);
    prisma.$transaction.mockResolvedValue([]);
    prisma.authSession.create.mockResolvedValue({});

    const result = await service.refresh(refresh);
    expect(result.refreshToken).toBeTruthy();
    expect(prisma.authSession.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          refreshTokenHash: hashRefreshToken(refresh),
        }),
      }),
    );
    expect(prisma.$transaction).toHaveBeenCalled();
  });
});