import { EventForm } from '@/components/event-form/EventForm';

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Wordmark */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            when.
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            Find a time that works — no account needed.
          </p>
        </div>

        <EventForm />
      </div>
    </main>
  );
}
