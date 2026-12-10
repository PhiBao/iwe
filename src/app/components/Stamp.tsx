import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

type Tone = 'stamp' | 'ink' | 'quiet';

export function Stamp({
  tone = 'stamp',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return <button className={clsx('stamp-btn', `stamp-btn--${tone}`, className)} {...props} />;
}
