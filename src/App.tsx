import { useState } from "react";
import {
  Activity,
  ShieldCheck,
  Upload,
  GitCompare,
  Braces,
  Clock3,
  Layers,
  CalendarDays,
  ListFilter,
} from "lucide-react";
import { Viewer } from "./components/Viewer";
import { ImportDialog } from "./components/ImportDialog";
import { importDiagnostic } from "./diagnostics/redact";
import orders from "../examples/orders.json";
import customers from "../examples/customers.json";
import inventory from "../examples/inventory.json";
import payments from "../examples/payments.json";
import products from "../examples/products.json";

const examples = [orders, customers, inventory, payments, products].map(
  (item) => importDiagnostic(JSON.stringify(item)),
);
const reasons: Record<number, string> = {
  200: "OK",
  201: "Created",
  204: "No Content",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  422: "Unprocessable Content",
  500: "Internal Server Error",
};
function Status({ code, full = false }: { code: number; full?: boolean }) {
  return (
    <strong className={code >= 400 ? "error" : "ok"}>
      {code} {full && reasons[code]}
    </strong>
  );
}
export default function App() {
  const [traces, setTraces] = useState(examples);
  const [active, select] = useState(0);
  const [compare, setCompare] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, search] = useState("");
  const trace = traces[active];
  const { request, response } = trace;
  const filtered = traces
    .map((item, index) => ({ item, index }))
    .filter(({ item }) =>
      [item.request.method, item.request.url, item.response.status]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
  return (
    <>
      <header>
        <div className="wrap">
          <h1>
            <Activity />
            MxTrace
          </h1>
          <nav>
            <button aria-pressed={!compare} onClick={() => setCompare(false)}>
              <Braces />
              Inspector
            </button>
            <button aria-pressed={compare} onClick={() => setCompare(true)}>
              <GitCompare />
              Compare
            </button>
          </nav>
          <small>
            <ShieldCheck />
            Local only
          </small>
        </div>
      </header>
      <main className="wrap">
        {compare ? (
          <section className="empty">
            <GitCompare />
            <h2>Trace comparison</h2>
            <p>Comparison is planned for a future release.</p>
            <button onClick={() => setCompare(false)}>
              Return to inspector
            </button>
          </section>
        ) : (
          <>
            <div className="intro">
              <div>
                <h2>REST inspector</h2>
                <p>Inspect Mendix REST requests and responses.</p>
              </div>
              <button className="primary" onClick={() => setOpen(true)}>
                <Upload />
                Import JSON
              </button>
            </div>
            <div className="layout">
              <aside>
                <h2>
                  Traces <small>{filtered.length}</small>
                </h2>
                <label className="filter">
                  <ListFilter />
                  <input
                    type="search"
                    aria-label="Filter traces"
                    placeholder="Filter traces…"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                {!filtered.length && <p>No matching traces</p>}
                {filtered.map(({ item, index }) => (
                  <button
                    className="row"
                    key={index}
                    aria-pressed={index === active}
                    onClick={() => select(index)}
                  >
                    <div>
                      <b className={item.request.method}>
                        {item.request.method}
                      </b>
                      <Status code={item.response.status} />
                    </div>
                    <code>{new URL(item.request.url).pathname}</code>
                    <div>
                      {index < traces.length - examples.length
                        ? "Imported"
                        : "Example"}{" "}
                      · {new Date(item.timestamp).toISOString().slice(11, 19)}{" "}
                      UTC<span>{item.durationMs} ms</span>
                    </div>
                  </button>
                ))}
              </aside>
              <article aria-label="Selected trace">
                <section className="summary">
                  <div>
                    <b className={request.method}>{request.method}</b>
                    <code>{request.url}</code>
                    <Status code={response.status} full />
                  </div>
                  <div className="meta">
                    <span>
                      <Clock3 />
                      {trace.durationMs} ms
                    </span>
                    <span>
                      <Layers />
                      {trace.environment}
                    </span>
                    <span>
                      <CalendarDays />
                      {new Date(trace.timestamp)
                        .toISOString()
                        .slice(0, 19)
                        .replace("T", " ")}{" "}
                      UTC
                    </span>
                  </div>
                </section>
                <Viewer title="Request" message={request} />
                <Viewer title="Response" message={response} />
              </article>
            </div>
          </>
        )}
      </main>
      {open && (
        <ImportDialog
          close={() => setOpen(false)}
          accept={(item) => {
            setTraces([item, ...traces]);
            select(0);
            search("");
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
