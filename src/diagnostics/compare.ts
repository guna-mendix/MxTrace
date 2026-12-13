import type { Diagnostic } from "./schema";
type Json = Diagnostic["request"]["body"];
export type Change = {
  path: string;
  kind: "Added" | "Removed" | "Modified";
  before?: Json;
  after?: Json;
};

function child(path: string, key: string) {
  return path + "/" + key.replaceAll("~", "~0").replaceAll("/", "~1");
}
function container(value: Json): value is Json[] | Record<string, Json> {
  return value !== null && typeof value === "object";
}

export function compareDiagnostics(
  left: Diagnostic,
  right: Diagnostic,
  ignore: string[] = [],
) {
  const rules = new Set(ignore);
  const changes: Change[] = [];
  // Project both sides first so ignored values cannot appear in a whole-subtree change.
  function project(value: Json, path: string): Json {
    if (!container(value)) return value;
    if (Array.isArray(value))
      return value.map((item, i) => project(item, child(path, String(i))));
    const entries = Object.entries(value).filter(
      ([key]) => !rules.has(key) && !rules.has(child(path, key)),
    );
    return Object.fromEntries(
      entries.map(([key, item]) => [key, project(item, child(path, key))]),
    );
  }
  function visit(
    before: Json | undefined,
    after: Json | undefined,
    path: string,
  ) {
    if (before === after) return;
    if (
      before !== undefined &&
      after !== undefined &&
      container(before) &&
      container(after) &&
      Array.isArray(before) === Array.isArray(after)
    ) {
      const a = before as Record<string, Json>;
      const b = after as Record<string, Json>;
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
        visit(
          Object.hasOwn(a, key) ? a[key] : undefined,
          Object.hasOwn(b, key) ? b[key] : undefined,
          child(path, key),
        );
      }
      return;
    }
    changes.push({
      path,
      before,
      after,
      kind:
        before === undefined
          ? "Added"
          : after === undefined
            ? "Removed"
            : "Modified",
    });
  }
  function messages({ request, response }: Diagnostic) {
    return project({ request, response }, "");
  }
  visit(messages(left), messages(right), "");
  return changes;
}
