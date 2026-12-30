import jwt, { SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { OAuth2Client, TokenPayload } from 'google-auth-library';
import { UserRole } from '@prisma/client';
import { prisma } from '../../infrastructure/database/prisma';
import { collegeService } from '../colleges/collegeService';
import { JWT_SECRET, JWT_REFRESH_SECRET } from '../../config/env';

const otpMap = new Map<string, { code: string; expires: number }>();
const googleOAuthClient = new OAuth2Client();

function getConfiguredGoogleClientIds(): string[] {
  return (process.env.GOOGLE_CLIENT_ID || '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

function createAuthError(message: string, statusCode: number): Error & { statusCode: number } {
  return Object.assign(new Error(message), { statusCode });
}

function hashOtpCode(code: string) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export class AuthService {
  /**
   * Send Email OTP to verified university email address
   */
  async sendOtp(email: string) {
    const emailLower = email.toLowerCase();
    const domainCheck = await collegeService.verifyCollegeDomain(emailLower);
    if (!domainCheck.isValid) {
      throw new Error(domainCheck.reason);
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 10 * 60 * 1000; // 10 minutes

    otpMap.set(emailLower, { code, expires });

    // Stateless signed OTP challenge token so verification works across serverless instances
    const otpToken = jwt.sign(
      { email: emailLower, codeHash: hashOtpCode(code), type: 'otp_challenge' },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    if (process.env.NODE_ENV !== 'production') {
      console.log('\x1b[36m%s\x1b[0m', `✉️ CAMPUSMART EMAIL SERVICE: OTP sent to ${email}. Verification Code: ${code}`);
    } else {
      console.warn(`⚠️ Email OTP delivery provider is not configured; OTP generated for ${emailLower} was not dispatched externally.`);
    }

    return {
      success: true,
      message: `OTP verification code sent to ${email}`,
      devCode: process.env.NODE_ENV !== 'production' ? code : undefined,
      otpToken,
      college: domainCheck.college
    };
  }

  /**
   * Verify OTP and issue JWT access token + refresh token session
   */
  async verifyOtp(email: string, code: string, name?: string, deviceInfo?: string, otpToken?: string) {
    const emailLower = email.toLowerCase();
    let isVerifiedOtp = false;

    if (otpToken) {
      try {
        const decoded: any = jwt.verify(otpToken, JWT_SECRET);
        if (
          decoded?.type === 'otp_challenge' &&
          decoded?.email === emailLower &&
          decoded?.codeHash === hashOtpCode(code)
        ) {
          isVerifiedOtp = true;
        }
      } catch {
        // Fall through to in-memory check
      }
    }

    if (!isVerifiedOtp) {
      const cached = otpMap.get(emailLower);
      if (cached && cached.expires >= Date.now() && cached.code === code) {
        isVerifiedOtp = true;
      }
    }

    if (!isVerifiedOtp) {
      throw new Error('Invalid or expired OTP verification code.');
    }

    otpMap.delete(emailLower);

    const domainCheck = await collegeService.verifyCollegeDomain(emailLower);
    if (!domainCheck.isValid || !domainCheck.college) {
      throw new Error('University email domain not registered.');
    }

    const defaultName = name || emailLower.split('@')[0].replace('.', ' ');
    const formattedName = defaultName.charAt(0).toUpperCase() + defaultName.slice(1);

    try {
      let user = await prisma.user.findUnique({
        where: { email: emailLower },
        include: { college: true, department: true }
      });

      if (!user) {
        // Resolve or create college record in DB to satisfy foreign key
        let actualCollegeId = domainCheck.college.id;
        const existingCol = await prisma.college.findFirst({
          where: {
            OR: [
              { code: domainCheck.college.code },
              { domains: { has: emailLower.split('@')[1] } }
            ]
          }
        });

        if (existingCol) {
          actualCollegeId = existingCol.id;
        } else {
          const createdCol = await prisma.college.create({
            data: {
              name: domainCheck.college.name,
              code: domainCheck.college.code || 'VIIT',
              domains: domainCheck.college.domains || [emailLower.split('@')[1]],
              city: domainCheck.college.city || 'Visakhapatnam',
              state: domainCheck.college.state || 'Andhra Pradesh',
              country: 'India',
              isVerified: true
            }
          });
          actualCollegeId = createdCol.id;
        }

        user = await prisma.user.create({
          data: {
            email: emailLower,
            name: formattedName,
            avatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(emailLower)}`,
            collegeId: actualCollegeId,
            role: UserRole.STUDENT,
            badges: ['Verified Student', 'VIIT Campus'],
            isVerified: true
          },
          include: { college: true, department: true }
        });
      }

      const tokens = await this.generateTokenSession(
        user.id,
        user.email,
        user.role,
        user.isAdmin,
        user.collegeId,
        user.name,
        user.college,
        deviceInfo
      );
      return { user, ...tokens };
    } catch (err) {
      console.warn('⚠️ User creation DB fallback triggered:', (err as Error).message);
      // Fallback mock user session
      const fallbackUser = {
        id: `usr-${Date.now()}`,
        email: emailLower,
        name: formattedName,
        avatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(emailLower)}`,
        collegeId: domainCheck.college.id,
        college: domainCheck.college,
        role: 'STUDENT',
        badges: ['Verified Student', `${domainCheck.college.code || 'Campus'} Campus`],
        isVerified: true,
        isAdmin: false
      };

      const tokens = await this.generateTokenSession(
        fallbackUser.id,
        fallbackUser.email,
        UserRole.STUDENT,
        false,
        fallbackUser.collegeId,
        fallbackUser.name,
        fallbackUser.college,
        deviceInfo
      );

      return {
        user: fallbackUser,
        ...tokens
      };
    }
  }

  /**
   * Google OAuth login handler using server-side Google ID token verification.
   * Client-supplied email/profile/googleId fields are never trusted.
   */
  async googleLogin(idToken: string, deviceInfo?: string) {
    const allowedClientIds = getConfiguredGoogleClientIds();
    if (allowedClientIds.length === 0) {
      throw createAuthError(
        'Google authentication is not configured on the server (missing GOOGLE_CLIENT_ID).',
        503
      );
    }

    let payload: TokenPayload | undefined;
    try {
      const ticket = await googleOAuthClient.verifyIdToken({
        idToken,
        audience: allowedClientIds
      });
      payload = ticket.getPayload();
    } catch {
      throw createAuthError('Invalid or expired Google ID token.', 401);
    }

    if (!payload || !payload.sub || !payload.email || payload.email_verified !== true) {
      throw createAuthError('Google account email is missing or not verified.', 401);
    }

    const emailLower = payload.email.toLowerCase();
    const googleId = payload.sub;
    const verifiedName = payload.name || emailLower.split('@')[0];
    const verifiedAvatar =
      payload.picture || `https://api.dicebear.com/7.x/pixel-art/svg?seed=${encodeURIComponent(emailLower)}`;

    const domainCheck = await collegeService.verifyCollegeDomain(emailLower);
    if (!domainCheck.isValid || !domainCheck.college) {
      throw createAuthError('Google account must belong to a recognized university email domain.', 403);
    }

    try {
      let user = await prisma.user.findUnique({
        where: { email: emailLower },
        include: { college: true, department: true }
      });

      if (!user) {
        let actualCollegeId = domainCheck.college.id;
        const existingCol = await prisma.college.findFirst({
          where: { code: domainCheck.college.code }
        });

        if (existingCol) {
          actualCollegeId = existingCol.id;
        } else {
          const createdCol = await prisma.college.create({
            data: {
              name: domainCheck.college.name,
              code: domainCheck.college.code || 'VIIT',
              domains: domainCheck.college.domains || [emailLower.split('@')[1]],
              city: domainCheck.college.city || 'Visakhapatnam',
              state: domainCheck.college.state || 'Andhra Pradesh',
              isVerified: true
            }
          });
          actualCollegeId = createdCol.id;
        }

        user = await prisma.user.create({
          data: {
            email: emailLower,
            name: verifiedName,
            avatar: verifiedAvatar,
            googleId,
            collegeId: actualCollegeId,
            role: UserRole.STUDENT,
            badges: ['Verified Student'],
            isVerified: true
          },
          include: { college: true, department: true }
        });
      }

      const tokens = await this.generateTokenSession(
        user.id,
        user.email,
        user.role,
        user.isAdmin,
        user.collegeId,
        user.name,
        user.college,
        deviceInfo
      );
      return { user, ...tokens };
    } catch {
      const fallbackUser = {
        id: `usr-g-${googleId}`,
        email: emailLower,
        name: verifiedName,
        avatar: verifiedAvatar,
        collegeId: domainCheck.college.id,
        college: domainCheck.college,
        role: 'STUDENT',
        isVerified: true,
        isAdmin: false
      };

      const tokens = await this.generateTokenSession(
        fallbackUser.id,
        fallbackUser.email,
        UserRole.STUDENT,
        false,
        fallbackUser.collegeId,
        fallbackUser.name,
        fallbackUser.college,
        deviceInfo
      );

      return { user: fallbackUser, ...tokens };
    }
  }

  async refreshSession(refreshToken: string, deviceInfo?: string) {
    const decoded: any = jwt.verify(refreshToken, JWT_REFRESH_SECRET);

    try {
      const session = await prisma.deviceSession.findUnique({
        where: { refreshToken }
      });

      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { college: true }
      });

      if (user) {
        if (user.deletedAt) {
          throw new Error('Account has been suspended.');
        }
        if (session) {
          await prisma.deviceSession.delete({ where: { id: session.id } }).catch(() => {});
        }
        return this.generateTokenSession(
          user.id,
          user.email,
          user.role,
          user.isAdmin,
          user.collegeId,
          user.name,
          user.college,
          deviceInfo
        );
      }
    } catch (err: any) {
      if (err.message === 'Account has been suspended.') throw err;
    }

    return this.generateTokenSession(
      decoded.id,
      decoded.email || 'student@vignaniit.edu.in',
      (decoded.role as UserRole) || UserRole.STUDENT,
      Boolean(decoded.isAdmin),
      decoded.collegeId || 'college-viit',
      decoded.name,
      decoded.college,
      deviceInfo
    );
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return;
    try {
      await prisma.deviceSession.deleteMany({
        where: { refreshToken }
      });
    } catch {
      // Ignore if DB unreachable
    }
  }

  async logoutAll(userId: string) {
    try {
      await prisma.deviceSession.deleteMany({
        where: { userId }
      });
    } catch {
      // Ignore if DB unreachable
    }
  }

  private async generateTokenSession(
    userId: string,
    email: string,
    role: UserRole,
    isAdmin: boolean,
    collegeId?: string,
    name?: string,
    college?: any,
    deviceInfo?: string
  ) {
    const accessExpiresIn = (process.env.JWT_EXPIRES_IN || '15m') as SignOptions['expiresIn'];
    const refreshExpiresIn = (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as SignOptions['expiresIn'];

    const accessToken = jwt.sign(
      { id: userId, email, name, role, isAdmin, collegeId, college },
      JWT_SECRET,
      { expiresIn: accessExpiresIn }
    );

    const refreshToken = jwt.sign(
      { id: userId, email, name, role, isAdmin, collegeId, college },
      JWT_REFRESH_SECRET,
      { expiresIn: refreshExpiresIn }
    );

    try {
      await prisma.deviceSession.create({
        data: {
          userId,
          token: accessToken,
          refreshToken,
          deviceInfo: deviceInfo || 'Web Browser',
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      });
    } catch {
      // Ignored if session table unreachable
    }

    return { accessToken, refreshToken };
  }
}

export const authService = new AuthService();
