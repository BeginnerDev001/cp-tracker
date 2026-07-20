import { findAllTags, findTagBySlug } from '../repositories/tag.repository';
import { NotFoundError } from '../utils/errors';

export const listTagsService = async () => {
  return findAllTags();
};

export const getTagBySlugService = async (slug: string) => {
  const tag = await findTagBySlug(slug);
  if (!tag) {
    throw new NotFoundError(`Tag not found with slug ${slug}`);
  }
  return tag;
};
