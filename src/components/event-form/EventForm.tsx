'use client';

import { useState, useId } from 'react';
import { useRouter } from 'next/navigation';
import type { Event, EventFormValues } from '@/types';

// ─── Constants ────────────────────────────────────────────────────────────────

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const period = i < 12 ? 'AM' : 'PM';
  const display = i % 12 === 0 ? 12 : i % 12;
  return { value: i, label: `${display}:00 ${period}` };
});

// Sensible defaults: today → one week from today, 9am–5pm
function getDefaults(): Pick<EventFormValues, 'startDate' | 'endDate' | 'startHour' | 'endHour'> {
  const today = new Date();
  const nextWeek = new Date(today);
  nextWeek.setDate(today.getDate() + 6);

  const fmt = (d: Date) => d.toISOString().split('T')[0];

  return {
    startDate: fmt(today),
    endDate: fmt(nextWeek),
    startHour: 9,
    endHour: 17,
  };
}

// ─── Validation ───────────────────────────────────────────────────────────────

interface FormErrors {
  name?: string;
  startDate?: string;
  endDate?: string;
  hours?: string;
}

function validate(values: EventFormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Event name is required.';
  } else if (values.name.trim().length > 100) {
    errors.name = 'Event name must be under 100 characters.';
  }

  if (!values.startDate) {
    errors.startDate = 'Start date is required.';
  }

  if (!values.endDate) {
    errors.endDate = 'End date is required.';
  }

  if (values.startDate && values.endDate) {
    const start = new Date(values.startDate);
    const end = new Date(values.endDate);

    if (end < start) {
      errors.endDate = 'End date must be on or after start date.';
    }

    // Guard against massive grids — max 14 days
    const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    if (days > 14) {
      errors.endDate = 'Date range cannot exceed 14 days.';
    }
  }

  if (values.endHour <= values.startHour) {
    errors.hours = 'End time must be after start time.';
  }

  if (values.endHour - values.startHour < 1) {
    errors.hours = 'Time window must be at least 1 hour.';
  }

  return errors;
}

// ─── Event creation ──────────────────────────────────────────────────────────
// POST to the backend API. Returns the event with its server-generated ID.

async function createEventApi(values: EventFormValues): Promise<{ id: string }> {
  const res = await fetch('/api/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name:      values.name.trim(),
      startDate: values.startDate,
      endDate:   values.endDate,
      startHour: values.startHour,
      endHour:   values.endHour,
    }),
  });
  if (!res.ok) throw new Error('Failed to create event.');
  return res.json();
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
      <span aria-hidden="true">↑</span>
      {message}
    </p>
  );
}

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700 mb-1.5">
      {children}
    </label>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function EventForm() {
  const router = useRouter();
  const uid = useId();

  const defaults = getDefaults();
  const [values, setValues] = useState<EventFormValues>({
    name: '',
    startDate: defaults.startDate,
    endDate: defaults.endDate,
    startHour: defaults.startHour,
    endHour: defaults.endHour,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues(prev => ({ ...prev, [key]: value }));
    // Clear the error for this field as the user corrects it
    if (key in errors) {
      setErrors(prev => ({ ...prev, [key]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const errs = validate(values);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const event = await createEventApi(values);
      router.push(`/event/${event.id}`);
    } catch {
      setErrors({ name: 'Failed to create event. Please try again.' });
      setSubmitting(false);
    }
  }

  // Derived: how many days / slots will this event have?
  const dayCount =
    values.startDate && values.endDate
      ? Math.round(
          (new Date(values.endDate).getTime() - new Date(values.startDate).getTime()) /
            86_400_000,
        ) + 1
      : null;

  const slotCount =
    dayCount && values.endHour > values.startHour
      ? dayCount * (values.endHour - values.startHour) * 4
      : null;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-5"
    >
      {/* Event name */}
      <div>
        <Label htmlFor={`${uid}-name`}>Event name</Label>
        <input
          id={`${uid}-name`}
          type="text"
          placeholder="e.g. Team sync, Dinner planning, Book club…"
          value={values.name}
          onChange={e => set('name', e.target.value)}
          maxLength={100}
          autoFocus
          className={`
            w-full px-3 py-2.5 rounded-lg border text-sm bg-white
            placeholder:text-gray-400 text-gray-900
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            transition-colors
            ${errors.name ? 'border-red-400 bg-red-50' : 'border-gray-300'}
          `}
        />
        <FieldError message={errors.name} />
      </div>

      {/* Date range */}
      <div>
        <Label htmlFor={`${uid}-start`}>Date range</Label>
        <div className="flex items-center gap-2">
          <input
            id={`${uid}-start`}
            type="date"
            value={values.startDate}
            onChange={e => set('startDate', e.target.value)}
            className={`
              flex-1 px-3 py-2.5 rounded-lg border text-sm bg-white text-gray-900
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              transition-colors
              ${errors.startDate ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          />
          <span className="text-gray-400 text-sm shrink-0">to</span>
          <input
            id={`${uid}-end`}
            type="date"
            value={values.endDate}
            min={values.startDate}
            onChange={e => set('endDate', e.target.value)}
            className={`
              flex-1 px-3 py-2.5 rounded-lg border text-sm bg-white text-gray-900
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              transition-colors
              ${errors.endDate ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          />
        </div>
        <FieldError message={errors.startDate} />
        <FieldError message={errors.endDate} />
      </div>

      {/* Time window */}
      <div>
        <Label htmlFor={`${uid}-startHour`}>What hours should people fill in?</Label>
        <div className="flex items-center gap-2">
          <select
            id={`${uid}-startHour`}
            value={values.startHour}
            onChange={e => set('startHour', Number(e.target.value))}
            className={`
              flex-1 px-3 py-2.5 rounded-lg border text-sm bg-white text-gray-900
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              transition-colors cursor-pointer
              ${errors.hours ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          >
            {HOUR_OPTIONS.slice(0, 23).map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="text-gray-400 text-sm shrink-0">to</span>
          <select
            id={`${uid}-endHour`}
            value={values.endHour}
            onChange={e => set('endHour', Number(e.target.value))}
            className={`
              flex-1 px-3 py-2.5 rounded-lg border text-sm bg-white text-gray-900
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              transition-colors cursor-pointer
              ${errors.hours ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          >
            {HOUR_OPTIONS.slice(1).map(opt => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <FieldError message={errors.hours} />
      </div>

      {/* Live preview — shows grid dimensions before submit */}
      {slotCount && !errors.endDate && !errors.hours && (
        <div className="rounded-lg bg-blue-50 border border-blue-100 px-3 py-2.5 text-xs text-blue-700">
          {dayCount} day{dayCount !== 1 ? 's' : ''} ×{' '}
          {values.endHour - values.startHour} hours ={' '}
          <span className="font-medium">{slotCount} time slots</span> at 15-min intervals
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={submitting}
        className={`
          w-full py-2.5 px-4 rounded-lg text-sm font-medium
          transition-all duration-150
          ${
            submitting
              ? 'bg-blue-400 text-white cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white cursor-pointer'
          }
          focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        `}
      >
        {submitting ? 'Creating event…' : 'Create event'}
      </button>
    </form>
  );
}
