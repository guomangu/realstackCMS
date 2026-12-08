import { describe,expect,it,vi } from 'vitest';
import { render,screen } from '@testing-library/react';
import { BookingCalendarWidget } from '../src/cms/renderer/booking-calendar-widget';
import BookingsScreen from '../src/app/studio/[siteSlug]/bookings';
vi.mock('../src/cms/api/cms-bookings-client',()=>({listPublicBookingServices:vi.fn().mockResolvedValue({items:[]}),getBookingAvailability:vi.fn().mockResolvedValue({slots:[]}),createPublicBooking:vi.fn(),cancelPublicBooking:vi.fn(),listAdminBookingServices:vi.fn().mockResolvedValue({items:[]}),upsertAdminBookingService:vi.fn(),listAdminBookings:vi.fn().mockResolvedValue({items:[]}),updateAdminBookingStatus:vi.fn()}));
vi.mock('expo-router',()=>({useLocalSearchParams:()=>({siteSlug:'demo'}),useRouter:()=>({push:vi.fn(),replace:vi.fn(),back:vi.fn()})}));
describe('booking screens',()=>{it('renders public calendar',()=>{render(<BookingCalendarWidget siteSlug="demo"/>);expect(screen.getByTestId('booking-calendar-widget')).toBeTruthy();});it('renders studio bookings',()=>{render(<BookingsScreen/>);expect(screen.getAllByText('Aller au contenu principal').length).toBeGreaterThan(0);});});
