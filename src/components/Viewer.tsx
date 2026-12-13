import { useState } from "react";
import { ArrowUpRight, ArrowDownLeft } from "lucide-react";
import type { Diagnostic } from "../diagnostics/schema";

export function Viewer({
  title,
  message,
}: {
  title: "Request" | "Response";
  message: Diagnostic["request"] | Diagnostic["response"];
}) {
  const [headers, setHeaders] = useState(false);
  const Icon = title === "Request" ? ArrowUpRight : ArrowDownLeft;
  const lines = JSON.stringify(
    headers ? message.headers : message.body,
    null,
    2,
  ).split("\n");
  return (
    <section className="viewer" aria-label={title}>
      <div className="bar">
        <h2>
          <Icon size={19} />
          {title}
        </h2>
        <button aria-pressed={!headers} onClick={() => setHeaders(false)}>
          Body
        </button>
        <button aria-pressed={headers} onClick={() => setHeaders(true)}>
          Headers ({Object.keys(message.headers).length})
        </button>
      </div>
      <pre tabIndex={0} aria-label={title + (headers ? " headers" : " body")}>
        {lines.map((line, i) => {
          const match = line.match(/^(\s*".*?": )(.*)$/);
          const value = match?.[2] ?? line;
          return (
            <div key={i}>
              <span aria-hidden="true">{i + 1}</span>
              <b>{match?.[1]}</b>
              <em className={value.startsWith('"') ? "string" : "literal"}>
                {value}
              </em>
            </div>
          );
        })}
      </pre>
    </section>
  );
}
