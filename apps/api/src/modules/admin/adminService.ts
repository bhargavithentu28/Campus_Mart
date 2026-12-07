import { prisma } from '../../infrastructure/database/prisma';
import { MOCK_PRODUCTS } from '../../data/mockData';
import { mockUsers, mockReports } from '../../config/mockStore';

const MEMORY_FLAGS = [
  { key: 'AI_PRICE_SUGGESTIONS', enabled: true, description: 'Gemini AI pricing prediction' },
  { key: 'AI_SEARCH', enabled: true, description: 'Natural language search interpretation' },
  { key: 'CAMPUS_HEATMAP', enabled: true, description: 'Anonymized trade activity heatmap' }
];

export class AdminService {
  /**
   * Log administrative action for security auditing
   */
  private async logAction(adminId: string, action: string, target?: string, details?: any) {
    return prisma.adminLog.create({
      data: {
        adminId,
        action,
        target,
        details: details ? JSON.parse(JSON.stringify(details)) : undefined
      }
    }).catch(() => {});
  }

  /**
   * Get platform overview metrics
   */
  async getOverviewStats(adminUser: any) {
    const isCollegeAdmin = adminUser.role === 'COLLEGE_ADMIN';
    const collegeId = isCollegeAdmin ? adminUser.collegeId : undefined;

    try {
      const [totalUsers, totalProducts, activeListings, pendingReports, totalTransactions, categories] =
        await Promise.all([
          prisma.user.count({ where: collegeId ? { collegeId } : undefined }),
          prisma.product.count({ where: collegeId ? { collegeId } : undefined }),
          prisma.product.count({
            where: {
              status: 'ACTIVE',
              ...(collegeId ? { collegeId } : {})
            }
          }),
          prisma.report.count({ where: { status: 'PENDING' } }),
          prisma.product.count({
            where: {
              status: { in: ['SOLD', 'RENTED', 'BORROWED', 'EXCHANGED', 'DONATED'] },
              ...(collegeId ? { collegeId } : {})
            }
          }),
          prisma.product.groupBy({
            by: ['categorySlug'],
            _count: { id: true },
            where: collegeId ? { collegeId } : undefined
          })
        ]);

      return {
        totalUsers,
        totalProducts,
        activeListings,
        pendingReports,
        totalTransactions,
        categoryDistribution: categories.map(c => ({ name: c.categorySlug, count: c._count.id }))
      };
    } catch {
      const counts = MOCK_PRODUCTS.reduce<Record<string, number>>((acc, p) => {
        acc[p.categorySlug] = (acc[p.categorySlug] || 0) + 1;
        return acc;
      }, {});
      return {
        totalUsers: mockUsers.length,
        totalProducts: MOCK_PRODUCTS.length,
        activeListings: MOCK_PRODUCTS.length,
        pendingReports: mockReports.length,
        totalTransactions: 12,
        categoryDistribution: Object.entries(counts).map(([name, count]) => ({ name, count }))
      };
    }
  }

