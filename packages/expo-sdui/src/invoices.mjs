export const normalizeInvoiceViewerNode=(n={})=>({...n,type:'ui.invoice_viewer',props:{...(n.props||{})}})
export const formatInvoiceTotal=(cents,currency='EUR')=>`${(Math.max(0,Number(cents)||0)/100).toFixed(2)} ${currency}`
