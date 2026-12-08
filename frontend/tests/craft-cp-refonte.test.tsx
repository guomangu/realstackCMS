import { describe, expect, it } from 'vitest';
import { craftSidebarGroups } from '../src/cms/studio/craft-sidebar-data';
import { craftTokens } from '../src/constants/craft-tokens';

describe('Craft control panel navigation', () => {
  it('uses the Craft palette and grouped feature navigation', () => {
    const groups = craftSidebarGroups('demo');
    const routes = groups.flatMap(group => group.items.map(item => item.route));
    expect(craftTokens.canvas).toBe('#f3f5f8');
    expect(craftTokens.accent).toBe('#e5422b');
    expect(groups.map(group => group.title)).toContain('Communauté & Portail');
    expect(routes).toContain('dashboard');
    expect(routes).toContain('webhooks');
  });
});
