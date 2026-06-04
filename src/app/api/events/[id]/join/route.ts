import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { getEventById, createParticipant } from '@/db/queries';
import { validateJoinPayload } from '@/lib/validate';

export async function POST(
  request: Request,
  { params }: { params: { id: string } },
) {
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

  const parsed = validateJoinPayload(body);
  if (!parsed) {
    return NextResponse.json(
      { error: 'displayName is required and must be under 50 characters.' },
      { status: 422 },
    );
  }

  const editToken = nanoid(21);

  const participant = await createParticipant({
    id:          nanoid(10),
    eventId:     params.id,
    displayName: parsed.displayName,
    editToken,
    createdAt:   new Date().toISOString(),
  });

  return NextResponse.json({
    participantId: participant.id,
    displayName:   participant.displayName,
    editToken:     participant.editToken,
  }, { status: 201 });
}
