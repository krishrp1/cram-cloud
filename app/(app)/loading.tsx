// Shown the instant a link is clicked, while the server renders the page.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="h-8 w-56 rounded-md bg-muted animate-pulse motion-reduce:animate-none" />
      <div className="mt-3 h-4 w-80 max-w-full rounded bg-muted animate-pulse motion-reduce:animate-none" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-28 rounded-lg bg-muted animate-pulse motion-reduce:animate-none" />
        ))}
      </div>
    </div>
  );
}
