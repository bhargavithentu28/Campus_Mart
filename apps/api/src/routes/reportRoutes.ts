import { Router } from 'express';
import { createReport, getReports, resolveReport } from '../controllers/reportController';
import { protect, adminOnly, blockInDemoMode } from '../middlewares/auth';

const router = Router();

router.use(blockInDemoMode('Moderation reports'));
router.post('/', protect, createReport);
router.get('/', protect, adminOnly, getReports);
router.patch('/:id/resolve', protect, adminOnly, resolveReport);

export default router;
