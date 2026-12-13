import { useEffect, useRef, useState } from "react";
import type { Diagnostic } from "../diagnostics/schema";
import { importDiagnostic } from "../diagnostics/redact";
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
        before inspection.
      </p>
      <form
        autoComplete="off"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const file = data.get("file") as File;
          const paste = String(data.get("paste")).trim();
          if (Boolean(file.name) === Boolean(paste))
            return setError("Provide either a file or pasted JSON.");
          setBusy(true);
          try {
            const trace = importDiagnostic(
              paste || (await file.text()),
              String(data.get("keys")).split(",").filter(Boolean),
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
