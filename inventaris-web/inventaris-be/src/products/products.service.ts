import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { handlePrismaError } from '../common/prisma-error.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { QueryProductDto } from './dto/query-product.dto.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryProductDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    if (query.lowStock) {
      const conditions = [Prisma.sql`p."stock" <= p."minStock"`];
      if (query.categoryId) {
        conditions.push(Prisma.sql`p."categoryId" = ${query.categoryId}`);
      }
      if (query.search) {
        conditions.push(Prisma.sql`p."name" ILIKE ${`%${query.search}%`}`);
      }

      return this.prisma.$queryRaw<
        Array<{
          id: string;
          name: string;
          sku: string;
          description: string | null;
          price: number;
          stock: number;
          minStock: number;
          categoryId: string;
          createdAt: Date;
          updatedAt: Date;
          category: {
            id: string;
            name: string;
            createdAt: Date;
            updatedAt: Date;
          };
        }>
      >(Prisma.sql`
        SELECT p."id", p."name", p."sku", p."description", p."price",
               p."stock", p."minStock", p."categoryId", p."createdAt", p."updatedAt",
               jsonb_build_object(
                 'id', c."id",
                 'name', c."name",
                 'createdAt', c."createdAt",
                 'updatedAt', c."updatedAt"
               ) AS "category"
        FROM "products" p
        JOIN "categories" c ON c."id" = p."categoryId"
        WHERE ${Prisma.join(conditions, ' AND ')}
        ORDER BY p."createdAt" DESC
        LIMIT ${limit} OFFSET ${skip}
      `);
    }

    const products = await this.prisma.product.findMany({
      where: {
        categoryId: query.categoryId,
        name: query.search
          ? { contains: query.search, mode: 'insensitive' }
          : undefined,
      },
      include: { category: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    });
    return products;
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!product) {
      throw new NotFoundException(`Produk dengan id ${id} tidak ditemukan`);
    }
    return product;
  }

  async create(dto: CreateProductDto) {
    try {
      return await this.prisma.product.create({
        data: dto,
        include: { category: true },
      });
    } catch (e) {
      handlePrismaError(e, 'Produk');
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    try {
      return await this.prisma.product.update({
        where: { id },
        data: dto,
        include: { category: true },
      });
    } catch (e) {
      handlePrismaError(e, 'Produk');
    }
  }

  async remove(id: string) {
    try {
      await this.prisma.product.delete({ where: { id } });
    } catch (e) {
      handlePrismaError(e, 'Produk');
    }
  }
}
