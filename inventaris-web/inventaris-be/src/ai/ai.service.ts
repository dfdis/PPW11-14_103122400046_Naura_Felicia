import {
  BadGatewayException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service.js';
import { AnalyzeInventoryDto } from './dto/analyze-inventory.dto.js';
import { GenerateDescriptionDto } from './dto/generate-description.dto.js';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

interface GroqChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface GroqChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
  };
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async generateProductDescription(dto: GenerateDescriptionDto) {
    const details = [
      `Nama produk: ${dto.name}`,
      dto.categoryName ? `Kategori: ${dto.categoryName}` : null,
      dto.sku ? `SKU: ${dto.sku}` : null,
      typeof dto.price === 'number' && dto.price > 0
        ? `Harga: Rp${dto.price.toLocaleString('id-ID')}`
        : null,
    ]
      .filter((line): line is string => line !== null)
      .join('\n');

    const { content, model } = await this.callGroq([
      {
        role: 'system',
        content:
          'Kamu adalah asisten penulisan katalog toko ritel berbahasa Indonesia. Tulis deskripsi produk yang singkat, informatif, dan menarik dalam 1-2 kalimat (maksimal 220 karakter). Kembalikan hanya teks deskripsi tanpa tanda kutip atau bullet.',
      },
      {
        role: 'user',
        content: `Buatkan deskripsi singkat untuk produk berikut:\n${details}`,
      },
    ]);

    return {
      description: content.trim(),
      model,
    };
  }

  async analyzeInventory(dto: AnalyzeInventoryDto) {
    const [categories, products] = await Promise.all([
      this.prisma.category.findMany({
        include: { _count: { select: { products: true } } },
        orderBy: { name: 'asc' },
      }),
      this.prisma.product.findMany({
        include: { category: { select: { name: true } } },
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        take: 100,
      }),
    ]);

    const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

    const inventoryContext = {
      ringkasan: {
        totalKategori: categories.length,
        totalProduk: products.length,
        jumlahStokMenipis: lowStockProducts.length,
      },
      kategori: categories.map((c) => ({
        nama: c.name,
        jumlahProduk: c._count.products,
      })),
      produk: products.map((p) => ({
        nama: p.name,
        sku: p.sku,
        kategori: p.category.name,
        harga: p.price,
        stok: p.stock,
        batasMinimum: p.minStock,
        status: p.stock <= p.minStock ? 'MENIPIS' : 'AMAN',
      })),
    };

    const userPrompt = dto.question?.trim()
      ? `Data inventaris toko saat ini (JSON):\n${JSON.stringify(inventoryContext)}\n\nPertanyaan pengguna: ${dto.question.trim()}`
      : `Data inventaris toko saat ini (JSON):\n${JSON.stringify(inventoryContext)}\n\nBerikan analisis singkat kondisi inventaris saat ini: (1) ringkasan umum, (2) daftar produk prioritas restock jika ada yang menipis, dan (3) 2-3 saran praktis pengelolaan stok.`;

    const { content, model } = await this.callGroq([
      {
        role: 'system',
        content:
          'Kamu adalah asisten analis inventaris toko berbahasa Indonesia. Jawab secara ringkas, jelas, dan hanya berdasarkan data inventaris yang diberikan. Jangan mengarang produk atau angka yang tidak ada di data.',
      },
      {
        role: 'user',
        content: userPrompt,
      },
    ]);

    return {
      answer: content.trim(),
      model,
      summary: {
        totalCategories: categories.length,
        totalProducts: products.length,
        lowStockCount: lowStockProducts.length,
      },
    };
  }

  private async callGroq(messages: GroqChatMessage[]) {
    const apiKey = this.config.get<string>('GROQ_API_KEY')?.trim();
    if (!apiKey || apiKey === 'gsk_isi_api_key_groq_kamu') {
      throw new ServiceUnavailableException(
        'GROQ_API_KEY belum diisi di file .env backend. Dapatkan API key gratis di https://console.groq.com/keys',
      );
    }

    const model =
      this.config.get<string>('GROQ_MODEL')?.trim() || DEFAULT_GROQ_MODEL;

    let response: Response;
    try {
      response = await fetch(GROQ_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.4,
          max_tokens: 512,
        }),
        signal: AbortSignal.timeout(25_000),
      });
    } catch (error) {
      this.logger.error('Gagal menghubungi Groq API', error);
      throw new BadGatewayException(
        'Tidak dapat terhubung ke layanan Groq API. Periksa koneksi internet atau coba lagi.',
      );
    }

    const data = (await response
      .json()
      .catch(() => ({}))) as GroqChatResponse;

    if (!response.ok) {
      const remoteMessage =
        data.error?.message || `Groq API error (${response.status})`;
      this.logger.warn(`Groq API returned ${response.status}: ${remoteMessage}`);
      throw new BadGatewayException(`Groq API gagal: ${remoteMessage}`);
    }

    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new BadGatewayException('Groq API tidak mengembalikan teks respons');
    }

    return { content, model };
  }
}
