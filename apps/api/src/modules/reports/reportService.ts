import { ReportStatus } from '@prisma/client';
import { prisma } from '../../infrastructure/database/prisma';
import { MOCK_PRODUCTS } from '../../data/mockData';

const MEMORY_REPORTS: any[] = [];

export class ReportService {
  /**
   * Submit report for product listing
   */
  async createReport(reporterId: string, reportedProductId: string, reason: string) {
    try {
      const product = await prisma.product.findUnique({ where: { id: reportedProductId } });
      if (product) {
        const report = await prisma.report.create({
          data: {
            reporterId,
            reportedProductId,
            reason,
            status: ReportStatus.PENDING
          }
        });

        await prisma.aIAnalysis.updateMany({
          where: { productId: product.id },
          data: {
            scamScore: { increment: 20 },
            isFlagged: true
          }
        });

        return report;
      }
    } catch {
      // Fall through to memory fallback if DB unreachable or mock product
    }

    const mockProduct = MOCK_PRODUCTS.find(p => p.id === reportedProductId);
    if (!mockProduct) {
      throw new Error('Reported product listing not found.');
    }

    const fallbackReport = {
      id: `rep-${Date.now()}`,
      reporterId,
      reportedProductId,
      reportedProduct: { id: mockProduct.id, title: mockProduct.title, price: mockProduct.price },
      reason,
      status: ReportStatus.PENDING,
      createdAt: new Date().toISOString()
    };
    MEMORY_REPORTS.unshift(fallbackReport);
    return fallbackReport;
  }

  /**
   * Admin: Get all open reports
   */
  async getReports() {
    try {
      return await prisma.report.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          reporter: { select: { id: true, name: true, email: true } },
          reportedProduct: {
            include: {
              seller: { select: { id: true, name: true, email: true } }
            }
          }
        }
      });
    } catch {
      return MEMORY_REPORTS;
    }
  }

  /**
   * Admin: Action & resolve report
   */
  async resolveReport(reportId: string, action: 'delete_product' | 'dismiss') {
    const report = await prisma.report.findUnique({ where: { id: reportId } });
    if (!report) {
      throw new Error('Report not found.');
    }

    if (action === 'delete_product' && report.reportedProductId) {
      await prisma.product.update({
        where: { id: report.reportedProductId },
        data: { deletedAt: new Date(), status: 'ARCHIVED' }
      });
    }

    return prisma.report.update({
      where: { id: reportId },
      data: {
        status: action === 'delete_product' ? ReportStatus.RESOLVED : ReportStatus.DISMISSED
      }
    });
  }
}

export const reportService = new ReportService();
