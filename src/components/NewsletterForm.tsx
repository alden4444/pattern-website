import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { company, upgrade } from '../data/patternContent';
import { buttonClasses } from './ButtonLink';

type FormStatus =
  | { kind: 'idle' }
  | { kind: 'submitting' }
  | { kind: 'error'; message: string }
  | { kind: 'success'; message: string };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(email: string): string | null {
  if (email.length === 0) return 'Enter your email address to subscribe.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter an email address in the format name@company.com.';
  return null;
}

/**
 * Sends the subscription to `VITE_NEWSLETTER_ENDPOINT` when one is configured.
 * Without an endpoint, opens a pre-filled email to Pattern so no request is ever silently dropped.
 */
async function subscribe(email: string): Promise<'posted' | 'mailto'> {
  const endpoint = import.meta.env.VITE_NEWSLETTER_ENDPOINT;

  if (endpoint) {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    if (!response.ok) throw new Error(`Newsletter endpoint responded with ${response.status}`);
    return 'posted';
  }

  const subject = encodeURIComponent('Newsletter subscription');
  const body = encodeURIComponent(`Please add ${email} to the Pattern newsletter.`);
  window.location.href = `${company.emailHref}?subject=${subject}&body=${body}`;
  return 'mailto';
}

export function NewsletterForm() {
  const inputId = useId();
  const messageId = useId();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<FormStatus>({ kind: 'idle' });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    const problem = validate(trimmed);

    if (problem) {
      setStatus({ kind: 'error', message: problem });
      return;
    }

    setStatus({ kind: 'submitting' });
    try {
      const method = await subscribe(trimmed);
      setEmail('');
      setStatus({
        kind: 'success',
        message:
          method === 'posted'
            ? `Subscribed. Pattern updates will go to ${trimmed}.`
            : `Your email app is opening with a subscription request for ${trimmed}. Send it to finish subscribing.`,
      });
    } catch {
      setStatus({
        kind: 'error',
        message: `The subscription didn’t go through. Try again, or email ${company.email}.`,
      });
    }
  };

  const isError = status.kind === 'error';
  const message = status.kind === 'error' || status.kind === 'success' ? status.message : '';

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <input
          id={inputId}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          spellCheck={false}
          placeholder="name@company.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (status.kind === 'error') setStatus({ kind: 'idle' });
          }}
          aria-invalid={isError}
          aria-describedby={messageId}
          className={`min-w-0 flex-1 rounded-xs border bg-surface px-3.5 py-[11px] text-sm text-ink placeholder:text-ink-muted transition-colors duration-150 focus-visible:border-primary focus-visible:outline-offset-0 motion-reduce:transition-none ${
            isError ? 'border-ink' : 'border-hairline hover:border-ink-muted'
          }`}
        />
        <button type="submit" className={buttonClasses('primary', 'md')} disabled={status.kind === 'submitting'}>
          {status.kind === 'submitting' ? 'Subscribing…' : upgrade.submitLabel}
        </button>
      </div>

      <p
        id={messageId}
        aria-live="polite"
        className={`min-h-[1.5em] text-xs leading-[1.5] ${isError ? 'font-medium text-ink' : 'text-ink-muted'}`}
      >
        {message}
      </p>
    </form>
  );
}
