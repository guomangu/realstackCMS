import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
vi.mock('expo-router', () => ({ useRouter: () => ({ push: vi.fn() }) }));
import { CraftSidebar } from '../src/cms/studio/craft-sidebar';
afterEach(cleanup);
describe('Craft sidebar', () => { it('shows editorial groups and destination labels', () => { render(<CraftSidebar slug="x"/>); expect(screen.getByText(/Entrées/)).toBeTruthy(); expect(screen.getAllByText('Catégories').length).toBeGreaterThan(0); expect(screen.getByText('Ressources / Assets')).toBeTruthy(); }); });
