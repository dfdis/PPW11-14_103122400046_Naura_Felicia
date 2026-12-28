import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { afterEach, vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiService } from './ai.service.js';

describe('AiService', () => {
  let service: AiService;
  let envValues: Record<string, string | undefined>;

  const configMock = {
    get: vi.fn((key: string) => envValues[key]),
  };

  const prismaMock = {
    category: { findMany: vi.fn() },
    product: { findMany: vi.fn() },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    envValues = {
      GROQ_API_KEY: 'gsk_test_valid_key',
      GROQ_MODEL: 'llama-3.3-70b-versatile',
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        { provide: ConfigService, useValue: configMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('throws ServiceUnavailableException when GROQ_API_KEY is missing', async () => {
    envValues.GROQ_API_KEY = '';

    await expect(
      service.generateProductDescription({ name: 'Teh Botol' }),
    ).rejects.toThrow(ServiceUnavailableException);
  });

  it('generateProductDescription returns trimmed text from Groq API', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '  Teh melati segar siap minum.  ' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await service.generateProductDescription({
      name: 'Teh Botol',
      categoryName: 'Minuman',
      price: 5000,
    });

    expect(res).toEqual({
      description: 'Teh melati segar siap minum.',
      model: 'llama-3.3-70b-versatile',
    });
  });

  it('analyzeInventory computes stock summary and returns AI answer', async () => {
    prismaMock.category.findMany.mockResolvedValue([
      { id: 'c-1', name: 'Minuman', _count: { products: 2 } },
    ]);
    prismaMock.product.findMany.mockResolvedValue([
      {
        id: 'p-1',
        name: 'Teh Botol',
        sku: 'TB-01',
        price: 5000,
        stock: 2,
        minStock: 5,
        category: { name: 'Minuman' },
      },
      {
        id: 'p-2',
        name: 'Kopi Susu',
        sku: 'KS-01',
        price: 8000,
        stock: 15,
        minStock: 5,
        category: { name: 'Minuman' },
      },
    ]);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Segera restock Teh Botol.' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const res = await service.analyzeInventory({});

    expect(res).toEqual({
      answer: 'Segera restock Teh Botol.',
      model: 'llama-3.3-70b-versatile',
      summary: {
        totalCategories: 1,
        totalProducts: 2,
        lowStockCount: 1,
      },
    });
  });
});
