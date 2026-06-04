import { NextResponse } from 'next/server';
import { getEventById, getParticipantByToken, bulkReplaceAvailability } from '@/db/queries';
import { validateAvailabilityPayload, extractEditToken } from '@/lib/validate';
import { totalSlots } from '@/lib/slots';
import type { Event } from '@/types';

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  const token = extractEditToken(request.headers);
  if (!token) {
    return NextResponse.json({ error: 'x-edit-token header is required.' }, { status: 401 });
  }

  const participant = await getParticipantByToken(token);
  if (!participant) {
    return NextResponse.json({ error: 'Invalid edit token.' }, { status: 401 });
  }

  if (participant.eventId !== params.id) {
    return NextResponse.json({ error: 'Token does not belong to this event.' }, { status: 403 });
  }

  const event = await getEventById(params.id);
  if (!event) {
    return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 });
  }

  const eventForSlots: Event = {
    id:              event.id,
    name:            event.name,
    startDate:       event.startDate,
    endDate:         event.endDate,
    startHour:       event.visibleStartHour,
    endHour:         event.visibleEndHour,
    slotSizeMinutes: event.slotSizeMinutes,
    createdAt:       event.createdAt,
  };

  const maxSlots = totalSlots(eventForSlots);
  const parsed = validateAvailabilityPayload(body, maxSlots);
  if (!parsed) {
    return NextResponse.json(
      { error: `slots must be an array of integers in range 0–${maxSlots - 1}.` },
      { status: 422 },
    );
  }

  await bulkReplaceAvailability(participant.id, parsed.slots);
  return NextResponse.json({ ok: true });
}
