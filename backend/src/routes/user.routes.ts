import { Router } from 'express';
import { getMe } from '../controllers/user.controller';
import { requireAuth } from '../middleware/auth.middleware';

// Why this file exists:
// This file coordinates all endpoints dealing with user management (/api/users/*).
// Placing requireAuth middleware at the route level ensures any requests are checked
// for token validity before reaching the controller.

const router = Router();

/**
 * @route   GET /api/users/me
 * @desc    Get current user profile data
 * @access  Private (Secured via requireAuth middleware)
 */
router.get('/me', requireAuth, getMe);

export default router;
