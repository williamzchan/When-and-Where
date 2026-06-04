'use client';

import { useState } from 'react';

interface ShareLinkProps {
  eventId: string;
}

export function ShareLink({ eventId }: ShareLinkProps) {
  const [copied, setCopied] = useState(false);

  // In Sprint 1 this is a mock URL. Sprint 2 this becomes the real deployed URL.
  const url = typeof window !== 'undefined'
    ? `${window.location.origin}/event/${eventId}`
    : `/event/${eventId}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const el = document.createElement('textarea');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
      <span className="text-[11px] text-gray-400 shrink-0">Share:</span>
      <span className="text-xs text-gray-600 truncate flex-1 font-mono">{url}</span>
      <button
        onClick={handleCopy}
        className={`
          shrink-0 text-xs font-medium px-2.5 py-1 rounded-md transition-all duration-150
          ${copied
            ? 'bg-green-100 text-green-700'
            : 'bg-white border border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'
          }
        `}
      >
        {copied ? '✓ Copied' : 'Copy'}
      </button>
    </div>
  );
}
