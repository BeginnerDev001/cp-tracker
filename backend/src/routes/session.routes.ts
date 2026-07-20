import { Router } from 'express';
import {
  startSession,
  endSession,
  getSessions,
  getSessionById,
  updateSession,
  startSessionSchema,
  endSessionSchema,
  listSessionsSchema,
  updateSessionSchema,
} from '../controllers/session.controller';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// Protect all session routes
router.use(requireAuth);

router.post('/start', validate(startSessionSchema), startSession);
router.post('/end', validate(endSessionSchema), endSession);
router.patch('/:id', validate(updateSessionSchema), updateSession);
router.get('/', validate(listSessionsSchema), getSessions);
router.get('/:id', getSessionById);

export default router;
