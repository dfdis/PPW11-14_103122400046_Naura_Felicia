import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesService', () => {
  let service: CategoriesService;

  const prismaMock = {
    category: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    product: {
      count: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('findAll returns sorted categories with product count', async () => {
    const mockCategories = [
      { id: 'cat-1', name: 'Makanan', _count: { products: 2 } },
    ];
    prismaMock.category.findMany.mockResolvedValue(mockCategories);

    const result = await service.findAll();

    expect(result).toEqual(mockCategories);
    expect(prismaMock.category.findMany).toHaveBeenCalledWith({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  });

  it('findOne throws NotFoundException when category does not exist', async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('remove throws ConflictException when category still has products', async () => {
    prismaMock.product.count.mockResolvedValue(3);

    await expect(service.remove('cat-1')).rejects.toThrow(ConflictException);
    expect(prismaMock.category.delete).not.toHaveBeenCalled();
  });

  it('remove deletes category when no products use it', async () => {
    prismaMock.product.count.mockResolvedValue(0);
    prismaMock.category.delete.mockResolvedValue({ id: 'cat-1' });

    await service.remove('cat-1');

    expect(prismaMock.category.delete).toHaveBeenCalledWith({
      where: { id: 'cat-1' },
    });
  });
});
