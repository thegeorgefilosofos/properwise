// Το `next/link` για τον πάγκο της σύνδεσης: απλός σύνδεσμος, χωρίς δρομολογητή.
import type React from 'react';
export default function Link({ href, prefetch: _p, replace: _r, scroll: _s, ...rest }: { href: string | { pathname?: string } } & Record<string, unknown>) {
  const h = typeof href === 'string' ? href : href?.pathname ?? '#';
  return <a href={h} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)} />;
}
