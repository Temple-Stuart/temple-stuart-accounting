import { Metadata } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import { SERVICE_TERMS } from '@/lib/serviceTerms';

// SERVICE-PAY-01 (Alex, design canvas, 2026-12-29): the terms of the services on the guest home page, whose card step links to them, each
// part under its own id. The words are src/lib/serviceTerms.ts's; the look is /terms's. PUBLIC under the prefix of /terms: a page of words,
// with no form, no fetch and no database read. The page says what it says to anyone, signed in or not.

export const metadata: Metadata = {
  title: 'Service Terms | Temple Stuart',
  description: 'Service Terms for Temple Stuart',
};

const LINK = 'text-brand-purple hover:underline';

export default function ServiceTermsPage() {
  const { name, updated, intro, parts, questions } = SERVICE_TERMS;
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-4 py-16">
        <h1 className="text-3xl font-light text-text-primary mb-2">{name}</h1>
        <p className="text-sm text-text-muted mb-8">{updated}</p>

        <div className="space-y-6 text-text-secondary text-sm leading-relaxed">
          <p>{intro.before}<Link href={intro.link.href} className={LINK}>{intro.link.words}</Link>{intro.after}</p>

          {parts.map((part) => (
            <Fragment key={part.id}>
              <h2 id={part.id} className="text-terminal-lg font-medium text-text-primary mt-8">{part.name}</h2>
              {part.terms.map((term) => (
                <p key={term.name}><strong className="font-medium text-text-primary">{term.name}</strong> {term.words}</p>
              ))}
            </Fragment>
          ))}

          <p>{questions.before}<a href={`mailto:${questions.email}`} className={LINK}>{questions.email}</a>{questions.after}</p>
        </div>

        <div className="mt-12 pt-8 border-t border-border">
          <Link href="/" className={`text-sm ${LINK}`}>← Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
