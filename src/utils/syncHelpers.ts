export interface SyncableItem {
  id: string;
  updatedAt?: string;
  createdAt?: string;
}

function toMs(iso?: string): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function mergeByUpdatedAt<T extends SyncableItem>(local: T[], remote: T[]): T[] {
  const byId = new Map<string, T>();
  for (const item of local) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of remote) {
    if (!item?.id) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      continue;
    }
    const existingTs = toMs(existing.updatedAt || existing.createdAt);
    const remoteTs = toMs(item.updatedAt || item.createdAt);
    if (remoteTs >= existingTs) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values());
}
