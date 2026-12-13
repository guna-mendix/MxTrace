import { useMemo, useState } from "react";
import { compareDiagnostics } from "../diagnostics/compare";
import type { Diagnostic } from "../diagnostics/schema";

const pageSize = 50;
export function Compare({
  traces,
  active,
  imports,
}: {
  traces: Diagnostic[];
  active: number;
  imports: number;
}) {
  const [left, setLeft] = useState(active);
  const [right, setRight] = useState(active === 0 ? 1 : 0);
  const [ignore, setIgnore] = useState("");
  const [page, setPage] = useState(0);
  const changes = useMemo(
    () =>
      compareDiagnostics(
        traces[left],
        traces[right],
        ignore
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    [traces, left, right, ignore],
  );
  function picker(
    label: string,
    index: number,
    select: (index: number) => void,
  ) {
    return (
      <label>
        {label}
        <select
          value={index}
          onChange={(event) => {
            select(Number(event.target.value));
            setPage(0);
          }}
        >
          {traces.map(({ request, response, environment }, i) => (
            <option key={i} value={i}>
              {i < imports ? "Import " + (imports - i) : "Example"} ·{" "}
              {request.method} {new URL(request.url).pathname} ·{" "}
              {response.status} · {environment}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="comparison">
      <div className="intro">
        <div>
          <h2>Compare traces</h2>
          <p>
            Review changes from Before to After across requests and responses.
          </p>
        </div>
      </div>
      <section className="choices">
        {picker("Before", left, setLeft)}
        {picker("After", right, setRight)}
        <label>
          Ignore fields or exact JSON Pointer paths (comma-separated)
          <input
            placeholder="timestamp, /response/headers/X-Request-ID"
            value={ignore}
            onChange={(event) => {
              setIgnore(event.target.value);
              setPage(0);
            }}
          />
        </label>
      </section>
      <h2 role="status">
        {left === right
          ? "Select two different traces."
          : changes.length
            ? changes.length +
              " " +
              (changes.length === 1 ? "change" : "changes")
            : "No differences in the compared fields."}
      </h2>
      {changes
        .slice(page * pageSize, (page + 1) * pageSize)
        .map(({ kind, path, before, after }) => (
          <section className="difference" key={path}>
            <h3>
              <strong
                className={
                  kind === "Removed"
                    ? "error"
                    : kind === "Added"
                      ? "ok"
                      : "modified"
                }
              >
                {kind}
              </strong>{" "}
              <code>{path}</code>
            </h3>
            {[before, after].map((value, i) => (
              <div key={i}>
                {i ? "After" : "Before"}
                <pre tabIndex={0}>
                  {value === undefined ? "—" : JSON.stringify(value, null, 2)}
                </pre>
              </div>
            ))}
          </section>
        ))}
      {changes.length > pageSize && (
        <footer>
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          {page + 1} / {Math.ceil(changes.length / pageSize)}
          <button
            disabled={(page + 1) * pageSize >= changes.length}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </footer>
      )}
    </div>
  );
}
