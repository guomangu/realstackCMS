export const normalizeBookingCalendarNode = (node={}) => ({...node,type:'ui.booking_calendar',props:{...(node.props||{})}})
export const buildBookingPayload = (serviceSlug,slotStart,customer={}) => ({serviceSlug:String(serviceSlug),slotStart:String(slotStart),customerName:String(customer.name||''),customerEmail:String(customer.email||'').trim().toLowerCase()})
