import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { ProductsService } from './products.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ProductsService', () => {
  let service: ProductsService;
  let prisma: {
    product: {
      findMany: Mock;
      findUnique: Mock;
      create: Mock;
      update: Mock;
      delete: Mock;
    };
    $queryRaw: Mock;
  };

  beforeEach(async () => {
    prisma = {
      product: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      $queryRaw: vi.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('mengambil produk dengan filter, urutan, dan pagination', async () => {
    const rows = [{ id: 'p1', name: 'Teh' }];
    prisma.product.findMany.mockResolvedValue(rows);

    await expect(
      service.findAll({
        search: 'teh',
        categoryId: '550e8400-e29b-41d4-a716-446655440000',
        page: 2,
        limit: 10,
      }),
    ).resolves.toEqual(rows);

    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
    );
  });

  it('memakai query SQL untuk lowStock sehingga filter terjadi di database', async () => {
    const rows = [{ id: 'p1', stock: 2, minStock: 5 }];
    prisma.$queryRaw.mockResolvedValue(rows);

    await expect(
      service.findAll({ lowStock: true, page: 1, limit: 20 }),
    ).resolves.toEqual(rows);
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
  });

  it('mengembalikan NotFoundException jika produk tidak ada', async () => {
    prisma.product.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('mengirim data create ke Prisma beserta relasi kategori', async () => {
    const dto = {
      name: 'Teh',
      sku: 'TEH-001',
      price: 5000,
      categoryId: '550e8400-e29b-41d4-a716-446655440000',
    };
    const created = { id: 'p1', ...dto };
    prisma.product.create.mockResolvedValue(created);

    await expect(service.create(dto)).resolves.toEqual(created);
    expect(prisma.product.create).toHaveBeenCalledWith({
      data: dto,
      include: { category: true },
    });
  });

  it('mengubah dan menghapus produk', async () => {
    prisma.product.update.mockResolvedValue({
      id: 'p1',
      name: 'Teh Hijau',
    });
    prisma.product.delete.mockResolvedValue({ id: 'p1' });

    await expect(
      service.update('p1', { name: 'Teh Hijau' }),
    ).resolves.toEqual({ id: 'p1', name: 'Teh Hijau' });
    await expect(service.remove('p1')).resolves.toBeUndefined();
  });
});