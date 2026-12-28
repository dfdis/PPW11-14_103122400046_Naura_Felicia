import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;

  const prismaMock = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };

  const jwtMock = {
    sign: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('register hashes password with bcrypt and returns accessToken', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(
      ({ data }: { data: { email: string; passwordHash: string } }) =>
        Promise.resolve({
          id: 'user-1',
          email: data.email,
          passwordHash: data.passwordHash,
        }),
    );
    jwtMock.sign.mockReturnValue('signed-jwt-token');

    const result = await service.register({
      email: 'budi@example.com',
      password: 'rahasia123',
    });

    const createCall = prismaMock.user.create.mock.calls[0]?.[0] as {
      data: { passwordHash: string };
    };
    expect(createCall.data.passwordHash).toMatch(/^\$2[ab]\$10\$/);
    expect(createCall.data.passwordHash).not.toBe('rahasia123');
    expect(result).toEqual({
      accessToken: 'signed-jwt-token',
      user: { id: 'user-1', email: 'budi@example.com' },
    });
  });

  it('register rejects duplicate email with ConflictException', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'budi@example.com',
    });

    await expect(
      service.register({ email: 'budi@example.com', password: 'rahasia123' }),
    ).rejects.toThrow(ConflictException);
  });

  it('login succeeds with matching password', async () => {
    const passwordHash = await bcrypt.hash('rahasia123', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'budi@example.com',
      passwordHash,
    });
    jwtMock.sign.mockReturnValue('valid-token');

    const result = await service.login({
      email: 'budi@example.com',
      password: 'rahasia123',
    });

    expect(result.accessToken).toBe('valid-token');
    expect(result.user.email).toBe('budi@example.com');
  });

  it('login throws UnauthorizedException for wrong password or unknown email', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    await expect(
      service.login({ email: 'ghost@example.com', password: 'rahasia123' }),
    ).rejects.toThrow(UnauthorizedException);

    const passwordHash = await bcrypt.hash('rahasia123', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'user-1',
      email: 'budi@example.com',
      passwordHash,
    });
    await expect(
      service.login({ email: 'budi@example.com', password: 'salah-password' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
