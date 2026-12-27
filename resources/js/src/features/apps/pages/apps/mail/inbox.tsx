import { Head } from '@inertiajs/react';

/** Presenta los mensajes y filtros de la bandeja de entrada. */
export default function MailInboxPage() {
  return (
    <>
      <Head title="Mail Inbox" />
      <div className="atlantis-card atlantis-dark-card p-6">
        <h1 className="text-2xl font-semibold text-white">Mail Inbox</h1>
      </div>
    </>
  );
}
