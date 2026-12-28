import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductsService } from './products.service.js';

describe('ProductsService', () => {
  let service: ProductsService;

  const prismaMock = {
    product: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findAll filters lowStock products and selects minimal category fields', async () => {
    prismaMock.product.findMany.mockResolvedValue([
      {
        id: 'p-1',
        name: 'Teh Botol',
        stock: 2,
        minStock: 5,
        category: { id: 'c-1', name: 'Minuman' },
      },
      {
        id: 'p-2',
        name: 'Air Mineral',
        stock: 20,
        minStock: 5,
        category: { id: 'c-1', name: 'Minuman' },
      },
    ]);

    const result = await service.findAll({ lowStock: true });

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe('p-1');
    expect(prismaMock.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: { category: { select: { id: true, name: true } } },
      }),
    );
  });

  it('findOne throws NotFoundException when product does not exist', async () => {
    prismaMock.product.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });
});
