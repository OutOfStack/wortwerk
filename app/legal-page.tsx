import Link from 'next/link';
import type { ReactNode } from 'react';

const contact = 'outofstack.inqueries@outlook.com';

export default function LegalPage({ title, summary, children, privacy = false }: {
  title: string; summary: string; children: ReactNode; privacy?: boolean;
}) {
  return <main className="legal-page">
    <header>
      <Link className="brand" href="/" prefetch={false}><span>W</span>Wortwerk</Link>
      <a href={privacy ? '/terms' : '/privacy'}>{privacy ? 'Terms of service' : 'Privacy policy'}</a>
    </header>
    <article>
      <header>
        <p className="eyebrow">Updated <time dateTime="2026-12-27">27 December 2026</time></p>
        <h1>{title}</h1>
        <p>{summary}</p>
      </header>
      <div className="legal-body">
        {children}
        <section>
          <h2>{privacy ? 'Your rights and requests' : 'Questions about these terms'}</h2>
          <p>
            {privacy
              ? 'To ask about your data or request access, a correction, a copy or deletion of your account and progress, email '
              : 'For questions about using Wortwerk or to report a problem, email '}
            <a href={`mailto:${contact}`}>{contact}</a>.
            {privacy && ' We may need to verify that the account is yours. Never send a password or sign-in code.'}
          </p>
          {privacy && <p>Depending on where you live, you may also have the right to object to or restrict how we use your data and to contact your local data protection authority.</p>}
        </section>
      </div>
    </article>
    <footer><Link className="primary" href="/" prefetch={false}>Back to Wortwerk</Link></footer>
  </main>;
}
