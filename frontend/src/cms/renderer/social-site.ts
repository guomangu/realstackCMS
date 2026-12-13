import type { CmsSite } from '../types-base';

export const isSocialCommunitySite = (site?: Pick<CmsSite, 'siteVariables'> | null): boolean =>
  site?.siteVariables?.recipeId === 'social-community';
