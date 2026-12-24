import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import type { Mock } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: {
    user: {
      findUnique: Mock;
      create: Mock;
    };
  };
  let jwt: { sign: Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };
    jwt = { sign: vi.fn().mockReturnValue('signed-token') };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('menolak registrasi email yang sudah terdaftar', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'demo@example.com',
    });

    await expect(
      service.register({
        email: 'demo@example.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('meregistrasi user baru dan mengembalikan JWT', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 'user-1',
      email: 'demo@example.com',
    });

    await expect(
      service.register({
        email: 'demo@example.com',
        password: 'password123',
      }),
    ).resolves.toEqual({
      accessToken: 'signed-token',
      user: { id: 'user-1', email: 'demo@example.com' },
    });
  });

  it('menolak login jika kredensial salah', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: 'missing@example.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login berhasil dengan bcrypt asli dan mengembalikan JWT', async () => {
    const passwordHash = await bcrypt.hash('password123', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'demo@example.com',
      passwordHash,
    });

    await expect(
      service.login({
        email: 'demo@example.com',
        password: 'password123',
      }),
    ).resolves.toEqual({
      accessToken: 'signed-token',
      user: { id: 'user-1', email: 'demo@example.com' },
    });
  });
});
