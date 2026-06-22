import { prisma } from '../../lib/prisma';
import { logger } from '../../lib/logger';
import { ORDER_STATUSES } from '../../config/constants';

export const analyticsService = {
  /** Record an analytics event. Failures are swallowed (never break a flow). */
  async track(type: string, userId?: string | null, metadata?: Record<string, unknown>) {
    try {
      await prisma.analyticsEvent.create({
        data: {
          type,
          userId: userId ?? null,
          metadata: metadata ? JSON.stringify(metadata) : null,
        },
      });
    } catch (err) {
      logger.warn('Failed to record analytics event', { type, error: (err as Error).message });
    }
  },

  /** Aggregated dashboard metrics for the admin overview. */
  async dashboardSummary() {
    const [
      totalCustomers,
      totalProducts,
      totalOrders,
      revenueAgg,
      pendingReviews,
      lowStock,
      recentOrders,
      statusCountsRaw,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] } },
      }),
      prisma.review.count({ where: { status: 'PENDING' } }),
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: { stock: 'asc' },
        take: 6,
        select: { id: true, name: true, slug: true, stock: true, lowStockAlert: true },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { user: { select: { firstName: true, lastName: true, email: true } } },
      }),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const s of ORDER_STATUSES) statusCounts[s] = 0;
    for (const row of statusCountsRaw) statusCounts[row.status] = row._count._all;

    // Revenue for the last 14 days (for a simple chart)
    const orders = await prisma.order.findMany({
      where: {
        status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
      },
      select: { total: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    const byDay = new Map<string, number>();
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + o.total);
    }
    const salesSeries = Array.from(byDay.entries())
      .slice(-14)
      .map(([date, total]) => ({ date, total }));

    return {
      totalCustomers,
      totalProducts,
      totalOrders,
      totalRevenue: revenueAgg._sum.total ?? 0,
      pendingReviews,
      lowStock: lowStock.filter((p) => p.stock <= p.lowStockAlert),
      recentOrders,
      statusCounts,
      salesSeries,
    };
  },
};
