const LABELS: Record<string, string> = { mention: 'Mention', comment: 'Commentaire', assignment: 'Assignation', publish: 'Publication', workflow: 'Workflow' }
export function notificationLabel(kind: string): string {
  return LABELS[kind] ?? kind.replace(/[._-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toLocaleUpperCase())
}
export function presentNotification<T extends { kind: string; readAt: string | null }>(notification: T) {
  return { ...notification, label: notificationLabel(notification.kind), unread: notification.readAt === null }
}
export function notificationCounts<T extends { readAt: string | null }>(items: T[]) {
  const unreadCount = items.filter((item) => item.readAt === null).length
  return { totalCount: items.length, unreadCount, readCount: items.length - unreadCount }
}
