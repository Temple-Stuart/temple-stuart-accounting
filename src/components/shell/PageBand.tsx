/**
 * PageBand — THE BAND OVER EVERY SIGNED-IN PAGE (FRAME-01, Alex, 2026-12-29): the page's name in the serif, the short phrases
 * under it with a dot between two, and, when it is handed any, its controls at the right. The shell says the words
 * (src/lib/shellFrame.ts bandOf, through src/components/ui/AppLayout.tsx); the Dashboard says its own and hands its dates
 * (src/components/home/HomeBanner.tsx).
 *
 * It holds no state and no picture: the plaid under the navy is drawn by the stylesheet beside this file (frame.css). The
 * dots are for the eye alone. A band with no phrases draws no line, and one that is handed no controls keeps no room for them.
 */
import { Fragment, type ReactNode } from 'react';

export default function PageBand({ title, line, children }: { title: string; line: readonly string[]; children?: ReactNode }) {
  return (
    <div className="fr-band" data-page-band={title}>
      <div className="fr-band__in">
        <div className="fr-band__words">
          <h1 className="fr-band__title">{title}</h1>
          {line.length > 0 && (
            <p className="fr-band__line" data-page-band-line>
              {line.map((phrase, i) => (
                <Fragment key={phrase}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{phrase}</span>
                </Fragment>
              ))}
            </p>
          )}
        </div>
        {children !== undefined && <div className="fr-band__controls">{children}</div>}
      </div>
    </div>
  );
}
