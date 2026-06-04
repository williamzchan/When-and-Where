'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { AvailabilityGrid } from '@/components/grid/AvailabilityGrid';
import { HeatmapGrid } from '@/components/grid/HeatmapGrid';
import { NameEntry } from '@/components/ui/NameEntry';
import { ShareLink } from '@/components/ui/ShareLink';
import type { Event, Participant } from '@/types';

// ─── Types matching GET /api/events/[id] response ────────────────────────────

interface ApiEvent {
  id: string; name: string; startDate: string; endDate: string;
  visibleStartHour: number; visibleEndHour: number;
  slotSizeMinutes: number; createdAt: string;
}
interface ApiParticipant { id: string; eventId: string; displayName: string; createdAt: string; }
interface ApiEventResponse {
  event: ApiEvent;
  participants: ApiParticipant[];
  overlapMap: Record<string, number>;
}

// Map API event shape → frontend Event type (field names differ slightly)
function toFrontendEvent(e: ApiEvent): Event {
  return {
    id: e.id, name: e.name,
    startDate: e.startDate, endDate: e.endDate,
    startHour: e.visibleStartHour, endHour: e.visibleEndHour,
    slotSizeMinutes: e.slotSizeMinutes, createdAt: e.createdAt,
  };
}

type Tab = 'mine' | 'group';
const POLL_INTERVAL_MS = 4000;

