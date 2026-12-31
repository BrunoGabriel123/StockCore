import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { generateRefreshToken, hashRefreshToken } from './auth.tokens.js';
import type { LoginDto } from './dto/login.dto.js';
import type {
  AuthenticatedUser,
  AuthSessionResponse,
  JwtAccessPayload,
} from './types/auth-user.js';

const INVALID_CREDENTIALS = 'Credenciais inválidas.';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private get accessTtlSeconds(): number {
    return Number(this.config.get<string>('JWT_ACCESS_TTL_SECONDS') ?? 900);
  }

  private get refreshTtlDays(): number {
    return Number(this.config.get<string>('REFRESH_TOKEN_TTL_DAYS') ?? 7);
  }

  private toUserDto(user: {
    id: string;
    email: string;
    name: string;
    role: AuthenticatedUser['role'];
    status: AuthenticatedUser['status'];
  }): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    };
  }

  private async signAccessToken(user: AuthenticatedUser): Promise<string> {
    const payload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };
    return this.jwtService.signAsync(payload);
  }

  private refreshExpiresAt(): Date {
    const days = this.refreshTtlDays;
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  }

  private async createSession(userId: string): Promise<{
    refreshToken: string;
    expiresAt: Date;
    response: AuthSessionResponse;
  }> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    const dto = this.toUserDto(user);
    const refreshToken = generateRefreshToken();
    const expiresAt = this.refreshExpiresAt();
    await this.prisma.authSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashRefreshToken(refreshToken),
        expiresAt,
      },
    });
    const accessToken = await this.signAccessToken(dto);
    return {
      refreshToken,
      expiresAt,
      response: {
        accessToken,
        expiresIn: this.accessTtlSeconds,
        user: dto,
      },
    };
  }

  async login(dto: LoginDto): Promise<{
    refreshToken: string;
    expiresAt: Date;
    response: AuthSessionResponse;
  }> {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException(INVALID_CREDENTIALS);
    }
    return this.createSession(user.id);
  }

  async refresh(refreshToken: string | undefined): Promise<{
    refreshToken: string;
    expiresAt: Date;
    response: AuthSessionResponse;
  }> {
    if (!refreshToken) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }
    const tokenHash = hashRefreshToken(refreshToken);
    const session = await this.prisma.authSession.findFirst({
      where: {
        refreshTokenHash: tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
    if (!session || session.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Sessão inválida ou expirada.');
    }

    const newRefresh = generateRefreshToken();
    const expiresAt = this.refreshExpiresAt();

    await this.prisma.$transaction([
      this.prisma.authSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.authSession.create({
        data: {
          userId: session.userId,
          refreshTokenHash: hashRefreshToken(newRefresh),
          expiresAt,
        },
      }),
    ]);

    const userDto = this.toUserDto(session.user);
    const accessToken = await this.signAccessToken(userDto);
    return {
      refreshToken: newRefresh,
      expiresAt,
      response: {
        accessToken,
        expiresIn: this.accessTtlSeconds,
        user: userDto,
      },
    };
  }

  async logout(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    const tokenHash = hashRefreshToken(refreshToken);
    await this.prisma.authSession.updateMany({
      where: { refreshTokenHash: tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  me(user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}