import { apiRequest } from './repo';

export interface ModerationWarning {
  id: string;
  at: string;
  reason: string;
}

export function fetchWarnings(): Promise<{ warnings: ModerationWarning[] }> {
  return apiRequest('/me/warnings');
}

export function acknowledgeWarnings(ids: string[]): Promise<{ warnings: ModerationWarning[] }> {
  return apiRequest('/me/warnings/ack', { method: 'POST', body: JSON.stringify({ ids }) });
}
