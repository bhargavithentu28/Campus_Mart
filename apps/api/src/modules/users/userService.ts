import { prisma } from '../../infrastructure/database/prisma';
import { mockUsers } from '../../config/mockStore';

export interface UpdateUserProfileInput {
  name?: string;
  avatar?: string;
  departmentId?: string;
  year?: number;
  branch?: string;
  bio?: string;
}

export class UserService {
  /**
   * Get user's own profile with full details
   */
  async getMyProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        college: true,
        department: true,
        _count: {
          select: {
            products: true,
            wishlists: true,
            reviewsReceived: true
          }
        }
      }
    });

    if (!user) {
      throw new Error('User profile not found.');
    }

    // Omit sensitive password hashes or token arrays
    const { passwordHash, googleId, trustedDevices, ...safeProfile } = user;
    return safeProfile;
  }

  /**
   * Update user's own profile (protected against modifying role/reputation/college)
   */
  async updateMyProfile(userId: string, data: UpdateUserProfileInput) {
    if (userId.startsWith('usr-')) {
      return {
        id: userId,
        name: data.name || 'Campus Student',
        avatar: data.avatar,
        year: data.year,
        branch: data.branch,
        bio: data.bio
      };
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new Error('User profile not found.');
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: data.name ?? user.name,
        avatar: data.avatar ?? user.avatar,
        departmentId: data.departmentId ?? user.departmentId,
        year: data.year ?? user.year,
        branch: data.branch ?? user.branch,
        bio: data.bio ?? user.bio
      },
      include: {
        college: true,
        department: true
      }
    });

    const { passwordHash, googleId, trustedDevices, ...safeProfile } = updatedUser;
    return safeProfile;
  }

  /**
   * Get public student profile by ID
   */
  async getPublicProfile(targetUserId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: targetUserId },
        select: {
          id: true,
          name: true,
          avatar: true,
          role: true,
          year: true,
          branch: true,
          bio: true,
          badges: true,
          isVerified: true,
          createdAt: true,
          college: {
            select: { id: true, name: true, code: true, logo: true }
          },
          department: {
            select: { id: true, name: true, code: true }
          },
          _count: {
            select: {
              products: true,
              reviewsReceived: true
            }
          }
        }
      });

      if (user) {
        return user;
      }
    } catch {
      // Fall through to demo mock user lookup when DB is unavailable or DEMO_MODE=true
    }

    const mockUser = mockUsers.find((u) => u._id === targetUserId);
    if (mockUser) {
      return {
        id: mockUser._id,
        name: mockUser.name,
        avatar: mockUser.avatar,
        role: mockUser.isAdmin ? 'SUPER_ADMIN' : 'STUDENT',
        year: mockUser.year,
        branch: mockUser.branch,
        badges: mockUser.badges,
        isVerified: mockUser.isVerified,
        createdAt: mockUser.joinedDate,
        college: { id: 'college-coep', name: 'College of Engineering Pune', code: 'COEP', logo: null },
        department: { id: 'dept-comp', name: mockUser.department, code: 'COMP' },
        _count: { products: 0, reviewsReceived: mockUser.ratings.length }
      };
    }

    throw new Error('User profile not found.');
  }
}

export const userService = new UserService();
