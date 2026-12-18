export default function Logo({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--green-700)" />
      <path d="M9 18c0-6 5-10 14-10-1 9-5 14-11 14-1.2 0-2.2-.3-3-.8L7 23.5l-1.4-1.4 2.3-2.3c-.3-.5-.6-1.1-.6-1.8z" fill="#fff" />
    </svg>
  );
}
