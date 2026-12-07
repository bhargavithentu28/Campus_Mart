import { prisma } from '../../infrastructure/database/prisma';
import { MOCK_CATEGORIES } from '../../data/mockData';

export class CategoryService {
  /**
   * Get all active categories with product counts & database fallback
   */
  async getCategories() {
    try {
      const categories = await prisma.category.findMany({
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: { products: true }
          }
        }
      });
      if (categories && categories.length > 0) {
        return categories;
      }
    } catch (err) {
      console.warn('⚠️ Category database query fallback:', (err as Error).message);
    }

    return MOCK_CATEGORIES;
  }

  /**
   * Admin: Add a new category
   */
  async createCategory(name: string, slug: string, icon?: string, description?: string) {
    const slugFormatted = slug.toLowerCase().trim().replace(/\s+/g, '-');
    
    try {
      const existing = await prisma.category.findUnique({
        where: { slug: slugFormatted }
      });

      if (existing) {
        throw new Error(`Category with slug '${slugFormatted}' already exists.`);
      }

      return await prisma.category.create({
        data: {
          name,
          slug: slugFormatted,
          icon,
          description
        }
      });
    } catch {
      const newCat = {
        id: `cat-${Date.now()}`,
        name,
        slug: slugFormatted,
        icon: icon || 'Tag',
        description: description || 'User-suggested custom category',
        _count: { products: 0 }
      };
      MOCK_CATEGORIES.push(newCat);
      return newCat;
    }
  }
}

export const categoryService = new CategoryService();
