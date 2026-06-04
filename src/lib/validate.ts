import type { EventFormValues } from '@/types';

// ─── Generic helpers ──────────────────────────────────────────────────────────

export function isString(v: unknown): v is string {
  return typeof v === 'string';
}

export function isInteger(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v);
}

export function isNumberArray(v: unknown): v is number[] {
  return Array.isArray(v) && v.every((x) => isInteger(x));
}

// ─── Event payload validation ─────────────────────────────────────────────────

export interface EventPayloadError {
  field: string;
  message: string;
}

export function validateEventPayload(
  body: unknown,
): { data: EventFormValues; errors: null } | { data: null; errors: EventPayloadError[] } {
  const errors: EventPayloadError[] = [];

  if (typeof body !== 'object' || body === null) {
    return { data: null, errors: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }

  const b = body as Record<string, unknown>;

  if (!isString(b.name) || !b.name.trim()) {
    errors.push({ field: 'name', message: 'name is required.' });
  } else if (b.name.trim().length > 100) {
    errors.push({ field: 'name', message: 'name must be under 100 characters.' });
  }

  if (!isString(b.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(b.startDate)) {
    errors.push({ field: 'startDate', message: 'startDate must be YYYY-MM-DD.' });
  }

  if (!isString(b.endDate) || !/^\d{4}-\d{2}-\d{2}$/.test(b.endDate)) {
    errors.push({ field: 'endDate', message: 'endDate must be YYYY-MM-DD.' });
  }

  if (errors.length === 0) {
    const start = new Date(b.startDate as string);
    const end   = new Date(b.endDate as string);
    if (end < start) {
      errors.push({ field: 'endDate', message: 'endDate must be on or after startDate.' });
    }
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    if (days > 14) {
      errors.push({ field: 'endDate', message: 'Date range cannot exceed 14 days.' });
    }
  }

  if (!isInteger(b.startHour) || (b.startHour as number) < 0 || (b.startHour as number) > 22) {
    errors.push({ field: 'startHour', message: 'startHour must be an integer 0–22.' });
  }

  if (!isInteger(b.endHour) || (b.endHour as number) < 1 || (b.endHour as number) > 23) {
    errors.push({ field: 'endHour', message: 'endHour must be an integer 1–23.' });
  }

  if (
    isInteger(b.startHour) && isInteger(b.endHour) &&
    (b.endHour as number) <= (b.startHour as number)
  ) {
    errors.push({ field: 'endHour', message: 'endHour must be greater than startHour.' });
  }

  if (errors.length > 0) return { data: null, errors };

  return {
    data: {
      name:      (b.name as string).trim(),
      startDate: b.startDate as string,
      endDate:   b.endDate as string,
      startHour: b.startHour as number,
      endHour:   b.endHour as number,
    },
    errors: null,
  };
}

// ─── Join payload validation ──────────────────────────────────────────────────

export function validateJoinPayload(
  body: unknown,
): { displayName: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (!isString(b.displayName) || !b.displayName.trim()) return null;
  if (b.displayName.trim().length > 50) return null;
  return { displayName: b.displayName.trim() };
}

// ─── Availability payload validation ─────────────────────────────────────────

/**
 * Validate the slot index array from a PUT /availability request.
 * Also bounds-checks each index against the event's total slot count.
 */
export function validateAvailabilityPayload(
  body: unknown,
  totalSlots: number,
): { slots: number[] } | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;

  if (!isNumberArray(b.slots)) return null;

  // Every slot index must be within the valid range for this event
  const allValid = (b.slots as number[]).every(
    (s) => s >= 0 && s < totalSlots,
  );
  if (!allValid) return null;

  // Deduplicate defensively (client should never send duplicates, but be safe)
  const unique = [...new Set(b.slots as number[])];
  return { slots: unique };
}

// ─── Edit token extraction ────────────────────────────────────────────────────

/**
 * Extract the edit token from the request headers.
 * Sent as: x-edit-token: <token>
 */
export function extractEditToken(headers: Headers): string | null {
  const token = headers.get('x-edit-token');
  if (!isString(token) || !token.trim()) return null;
  return token.trim();
}
