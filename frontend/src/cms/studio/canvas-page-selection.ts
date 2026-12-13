export interface CanvasPageOption {
  id: string;
}

export function resolveCanvasPageSelection(pages: readonly CanvasPageOption[], requestedId: string): string {
  return pages.some((page) => page.id === requestedId) ? requestedId : pages[0]?.id ?? '';
}
