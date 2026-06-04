import { NextResponse } from 'next/server';
import { getEventWithOverlap } from '@/db/queries';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const data = await getEventWithOverlap(params.id);

  if (!data) {
    return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
  }

  return NextResponse.json(data);
}
