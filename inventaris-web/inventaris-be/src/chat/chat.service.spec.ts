import { ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { ChatService } from './chat.service.js';

describe('ChatService', () => {
  let service: ChatService;
  let getConfig: Mock;
  let fetchMock: Mock;
  let prisma: {
    product: { count: Mock; aggregate: Mock; findMany: Mock };
    category: { count: Mock; findMany: Mock };
    $queryRaw: Mock;
  };

  beforeEach(async () => {
    getConfig = vi.fn((key: string) => {
      if (key === 'GEMINI_API_KEY') return 'test-api-key';
      return undefined;
    });
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    prisma = {
      product: {
        count: vi.fn().mockResolvedValue(3),
        aggregate: vi.fn().mockResolvedValue({ _sum: { stock: 42 } }),
        findMany: vi.fn().mockResolvedValue([
          {
            name: 'Teh Hijau',
            sku: 'TEH-001',
            price: 5000,
            stock: 7,
            minStock: 5,
            category: { name: 'Minuman' },
          },
        ]),
      },
      category: {
        count: vi.fn().mockResolvedValue(1),
        findMany: vi
          .fn()
          .mockResolvedValue([{ name: 'Minuman', _count: { products: 3 } }]),
      },
      $queryRaw: vi
        .fn()
        .mockResolvedValueOnce([{ count: 1 }])
        .mockResolvedValueOnce([{ count: 0 }]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        { provide: ConfigService, useValue: { get: getConfig } },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(ChatService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('menyertakan snapshot inventaris database saat menjawab melalui Gemini', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          { content: { parts: [{ text: 'Gunakan tombol Tambah.' }] } },
        ],
      }),
    });

    await expect(
      service.reply([
        { role: 'assistant', content: 'Halo.' },
        { role: 'user', content: 'Berapa stok produk Teh Hijau?' },
      ]),
    ).resolves.toEqual({ reply: 'Gunakan tombol Tambah.' });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/models/gemini-2.5-flash:generateContent'),
      expect.objectContaining({
        headers: expect.objectContaining({ 'x-goog-api-key': 'test-api-key' }),
        body: expect.stringContaining('"role":"model"'),
      }),
    );
    const requestBody = JSON.parse(
      fetchMock.mock.calls[0][1].body as string,
    ) as {
      systemInstruction: { parts: Array<{ text: string }> };
    };
    expect(requestBody.systemInstruction.parts[0].text).toContain('"stock":7');
    expect(requestBody.systemInstruction.parts[0].text).toContain(
      '"totalUnitsInStock":42',
    );
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          OR: expect.arrayContaining([
            { name: { contains: 'teh', mode: 'insensitive' } },
          ]),
        }),
        take: 30,
      }),
    );
  });

  it('mengambil produk dengan stok menipis ketika ditanya stok menipis', async () => {
    prisma.$queryRaw
      .mockReset()
      .mockResolvedValueOnce([{ count: 1 }])
      .mockResolvedValueOnce([{ count: 0 }])
      .mockResolvedValueOnce([
        {
          name: 'Teh Hijau',
          sku: 'TEH-001',
          stock: 3,
          minStock: 5,
          category: 'Minuman',
        },
      ]);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'Teh Hijau menipis.' }] } }],
      }),
    });

    await service.reply([
      { role: 'user', content: 'Produk apa yang menipis?' },
    ]);

    const requestBody = JSON.parse(
      fetchMock.mock.calls[0][1].body as string,
    ) as {
      systemInstruction: { parts: Array<{ text: string }> };
    };
    expect(requestBody.systemInstruction.parts[0].text).toContain(
      '"lowStockProducts"',
    );
    expect(requestBody.systemInstruction.parts[0].text).toContain('"stock":3');
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(3);
  });

  it('menyampaikan konfigurasi kunci API yang hilang dengan jelas', async () => {
    getConfig.mockReturnValue(undefined);

    await expect(
      service.reply([{ role: 'user', content: 'Bagaimana menambah produk?' }]),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.product.count).not.toHaveBeenCalled();
  });

  it('menolak riwayat yang tidak berakhir dengan pesan pengguna', async () => {
    await expect(
      service.reply([{ role: 'assistant', content: 'Jawaban lama.' }]),
    ).rejects.toThrow('Pesan terakhir harus berasal dari pengguna');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(prisma.product.count).not.toHaveBeenCalled();
  });
});
