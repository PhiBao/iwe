import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps) => ({
  width: 16,
  height: 16,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...props,
});

export function ReceiptIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 1.8h9v12.4l-2.2-1.4-2.3 1.4-2.3-1.4-2.2 1.4z" />
      <path d="M5.8 5h4.4M5.8 7.6h4.4M5.8 10.2h2.6" />
    </svg>
  );
}

export function ChatIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2 3h12v8H7l-3.5 2.8V11H2z" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.5 8.5l3.4 3.4 7.6-8" />
    </svg>
  );
}

export function XIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
    </svg>
  );
}

export function SealIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="6.8" r="4.3" />
      <path d="M5.6 10.2L4.4 14.5l3.6-1.7 3.6 1.7-1.2-4.3" />
      <path d="M6.2 6.8l1.3 1.3 2.4-2.5" />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M2.5 8h11M9.5 4l4 4-4 4" />
    </svg>
  );
}

export function CopyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5" y="5" width="8.5" height="9" rx="1" />
      <path d="M10.8 5V3.5A1.5 1.5 0 0 0 9.3 2H3.5A1.5 1.5 0 0 0 2 3.5v7a1.5 1.5 0 0 0 1.5 1.5H5" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 2.5v11M2.5 8h11" />
    </svg>
  );
}
