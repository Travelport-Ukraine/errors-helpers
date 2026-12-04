export default function getCause(error: unknown): unknown {
  const err = error as { cause?: unknown; causedBy?: unknown } | null | undefined;
  return err?.cause ?? err?.causedBy;
}
