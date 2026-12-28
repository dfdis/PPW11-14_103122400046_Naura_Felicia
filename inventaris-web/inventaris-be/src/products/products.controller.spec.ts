import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

describe('ProductsController', () => {
  let controller: ProductsController;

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
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: serviceMock }],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates findAll with query to ProductsService', async () => {
    const items = [{ id: 'p-1', name: 'Teh Botol' }];
    serviceMock.findAll.mockResolvedValue(items);

    const result = await controller.findAll({ search: 'teh' });

    expect(result).toEqual(items);
    expect(serviceMock.findAll).toHaveBeenCalledWith({ search: 'teh' });
  });
});
