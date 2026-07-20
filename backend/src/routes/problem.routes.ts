import { Router } from 'express';
import { getProblems, getProblemByPlatformAndSlug, listProblemsSchema, getProblemSchema } from '../controllers/problem.controller';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', validate(listProblemsSchema), getProblems);
router.get('/:platform/:slug', validate(getProblemSchema), getProblemByPlatformAndSlug);

export default router;
