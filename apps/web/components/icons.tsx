export function Cross() {
  return <svg className="cross" viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M5 5l10 10M15 5L5 15" /></svg>;
}

/** Two candles, one solid and one open. */
export function LogoMark() {
  return (
    <svg viewBox="0 0 22 22" aria-hidden="true" focusable="false">
      <path className="logo-wick" d="M6 1v20" />
      <rect className="logo-fall" x="1" y="5" width="10" height="12" />
      <rect className="logo-rise" x="12" y="1" width="9" height="20" />
    </svg>
  );
}
