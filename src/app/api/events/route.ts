import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { createEvent } from '@/db/queries';
import { validateEventPayload } from '@/lib/validate';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const result = validateEventPayload(body);
  if (result.errors) {
    return NextResponse.json({ errors: result.errors }, { status: 422 });
  }

  const { data } = result;
  const event = await createEvent({
    id:               nanoid(10),
    name:             data.name,
    startDate:        data.startDate,
    endDate:          data.endDate,
    visibleStartHour: data.startHour,
    visibleEndHour:   data.endHour,
    slotSizeMinutes:  15,
    createdAt:        new Date().toISOString(),
  });

  return NextResponse.json(event, { status: 201 });
}
