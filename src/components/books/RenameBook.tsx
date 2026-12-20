'use client';

/**
 * RenameBook — BOOKNAME-01 (2026-12-20): a book's Rename box, in its section on the Chart of accounts page
 * (src/app/chart-of-accounts/page.tsx). The name in an input, Save and Cancel, in the classes of the page's
 * own inline edit of a name (bookkeeping/COAManagementTable.tsx, an account's rename). Save sends the one
 * write (bookWrites.ts renameBook — PATCH /api/entities). A refusal is said beside the box in the route's own
 * words, and nothing else on the page moves: the section's title is the page's, read from /api/entities, and only a
 * save moves it. A save hands the page its own reload (onSaved), so every title reads the saved name. Cancel
 * puts the book's saved name back in the input and clears the words. React state only — no storage, no URL.
 */

import { useState } from 'react';
import { renameBook } from './bookWrites';

export default function RenameBook({ book, onSaved }: { book: { readonly id: string; readonly name: string }; onSaved: () => void }) {
  const [text, setText] = useState(book.name);
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setRefused(null);
    const answer = await renameBook(book.id, text);
    setBusy(false);
    if (!answer.ok) {
      setRefused(answer.words);
      return;
    }
    onSaved();
  };

  const cancel = () => {
    setText(book.name);
    setRefused(null);
  };

  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5" data-rename-book={book.id}>
      <label htmlFor={`rename-${book.id}`} className="text-[10px] text-text-muted uppercase tracking-wider">Rename</label>
      <input
        id={`rename-${book.id}`}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-64 max-w-full px-1.5 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-brand-purple-deep"
        data-rename-input
      />
      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="px-2 py-1 text-[10px] font-semibold bg-emerald-500 text-white rounded hover:bg-emerald-600 disabled:opacity-50"
        data-rename-save
      >
        {busy ? '...' : 'Save'}
      </button>
      <button
        type="button"
        onClick={cancel}
        className="px-2 py-1 text-[10px] font-medium border border-gray-200 text-text-secondary rounded hover:bg-bg-row"
        data-rename-cancel
      >
        Cancel
      </button>
      {refused !== null && <span className="text-[10px] text-red-500" role="alert" data-rename-refused>{refused}</span>}
    </div>
  );
}
