import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesController', () => {
  let controller: CategoriesController;

  const serviceMock = {
    findAll: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: serviceMock }],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates findAll to CategoriesService', async () => {
    const items = [{ id: 'cat-1', name: 'Minuman' }];
    serviceMock.findAll.mockResolvedValue(items);

    const result = await controller.findAll();

    expect(result).toEqual(items);
    expect(serviceMock.findAll).toHaveBeenCalledTimes(1);
  });
});
