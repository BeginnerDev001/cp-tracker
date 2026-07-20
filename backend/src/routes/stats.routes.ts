import { Router } from 'express';
import {
  getSummaryStats,
  getPlatformStats,
  getDifficultyStats,
  getLanguageStats,
  getHeatmap,
  getTrends,
} from '../controllers/stats.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/summary', getSummaryStats);
router.get('/by-platform', getPlatformStats);
router.get('/by-difficulty', getDifficultyStats);
router.get('/by-language', getLanguageStats);
router.get('/heatmap', getHeatmap);
router.get('/trends', getTrends);

export default router;
