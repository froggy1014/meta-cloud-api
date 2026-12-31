import * as React from "react";

type IconProps = React.SVGProps<SVGSVGElement>;

// ─── Header placeholders ──────────────────────────────────────────────────────

export function ImagePlaceholderIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M22 4.5h56A17.5 17.5 0 0 1 95.5 22v56A17.5 17.5 0 0 1 78 95.5H22A17.5 17.5 0 0 1 4.5 78V22A17.5 17.5 0 0 1 22 4.5zM12.8 70.5L31.6 54.5 49 71l5-4.5-7-8.5L71 38l16.5 14V22a9.5 9.5 0 0 0-9.5-9.5H22a9.2 9.2 0 0 0-9.2 9.5z"
      />
      <circle cx="33.5" cy="33.5" r="10.5" />
    </svg>
  );
}

export function VideoPlaceholderIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M50 2a48 48 0 1 0 0 96 48 48 0 0 0 0-96zM38 33v34a2.5 2.5 0 0 0 4 2l26-17a2.5 2.5 0 0 0 0-4L42 31a2.5 2.5 0 0 0-4 2z"
      />
    </svg>
  );
}

export function DocumentPlaceholderIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M17 0h66a9 9 0 0 1 9 9v82a9 9 0 0 1-9 9H17a9 9 0 0 1-9-9V9a9 9 0 0 1 9-9zM29 17a4 4 0 0 0 0 8h42a4 4 0 0 0 0-8zM29 33.5a4 4 0 0 0 0 8h42a4 4 0 0 0 0-8zM29 50a4 4 0 0 0 0 8h26a4 4 0 0 0 0-8z"
      />
    </svg>
  );
}

export function LocationPlaceholderIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 100 100" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        d="M50 0a39.5 39.5 0 0 0-39.5 39.5C10.5 66 35 84 47 98a4 4 0 0 0 6 0c12-14 36.5-32 36.5-58.5A39.5 39.5 0 0 0 50 0zM50 24.5a15 15 0 1 1 0 30 15 15 0 0 1 0-30z"
      />
    </svg>
  );
}

// ─── Button icons ─────────────────────────────────────────────────────────────

export function ExternalLinkIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12.5 6H9.5A3.5 3.5 0 0 0 6 9.5v17A3.5 3.5 0 0 0 9.5 30h17a3.5 3.5 0 0 0 3.5-3.5v-3M20 6h10v10M30 6L18 18" />
    </svg>
  );
}

export function PhoneIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
    </svg>
  );
}

export function ReplyIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M10 9V5l-7 7 7 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z" />
    </svg>
  );
}

export function FlowIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 26 30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M17.5 2H3a2 2 0 0 0-2 2v18M8 8h15a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z" />
    </svg>
  );
}
