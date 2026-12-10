import clsx from 'clsx';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Tone = 'stamp' | 'ink' | 'quiet';

export function Stamp({
  tone = 'stamp',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return <button className={clsx('stamp-btn', `stamp-btn--${tone}`, className)} {...props} />;
}

type MarkTone = 'brass' | 'ink' | 'oxblood' | 'amber' | 'leaf';

export function StampMark({ tone = 'ink', children }: { tone?: MarkTone; children: ReactNode }) {
  return <span className={clsx('stamp-mark', `stamp-mark--${tone}`)}>{children}</span>;
}
