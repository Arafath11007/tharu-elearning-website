"use client";

/** The line stops part way. Nothing here may need the API or any data. `retry` loads the page again. */
export function PageError({ retry }: { retry: () => void }) {
  return (
    <div className="error-page">
      <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path pathLength="1" d="M0 120L60 96L110 128L170 70L220 104L280 84L330 140L390 112L440 132L500 92L560 118" />
      </svg>
      <div className="page">
        <h1 className="type-page-long">This page did not load</h1>
        <p className="mt-4">The problem may be your connection or this site. Try again in a moment.</p>
        <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <button type="button" className="button" onClick={retry}>Try again</button>
          {/* A full load, because the app itself may be what failed. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="standalone">Go to the home page</a>
        </p>
      </div>
    </div>
  );
}
