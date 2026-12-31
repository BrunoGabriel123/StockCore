import type { UserRole, UserStatus } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
}

export interface JwtAccessPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthSessionResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthenticatedUser;
}