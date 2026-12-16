"use client";

/** The words for an unexpected error. `retry` loads the page again. */
export function PageError({ retry }: { retry: () => void }) {
  return (
    <div className="page pt-12 pb-18 md:pt-18 md:pb-24">
      <h1 className="type-title">This page did not load</h1>
      <p className="type-lead mt-4">Your connection may have dropped. Try again in a moment.</p>
      <button type="button" className="button mt-6" onClick={retry}>Try again</button>
    </div>
  );
}
