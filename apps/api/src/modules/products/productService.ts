import { TransactionType, ProductStatus, ProductCondition, Prisma } from '@prisma/client';
import { prisma } from '../../infrastructure/database/prisma';
import { moderateListing, predictPrice } from '../../services/gemini';
import { MOCK_PRODUCTS } from '../../data/mockData';

export interface QueryProductsFilter {
  search?: string;
  category?: string;
  condition?: ProductCondition;
  transactionType?: TransactionType;
  minPrice?: number;
  maxPrice?: number;
  collegeId?: string;
  departmentId?: string;
  status?: ProductStatus;
  sort?: 'latest' | 'price_asc' | 'price_desc' | 'popular';
  page?: number;
  limit?: number;
}

export interface CreateProductData {
  title: string;
  description: string;
  price: number;
  rentalPrice?: number;
  condition: ProductCondition;
  categorySlug: string;
  transactionType?: TransactionType;
  images: string[];
  pickupLocation: string;
  pickupTime?: string;
  isNegotiable?: boolean;
  departmentId?: string;
  tags?: string[];
}

// Memory cache for newly posted items when DB is offline
const dynamicCreatedProducts: any[] = [];

export class ProductService {
  /**
   * Fetch paginated marketplace products with multi-filter support & database fallback
   */
  async getProducts(filters: QueryProductsFilter) {
    const page = Math.max(1, filters.page || 1);
    const limit = Math.min(50, Math.max(1, filters.limit || 12));
    const skip = (page - 1) * limit;

    try {
      const where: Prisma.ProductWhereInput = {
        deletedAt: null,
        status: filters.status || ProductStatus.ACTIVE
      };

      if (filters.collegeId) {
        where.collegeId = filters.collegeId;
      }

      if (filters.category) {
        where.categorySlug = filters.category.toLowerCase();
      }

      if (filters.condition) {
        where.condition = filters.condition;
      }

      if (filters.transactionType) {
        where.transactionType = filters.transactionType;
      }

      if (filters.departmentId) {
        where.departmentId = filters.departmentId;
      }

      if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
        where.price = {};
        if (filters.minPrice !== undefined) where.price.gte = filters.minPrice;
        if (filters.maxPrice !== undefined) where.price.lte = filters.maxPrice;
      }

      if (filters.search) {
        where.OR = [
          { title: { contains: filters.search, mode: 'insensitive' } },
          { description: { contains: filters.search, mode: 'insensitive' } },
          { tags: { has: filters.search.toLowerCase() } }
        ];
      }

      let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' };
      if (filters.sort === 'price_asc') {
        orderBy = { price: 'asc' };
      } else if (filters.sort === 'price_desc') {
        orderBy = { price: 'desc' };
      } else if (filters.sort === 'popular') {
        orderBy = { viewsCount: 'desc' };
      }

      const [products, totalCount] = await Promise.all([
        prisma.product.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: {
            images: {
              where: { isPrimary: true },
              take: 1
            },
            seller: {
              select: {
                id: true,
                name: true,
                avatar: true,
                badges: true,
                isVerified: true
              }
            },
            college: {
              select: { id: true, name: true, code: true }
            },
            category: {
              select: { name: true, slug: true, icon: true }
            },
            aiAnalysis: {
              select: { scamScore: true, isFlagged: true }
            }
          }
        }),
        prisma.product.count({ where })
      ]);

      if (products && products.length > 0) {
        return {
          products,
          pagination: {
            total: totalCount,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(totalCount / limit))
          }
        };
      }

      // If DB has products at all, return the empty filtered page rather than overriding with mocks
      const anyDbProducts = await prisma.product.count({ where: { deletedAt: null } });
      if (anyDbProducts > 0) {
        return {
          products: [],
          pagination: {
            total: 0,
            page,
            limit,
            totalPages: 1
          }
        };
      }
    } catch (err) {
      console.warn('⚠️ Database query fallback triggered in getProducts:', (err as Error).message);
    }

    // Fallback Mock Filtering engine (guarantees sample products load when DB is offline/unseeded)
    let allMock = [...dynamicCreatedProducts, ...MOCK_PRODUCTS].filter(p => !p.deletedAt);

    if (filters.category) {
      const catSlug = filters.category.toLowerCase();
      allMock = allMock.filter(p => p.categorySlug.toLowerCase() === catSlug);
    }

    if (filters.condition) {
      allMock = allMock.filter(p => p.condition === filters.condition);
    }

    if (filters.transactionType) {
      allMock = allMock.filter(p => p.transactionType === filters.transactionType);
    }

    if (filters.minPrice !== undefined) {
      allMock = allMock.filter(p => p.price >= filters.minPrice!);
    }

    if (filters.maxPrice !== undefined) {
      allMock = allMock.filter(p => p.price <= filters.maxPrice!);
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      allMock = allMock.filter(p =>
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.tags && p.tags.some((t: string) => t.toLowerCase().includes(q)))
      );
    }

    if (filters.sort === 'price_asc') {
      allMock.sort((a, b) => a.price - b.price);
    } else if (filters.sort === 'price_desc') {
      allMock.sort((a, b) => b.price - a.price);
    } else if (filters.sort === 'popular') {
      allMock.sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0));
    }

    const totalCount = allMock.length;
    const paginated = allMock.slice(skip, skip + limit);

    return {
      products: paginated,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(totalCount / limit))
      }
    };
  }

  /**
   * Get single product listing by ID
   */
  async getProductById(productId: string) {
    try {
      const product = await prisma.product.update({
        where: { id: productId },
        data: { viewsCount: { increment: 1 } },
        include: {
          images: true,
          seller: true,
          college: true,
          department: true,
          category: true,
          aiAnalysis: true
        }
      });
      if (product) return product;
    } catch {
      // Fallback lookup
    }

    const found = [...dynamicCreatedProducts, ...MOCK_PRODUCTS].find(p => p.id === productId);
    if (found) return found;

    throw new Error('Product not found.');
  }

  /**
   * Create new marketplace listing
   */
  async createProduct(sellerId: string, collegeId: string, data: CreateProductData) {
    const moderation = await moderateListing(data.title, data.description, data.price, data.categorySlug);
    const pricingPrediction = await predictPrice(data.title, data.categorySlug, data.condition, data.price);

    try {
      const product = await prisma.product.create({
        data: {
          title: data.title,
          description: data.description,
          price: data.price,
          rentalPrice: data.rentalPrice,
          condition: data.condition,
          categorySlug: data.categorySlug.toLowerCase(),
          sellerId,
          collegeId,
          departmentId: data.departmentId,
          pickupLocation: data.pickupLocation,
          pickupTime: data.pickupTime,
          isNegotiable: data.isNegotiable ?? false,
          transactionType: data.transactionType ?? TransactionType.SELL,
          status: moderation.isFlagged ? ProductStatus.PENDING_REVIEW : ProductStatus.ACTIVE,
          tags: data.tags || [],
          images: {
            create: data.images.map((url, idx) => ({
              url,
              isPrimary: idx === 0
            }))
          },
          aiAnalysis: {
            create: {
              recommendedPrice: pricingPrediction.recommendedPrice,
              quickSalePrice: pricingPrediction.quickSalePrice,
              marketPrice: pricingPrediction.marketPrice,
              scamScore: moderation.scamScore,
              aiSummary: pricingPrediction.explanation,
              isFlagged: moderation.isFlagged
            }
          }
        },
        include: { images: true, seller: true, aiAnalysis: true }
      });
      return product;
    } catch (err) {
      console.warn('⚠️ Database create failed, using dynamic memory insertion:', (err as Error).message);
      const mockNewProduct = {
        id: `custom-prod-${Date.now()}`,
        title: data.title,
        description: data.description,
        price: data.price,
        rentalPrice: data.rentalPrice,
        condition: data.condition,
        categorySlug: data.categorySlug.toLowerCase(),
        category: { name: data.categorySlug, slug: data.categorySlug.toLowerCase() },
        sellerId,
        seller: { id: sellerId, name: 'Student Seller', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150', isVerified: true },
        college: { id: collegeId, name: 'Campus University', code: 'CAMPUS' },
        pickupLocation: data.pickupLocation,
        pickupTime: data.pickupTime || 'Flexible',
        isNegotiable: data.isNegotiable ?? false,
        transactionType: data.transactionType || 'BUY',
        status: moderation.isFlagged ? 'PENDING_REVIEW' : 'ACTIVE',
        viewsCount: 1,
        likesCount: 0,
        tags: data.tags || [],
        images: data.images.map((url, idx) => ({ id: `img-${Date.now()}-${idx}`, url, isPrimary: idx === 0 })),
        createdAt: new Date().toISOString(),
        aiAnalysis: { scamScore: moderation.scamScore, isFlagged: moderation.isFlagged }
      };

      dynamicCreatedProducts.unshift(mockNewProduct);
      return mockNewProduct;
    }
  }

  async updateProduct(productId: string, userId: string, isAdmin: boolean, data: Partial<CreateProductData>) {
    const existing = await this.getProductById(productId);
    if (!existing) {
      throw new Error('Product not found.');
    }
    const sellerId = existing.sellerId || (existing.seller && existing.seller.id);
    if (!isAdmin && sellerId && sellerId !== userId) {
      throw new Error('Not authorized to modify this product listing.');
    }

    try {
      const updated = await prisma.product.update({
        where: { id: productId },
        data: {
          ...(data.title && { title: data.title }),
          ...(data.description && { description: data.description }),
          ...(data.price !== undefined && { price: data.price }),
          ...(data.rentalPrice !== undefined && { rentalPrice: data.rentalPrice }),
          ...(data.condition && { condition: data.condition }),
          ...(data.pickupLocation && { pickupLocation: data.pickupLocation }),
          ...(data.pickupTime && { pickupTime: data.pickupTime }),
          ...(data.isNegotiable !== undefined && { isNegotiable: data.isNegotiable })
        },
        include: { images: true, seller: true, aiAnalysis: true }
      });
      return updated;
    } catch {
      Object.assign(existing, data);
      return existing;
    }
  }

  async changeStatus(productId: string, userId: string, isAdmin: boolean, targetStatus: ProductStatus) {
    const existing = await this.getProductById(productId);
    if (!existing) {
      throw new Error('Product not found.');
    }
    const sellerId = existing.sellerId || (existing.seller && existing.seller.id);
    if (!isAdmin && sellerId && sellerId !== userId) {
      throw new Error('Not authorized to modify this product status.');
    }

    try {
      const updated = await prisma.product.update({
        where: { id: productId },
        data: { status: targetStatus }
      });
      return updated;
    } catch {
      existing.status = targetStatus;
      return existing;
    }
  }

  async deleteProduct(productId: string, userId: string, isAdmin: boolean) {
    const existing = await this.getProductById(productId);
    if (!existing) {
      throw new Error('Product not found.');
    }
    const sellerId = existing.sellerId || (existing.seller && existing.seller.id);
    if (!isAdmin && sellerId && sellerId !== userId) {
      throw new Error('Not authorized to delete this product listing.');
    }

    try {
      const updated = await prisma.product.update({
        where: { id: productId },
        data: { deletedAt: new Date() }
      });
      return updated;
    } catch {
      existing.deletedAt = new Date();
      return existing;
    }
  }

  async getProductsBySeller(sellerId: string) {
    try {
      const dbProducts = await prisma.product.findMany({
        where: { sellerId, deletedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { images: true, category: true, college: true }
      });
      if (dbProducts.length > 0) return dbProducts;
    } catch {
      // Fallback to in-memory listings
    }
    return [...dynamicCreatedProducts, ...MOCK_PRODUCTS].filter(p => p.sellerId === sellerId && !p.deletedAt);
  }
}

export const productService = new ProductService();
