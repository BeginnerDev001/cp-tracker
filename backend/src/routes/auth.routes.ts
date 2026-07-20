import { Router } from 'express';
import { register, login, registerSchema, loginSchema } from '../controllers/auth.controller';
import { validate } from '../middleware/validate.middleware';

// Why this file exists:
// This file acts as the router entrypoint for all authentication operations (/api/auth/*).
// It maps URLs to specific controllers and runs schema checks before the logic gets processed.

const router = Router();

/**
 * @route   POST /api/auth/register
 * @desc    Sign up a new user account
 * @access  Public
 */
router.post('/register', validate(registerSchema), register);

/**
 * @route   POST /api/auth/login
 * @desc    Sign in to an existing user account and get access token
 * @access  Public
 */
router.post('/login', validate(loginSchema), login);

export default router;
