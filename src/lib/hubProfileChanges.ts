export function hasUnsavedProfileChanges(saved: unknown, current: unknown, hasNewPhoto: boolean): boolean {
  return hasNewPhoto || JSON.stringify(saved) !== JSON.stringify(current);
}