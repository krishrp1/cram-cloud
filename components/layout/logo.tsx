// The wordmark: "Cram" sits on a stroke of amber highlighter, the same mark
// the landing page draws across its headline.
export function Logo({ className }: { className?: string }) {
  return (
    <span className={`font-heading text-lg font-semibold tracking-tight whitespace-nowrap ${className ?? ""}`}>
      <span className="relative isolate">
        Cram
        <span aria-hidden className="bg-cta/45 absolute inset-x-[-0.12em] bottom-[0.08em] -z-10 h-[0.5em] -skew-x-6 rounded-[2px]" />
      </span>{" "}
      Cloud
    </span>
  );
}
