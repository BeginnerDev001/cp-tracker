import { Router } from 'express';
import { getTags, getTagBySlug, getTagSchema } from '../controllers/tag.controller';
import { validate } from '../middleware/validate.middleware';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.get('/', getTags);
router.get('/:slug', validate(getTagSchema), getTagBySlug);

export default router;
