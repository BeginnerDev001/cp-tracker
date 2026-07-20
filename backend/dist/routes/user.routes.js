"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const user_controller_1 = require("../controllers/user.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
// Why this file exists:
// This file coordinates all endpoints dealing with user management (/api/users/*).
// Placing requireAuth middleware at the route level ensures any requests are checked
// for token validity before reaching the controller.
const router = (0, express_1.Router)();
/**
 * @route   GET /api/users/me
 * @desc    Get current user profile data
 * @access  Private (Secured via requireAuth middleware)
 */
router.get('/me', auth_middleware_1.requireAuth, user_controller_1.getMe);
exports.default = router;
