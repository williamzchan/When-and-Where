'use client';

import { useState, useId } from 'react';

interface NameEntryProps {
  eventId: string;
  onConfirm: (name: string) => void;
}

export function NameEntry({ eventId, onConfirm }: NameEntryProps) {
  const uid = useId();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name.');
      return;
    }
    if (trimmed.length > 50) {
      setError('Name must be under 50 characters.');
      return;
    }

    // Persist in localStorage so refreshing the page restores the name
    localStorage.setItem(`participant-name:${eventId}`, trimmed);
    onConfirm(trimmed);
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-sm mx-auto">
      <h2 className="text-base font-semibold text-gray-900 mb-1">
        What&apos;s your name?
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        No account needed — just enter a display name to mark your availability.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div>
          <label htmlFor={`${uid}-name`} className="sr-only">
            Your name
          </label>
          <input
            id={`${uid}-name`}
            type="text"
            placeholder="e.g. Alex, Jamie, Dr. Kim…"
            value={name}
            onChange={e => {
              setName(e.target.value);
              if (error) setError('');
            }}
            maxLength={50}
            autoFocus
            className={`
              w-full px-3 py-2.5 rounded-lg border text-sm bg-white
              placeholder:text-gray-400 text-gray-900
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
              transition-colors
              ${error ? 'border-red-400 bg-red-50' : 'border-gray-300'}
            `}
          />
          {error && (
            <p className="mt-1.5 text-xs text-red-600">{error}</p>
          )}
        </div>

        <button
          type="submit"
          className="
            w-full py-2.5 px-4 rounded-lg text-sm font-medium
            bg-blue-600 hover:bg-blue-700 active:scale-[0.98]
            text-white cursor-pointer transition-all duration-150
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          "
        >
          View availability grid
        </button>
      </form>
    </div>
  );
}
