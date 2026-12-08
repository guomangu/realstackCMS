import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/studio/demo/dashboard' }));
import { CraftSidebar } from '../src/cms/studio/craft-sidebar';
afterEach(cleanup);
describe('Craft sidebar', () => { it('shows editorial groups, queue monitor, and accessible navigation', () => { render(<CraftSidebar slug="x"/>); fireEvent.click(screen.getByRole('button', {name:'Toggle Studio navigation'})); expect(screen.getByRole('button', {name:'Entrées'})).toBeTruthy(); expect(screen.getAllByText('Catégories').length).toBeGreaterThan(0); expect(screen.getByRole('button', {name:'Ressources / Assets'})).toBeTruthy(); expect(screen.getByRole('heading', {name:'Queue Monitor'})).toBeTruthy(); expect(screen.getByRole('button', {name:'User menu'})).toBeTruthy(); }); });
