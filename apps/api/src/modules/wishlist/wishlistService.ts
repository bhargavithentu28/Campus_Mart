import { prisma } from '../../infrastructure/database/prisma';
import { MOCK_PRODUCTS } from '../../data/mockData';

const MEMORY_WISHLISTS = new Map<string, Set<string>>();

export class WishlistService {
  /**
   * Toggle product in user's wishlist (adds if missing, removes if present)
   */
  async toggleWishlist(userId: string, productId: string) {
    try {
      const product = await prisma.product.findUnique({ where: { id: productId } });
      if (product && !product.deletedAt) {
        const existing = await prisma.wishlist.findUnique({
          where: {
            userId_productId: { userId, productId }
          }
        });

        if (existing) {
          await prisma.$transaction([
            prisma.wishlist.delete({ where: { id: existing.id } }),
            prisma.product.update({
              where: { id: productId },
              data: { likesCount: { decrement: 1 } }
            })
          ]);

          return { wishlisted: false, message: 'Removed from wishlist.' };
        } else {
          await prisma.$transaction([
            prisma.wishlist.create({
              data: { userId, productId }
            }),
            prisma.product.update({
              where: { id: productId },
              data: { likesCount: { increment: 1 } }
            })
          ]);

          return { wishlisted: true, message: 'Saved to wishlist.' };
        }
      }
    } catch {
      // Fall through to memory fallback if DB unreachable or mock ID
    }

    const mockMatch = MOCK_PRODUCTS.find(p => p.id === productId);
    if (!mockMatch) {
      throw new Error('Product not found.');
    }

    const userSet = MEMORY_WISHLISTS.get(userId) || new Set<string>();
    if (userSet.has(productId)) {
      userSet.delete(productId);
      MEMORY_WISHLISTS.set(userId, userSet);
      return { wishlisted: false, message: 'Removed from wishlist.' };
    } else {
      userSet.add(productId);
      MEMORY_WISHLISTS.set(userId, userSet);
      return { wishlisted: true, message: 'Saved to wishlist.' };
    }
  }

  /**
   * Get user's wishlisted products
   */
  async getMyWishlist(userId: string) {
    try {
      const items = await prisma.wishlist.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            include: {
              images: { where: { isPrimary: true }, take: 1 },
              seller: { select: { id: true, name: true, avatar: true, isVerified: true } },
              category: { select: { name: true, slug: true } }
            }
          }
        }
      });

      const dbProducts = items.map(item => item.product).filter(p => p && !p.deletedAt);
      if (dbProducts.length > 0) return dbProducts;
    } catch {
      // Fallback to memory wishlist
    }

    const userSet = MEMORY_WISHLISTS.get(userId) || new Set<string>();
    return MOCK_PRODUCTS.filter(p => userSet.has(p.id));
  }
}

export const wishlistService = new WishlistService();
