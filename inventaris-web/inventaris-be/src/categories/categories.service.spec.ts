import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { Prisma } from '@prisma/client';
import { CategoriesService } from './categories.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: {
    category: {
      findMany: Mock;
      findUnique: Mock;
      create: Mock;
      update: Mock;
      delete: Mock;
    };
    product: { count: Mock };
  };

  beforeEach(async () => {
    prisma = {
      category: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      product: { count: vi.fn() },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  it('mengurutkan kategori beserta jumlah produk', async () => {
    const rows = [{ id: '1', name: 'Minuman', _count: { products: 2 } }];
    prisma.category.findMany.mockResolvedValue(rows);

    await expect(service.findAll()).resolves.toEqual(rows);
    expect(prisma.category.findMany).toHaveBeenCalledWith({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  });

  it('mengembalikan NotFoundException jika kategori tidak ada', async () => {
    prisma.category.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('mencegah penghapusan kategori yang masih dipakai produk', async () => {
    prisma.product.count.mockResolvedValue(3);

    await expect(service.remove('category-1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.category.delete).not.toHaveBeenCalled();
  });

  it('memetakan P2002 menjadi ConflictException', async () => {
    prisma.category.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );

    await expect(service.create({ name: 'Minuman' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('mengubah kategori dan menghapus kategori yang tidak dipakai', async () => {
    const updated = { id: 'category-1', name: 'Minuman Dingin' };
    prisma.category.update.mockResolvedValue(updated);
    prisma.product.count.mockResolvedValue(0);
    prisma.category.delete.mockResolvedValue(updated);

    await expect(
      service.update('category-1', { name: 'Minuman Dingin' }),
    ).resolves.toEqual(updated);
    await expect(service.remove('category-1')).resolves.toBeUndefined();
  });
});
