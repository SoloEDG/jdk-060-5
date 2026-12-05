import type { TwinLayout } from '../model/twin';

const TWIN_ARCHIVE_KEY = 'typepress-jdk060.twin.v1';

export interface TwinConfirmation {
  at: string;
  instanceId: string;
  layout: TwinLayout;
  summary: string;
}

function isConfirmation(value: unknown): value is TwinConfirmation {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<TwinConfirmation>;
  return typeof item.at === 'string' && typeof item.instanceId === 'string'
    && Boolean(item.layout && typeof item.layout === 'object' && item.layout.windows);
}

export function readTwinArchive(): TwinConfirmation[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(TWIN_ARCHIVE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter(isConfirmation) : [];
  } catch {
    return [];
  }
}

export function writeTwinConfirmation(record: TwinConfirmation): TwinConfirmation[] {
  const items = [record, ...readTwinArchive()].slice(0, 12);
  try {
    localStorage.setItem(TWIN_ARCHIVE_KEY, JSON.stringify(items));
  } catch {
    // 存储不可用时仅保留内存记录
  }
  return items;
}
