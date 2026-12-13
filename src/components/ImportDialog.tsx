import { useEffect, useRef, useState } from "react";
import type { Diagnostic } from "../diagnostics/schema";
import { importDiagnostic } from "../diagnostics/redact";
import { readInput } from "../diagnostics/input";
export function ImportDialog({
  close,
  accept,
}: {
  close: () => void;
  accept: (trace: Diagnostic) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="title" onCancel={close}>
      <h2 id="title">Import diagnostic</h2>
      <p>
        Choose one JSON file or paste one trace. Sensitive keys are masked
        before inspection. Limit 2 MiB, 64 levels and 10,000 JSON values.
      </p>
      <form
        autoComplete="off"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const file =
            event.currentTarget.querySelector<HTMLInputElement>(
              "input[type=file]",
            )?.files?.[0];
          setError("");
          setBusy(true);
          try {
            const trace = importDiagnostic(
              await readInput(file, String(data.get("paste") ?? "")),
              String(data.get("keys"))
                .split(",")
                .map((key) => key.trim())
                .filter(Boolean),
            );
            if (dialog.current?.isConnected) accept(trace);
          } catch (e) {
            setError(
              e instanceof RangeError
                ? "Reduce JSON nesting."
                : e instanceof Error
                  ? e.message
                  : "Cannot read file.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          JSON file
          <input name="file" type="file" accept=".json,application/json" />
        </label>
        <label>
          Paste JSON
          <textarea
            name="paste"
            spellCheck={false}
            rows={8}
            placeholder='{"request": …, "response": …}'
          />
        </label>
        <label>
          Additional sensitive keys
          <input name="keys" placeholder="email, customerId" />
        </label>
        {error && <p role="alert">{error}</p>}
        <footer>
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="primary" disabled={busy}>
            Import trace
          </button>
        </footer>
      </form>
    </dialog>
  );
}