  /**
   * Get moderation report queue
   */
  async getReportsQueue(adminUser: any, status = 'PENDING') {
    try {
      return await prisma.report.findMany({
        where: status !== 'ALL' ? { status: status as any } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: { select: { id: true, name: true, email: true, avatar: true } },
          reportedProduct: {
            select: {
              id: true,
              title: true,
              price: true,
              seller: { select: { id: true, name: true, email: true } }
            }
          }
        }
      });
    } catch {
      return mockReports.map(r => ({
        id: r._id,
        reason: r.reason,
        status: r.status.toUpperCase(),
        createdAt: r.createdAt,
        reporter: { id: r.reporter, name: 'Campus Student' },
        reportedProduct: { id: r.reportedProduct, title: 'Engineering Mechanics Kit' }
      }));
    }
  }

  /**
   * Resolve or dismiss moderation report
   */
  async resolveReport(adminUser: any, reportId: string, action: string, notes?: string) {
    const report = await prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new Error('Report not found.');

    const newStatus = action === 'dismiss' ? 'DISMISSED' : 'RESOLVED';

    await prisma.report.update({
      where: { id: reportId },
      data: { status: newStatus as any }
    });

    if (action === 'remove_listing' && report.reportedProductId) {
      await prisma.product.update({
        where: { id: report.reportedProductId },
        data: { status: 'REJECTED' }
      });
    }

    await this.logAction(adminUser.id, `REPORT_${action.toUpperCase()}`, reportId, { notes, action });

    return { success: true, message: `Report processed. Action: ${action}` };
  }

  /**
   * Get users list for administration
   */
  async getUsersList(adminUser: any, search?: string) {
    const isCollegeAdmin = adminUser.role === 'COLLEGE_ADMIN';
    const collegeId = isCollegeAdmin ? adminUser.collegeId : undefined;

    try {
      const users = await prisma.user.findMany({
        where: {
          ...(collegeId ? { collegeId } : {}),
          ...(search ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } }
            ]
          } : {})
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          badges: true,
          isVerified: true,
          createdAt: true,
          deletedAt: true,
          college: { select: { name: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 50
      });

      return users.map(u => ({
        ...u,
        isSuspended: Boolean(u.deletedAt)
      }));
    } catch {
      return mockUsers
        .filter(u => !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
        .map(u => ({
          id: u._id,
          name: u.name,
          email: u.email,
          role: u.isAdmin ? 'SUPER_ADMIN' : 'STUDENT',
          badges: u.badges,
          isVerified: u.isVerified,
          createdAt: u.joinedDate,
          isSuspended: false,
          college: { name: 'College of Engineering Pune' }
        }));
    }
  }

  /**
   * Toggle student suspension
   */
  async toggleUserSuspension(adminUser: any, targetUserId: string, suspend: boolean, reason?: string) {
    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser) throw new Error('Student user not found.');

    if (targetUser.role === 'SUPER_ADMIN') {
      throw new Error('Super Admin accounts cannot be suspended.');
    }

    const updatedUser = await prisma.user.update({
      where: { id: targetUserId },
      data: { deletedAt: suspend ? new Date() : null }
    });

    await this.logAction(
      adminUser.id,
      suspend ? 'USER_SUSPENDED' : 'USER_UNSUSPENDED',
      targetUserId,
      { reason }
    );

    return {
      ...updatedUser,
      isSuspended: Boolean(updatedUser.deletedAt)
    };
  }

  /**
   * Get append-only audit logs
   */
  async getAuditLogs(adminUser: any) {
    try {
      return await prisma.adminLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          admin: { select: { id: true, name: true, email: true, role: true } }
        }
      });
    } catch {
      return [];
    }
  }

  /**
   * Get feature flags
   */
  async getFeatureFlags() {
    try {
      const flags = await prisma.featureFlag.findMany({ orderBy: { key: 'asc' } });
      if (flags.length > 0) return flags;
    } catch {
      // Fallback to default flags
    }
    return MEMORY_FLAGS;
  }

  /**
   * Toggle feature flag state
   */
  async toggleFeatureFlag(adminUser: any, key: string, enabled: boolean) {
    try {
      const flag = await prisma.featureFlag.upsert({
        where: { key },
        update: { enabled },
        create: { key, enabled, description: `Feature flag for ${key}` }
      });

      await this.logAction(adminUser.id, 'FEATURE_FLAG_TOGGLED', key, { enabled });

      return flag;
    } catch {
      const existing = MEMORY_FLAGS.find(f => f.key === key);
      if (existing) {
        existing.enabled = enabled;
        return existing;
      }
      const created = { key, enabled, description: `Feature flag for ${key}` };
      MEMORY_FLAGS.push(created);
      return created;
    }
  }
}

export const adminService = new AdminService();
