import { prisma } from '../../infrastructure/database/prisma';
import { mockNotifications } from '../../config/mockStore';

const MEMORY_READ_IDS = new Set<string>();

export class NotificationService {
  /**
   * Get user's notifications sorted by newest first
   */
  async getUserNotifications(recipientId: string) {
    try {
      const [notifications, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where: { recipientId },
          orderBy: { createdAt: 'desc' },
          take: 30
        }),
        prisma.notification.count({
          where: { recipientId, isRead: false }
        })
      ]);

      return { notifications, unreadCount };
    } catch {
      const notifications = mockNotifications.map((n) => ({
        id: n._id,
        recipientId,
        type: n.type.toUpperCase(),
        title: n.title,
        body: n.body,
        referenceId: n.referenceId,
        isRead: n.isRead || MEMORY_READ_IDS.has(n._id),
        createdAt: n.createdAt
      }));
      const unreadCount = notifications.filter((n) => !n.isRead).length;
      return { notifications, unreadCount };
    }
  }

  /**
   * Mark single notification as read
   */
  async markAsRead(notificationId: string, recipientId: string) {
    try {
      return await prisma.notification.updateMany({
        where: { id: notificationId, recipientId },
        data: { isRead: true }
      });
    } catch {
      MEMORY_READ_IDS.add(notificationId);
      return { count: 1 };
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(recipientId: string) {
    try {
      return await prisma.notification.updateMany({
        where: { recipientId, isRead: false },
        data: { isRead: true }
      });
    } catch {
      mockNotifications.forEach((n) => MEMORY_READ_IDS.add(n._id));
      return { count: mockNotifications.length };
    }
  }
}

export const notificationService = new NotificationService();
