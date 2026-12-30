import { Router } from 'express';
import {
  getColleges,
  sendOTP,
  verifyOTP,
  googleLogin,
  refreshSession,
  logout,
  logoutAll,
  getProfile
} from '../controllers/authController';
import { protect, blockInDemoMode } from '../middlewares/auth';

const router = Router();

// Public routes
router.get('/colleges', getColleges);
router.post('/send-otp', blockInDemoMode('Email OTP authentication'), sendOTP);
router.post('/verify-otp', blockInDemoMode('Email OTP verification'), verifyOTP);
router.post('/google-login', blockInDemoMode('Google authentication'), googleLogin);
router.post('/refresh', blockInDemoMode('Session token refresh'), refreshSession);

// Protected routes
router.post('/logout', protect, logout);
router.post('/logout-all', protect, logoutAll);
router.get('/me', protect, getProfile);

export default router;
