"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_controller_1 = require("../controllers/auth.controller");
const validate_middleware_1 = require("../middleware/validate.middleware");
// Why this file exists:
// This file acts as the router entrypoint for all authentication operations (/api/auth/*).
// It maps URLs to specific controllers and runs schema checks before the logic gets processed.
const router = (0, express_1.Router)();
/**
 * @route   POST /api/auth/register
 * @desc    Sign up a new user account
 * @access  Public
 */
router.post('/register', (0, validate_middleware_1.validate)(auth_controller_1.registerSchema), auth_controller_1.register);
/**
 * @route   POST /api/auth/login
 * @desc    Sign in to an existing user account and get access token
 * @access  Public
 */
router.post('/login', (0, validate_middleware_1.validate)(auth_controller_1.loginSchema), auth_controller_1.login);
exports.default = router;
