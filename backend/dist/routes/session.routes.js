"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const session_controller_1 = require("../controllers/session.controller");
const validate_middleware_1 = require("../middleware/validate.middleware");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
// Protect all session routes
router.use(auth_middleware_1.requireAuth);
router.post('/start', (0, validate_middleware_1.validate)(session_controller_1.startSessionSchema), session_controller_1.startSession);
router.post('/end', (0, validate_middleware_1.validate)(session_controller_1.endSessionSchema), session_controller_1.endSession);
router.patch('/:id', (0, validate_middleware_1.validate)(session_controller_1.updateSessionSchema), session_controller_1.updateSession);
router.get('/', (0, validate_middleware_1.validate)(session_controller_1.listSessionsSchema), session_controller_1.getSessions);
router.get('/:id', session_controller_1.getSessionById);
exports.default = router;
