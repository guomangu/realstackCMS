import type { BookingRecord, BookingStore } from './booking-store.js'
export interface AvailabilityWindow { startHour: number; endHour: number; stepMinutes?: number; timezoneOffsetMinutes?: number }
export function overlaps(start: Date, end: Date, otherStart: Date, otherEnd: Date): boolean {
  return start.getTime() < otherEnd.getTime() && end.getTime() > otherStart.getTime()
}
export async function availableSlots(store: BookingStore, input: { siteId: string; serviceId: string; day: string; window: AvailabilityWindow }) {
  const { startHour, endHour, stepMinutes = 15, timezoneOffsetMinutes = 0 } = input.window
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.day) || startHour < 0 || endHour > 24 || startHour >= endHour || stepMinutes < 1) throw new Error('Invalid availability window')
  const services = await store.listServices(input.siteId), service = services.find((item) => item.id === input.serviceId && item.status === 'published')
  if (!service) return []
  const [year, month, day] = input.day.split('-').map(Number), base = Date.UTC(year!, month! - 1, day!) - timezoneOffsetMinutes * 60000
  const duration = service.durationMinutes * 60000, step = stepMinutes * 60000, slots: { start: Date; end: Date; remaining: number }[] = []
  for (let time = base + startHour * 3600000; time + duration <= base + endHour * 3600000; time += step) {
    const start = new Date(time), end = new Date(time + duration), remaining = await store.getAvailability(input.siteId, service.id, start, end)
    if (remaining > 0) slots.push({ start, end, remaining })
  }
  return slots
}
export async function assertBookingSlotAvailable(store: BookingStore, booking: Pick<BookingRecord, 'siteId' | 'serviceId' | 'slotStart' | 'slotEnd'>) {
  if (booking.slotEnd <= booking.slotStart || await store.getAvailability(booking.siteId, booking.serviceId, booking.slotStart, booking.slotEnd) < 1) throw new Error('Slot unavailable')
}