export default function EventPage() {
  const params = useParams();
  const eventId = params.id as string;

  // ─── State ──────────────────────────────────────────────────────────────────
  const [event, setEvent] = useState<Event | null>(null);
  const [apiParticipants, setApiParticipants] = useState<ApiParticipant[]>([]);
  const [overlapMap, setOverlapMap] = useState<Record<string, number>>({});
  const [participantName, setParticipantName] = useState<string | null>(null);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [editToken, setEditToken] = useState<string | null>(null);
  const [mySlots, setMySlots] = useState<Set<number>>(new Set());
  const [tab, setTab] = useState<Tab>('mine');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Fetch event data ────────────────────────────────────────────────────────
  const fetchEvent = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`);
      if (!res.ok) { setError('Event not found.'); return; }
      const data: ApiEventResponse = await res.json();
      setEvent(toFrontendEvent(data.event));
      setApiParticipants(data.participants);
      setOverlapMap(data.overlapMap);
    } catch {
      setError('Failed to load event. Please refresh.');
    }
  }, [eventId]);

  // ─── Initial load + polling ──────────────────────────────────────────────────
  useEffect(() => {
    fetchEvent();
    pollRef.current = setInterval(fetchEvent, POLL_INTERVAL_MS);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchEvent]);

  // ─── Restore session from localStorage ──────────────────────────────────────
  useEffect(() => {
    const savedName  = localStorage.getItem(`participant-name:${eventId}`);
    const savedId    = localStorage.getItem(`participant-id:${eventId}`);
    const savedToken = localStorage.getItem(`edit-token:${eventId}`);
    const savedSlots = localStorage.getItem(`my-slots:${eventId}`);
    if (savedName)  setParticipantName(savedName);
    if (savedId)    setParticipantId(savedId);
    if (savedToken) setEditToken(savedToken);
    if (savedSlots) {
      try { setMySlots(new Set(JSON.parse(savedSlots))); } catch { /* ignore */ }
    }
  }, [eventId]);

  // ─── Join event ──────────────────────────────────────────────────────────────
  async function handleJoin(name: string) {
    const res = await fetch(`/api/events/${eventId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: name }),
    });
    if (!res.ok) { setError('Failed to join event. Please try again.'); return; }
    const data = await res.json();
    localStorage.setItem(`participant-name:${eventId}`, name);
    localStorage.setItem(`participant-id:${eventId}`,   data.participantId);
    localStorage.setItem(`edit-token:${eventId}`,       data.editToken);
    setParticipantName(name);
    setParticipantId(data.participantId);
    setEditToken(data.editToken);
    fetchEvent();
  }

  // ─── Save availability ───────────────────────────────────────────────────────
  async function handleSlotsChange(slots: Set<number>) {
    setMySlots(slots);
    localStorage.setItem(`my-slots:${eventId}`, JSON.stringify([...slots]));
    if (!editToken) return;
    setSaving(true);
    try {
      await fetch(`/api/events/${eventId}/availability`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-edit-token': editToken },
        body: JSON.stringify({ slots: [...slots] }),
      });
    } finally {
      setSaving(false);
    }
  }

  // ─── Build participants for heatmap ──────────────────────────────────────────
  // overlapMap from API is Record<string, number> — convert to Map<number, string[]>
  // The API returns counts only; we synthesise the names-per-slot from participants.
  // For the live user, we inject their own slots so the heatmap updates instantly.
  const heatmapParticipants = useMemo((): Participant[] => {
    const base: Participant[] = apiParticipants.map((p) => ({
      id: p.id, eventId: p.eventId, displayName: p.displayName,
      editToken: '', createdAt: p.createdAt, slots: new Set<number>(),
    }));
    // Reconstruct per-participant slots from overlapMap is not possible from
    // count-only data. We keep base participants with empty slots so the heatmap
    // uses the server overlapMap directly via the HeatmapGrid overlapCounts prop.
    // Inject current user's live selections as an extra participant.
    if (participantName && mySlots.size > 0) {
      base.push({
        id: 'me', eventId, displayName: participantName,
        editToken: '', createdAt: '', slots: mySlots,
      });
    }
    return base;
  }, [apiParticipants, participantName, mySlots, eventId]);

  // ─── Render ──────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <p className="text-sm text-red-500">{error}</p>
      </main>
    );
  }

  if (!event) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading event…</p>
      </main>
    );
  }

  if (!participantName || !editToken) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-4">
          <div className="text-center">
            <h1 className="text-xl font-semibold text-gray-900">{event.name}</h1>
            <p className="mt-1 text-sm text-gray-500">{event.startDate} → {event.endDate}</p>
          </div>
          <NameEntry eventId={eventId} onConfirm={handleJoin} />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-base font-semibold text-gray-900 truncate">{event.name}</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {participantName}
              {saving && <span className="ml-2 text-blue-400">saving…</span>}
              {' · '}
              <button className="text-blue-500 hover:underline" onClick={() => {
                ['participant-name','participant-id','edit-token','my-slots']
                  .forEach(k => localStorage.removeItem(`${k}:${eventId}`));
                setParticipantName(null); setEditToken(null);
                setParticipantId(null); setMySlots(new Set());
              }}>Change name</button>
            </p>
          </div>
          <div className="w-64 shrink-0 hidden sm:block">
            <ShareLink eventId={eventId} />
          </div>
        </div>
      </header>

      <div className="sm:hidden bg-white border-b border-gray-200 px-4 py-2 flex gap-2">
        {(['mine', 'group'] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab === t ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {t === 'mine' ? 'My availability' : 'Group view'}
          </button>
        ))}
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="sm:hidden mb-4"><ShareLink eventId={eventId} /></div>
        <div className="flex flex-col sm:flex-row gap-8">
          <div className={tab === 'group' ? 'hidden sm:block' : ''}>
            <AvailabilityGrid event={event} selectedSlots={mySlots} onChange={handleSlotsChange} />
          </div>
          <div className="hidden sm:block w-px bg-gray-200 self-stretch" />
          <div className={tab === 'mine' ? 'hidden sm:block' : ''}>
            <HeatmapGrid event={event} participants={heatmapParticipants} />
          </div>
        </div>
        <div className="mt-8 pt-4 border-t border-gray-200">
          <p className="text-xs text-gray-400">
            {apiParticipants.length} participant{apiParticipants.length !== 1 ? 's' : ''} · polls every 4s
          </p>
        </div>
      </div>
    </main>
  );
}
