import { diagnosticSchema, type Diagnostic } from "./schema";

const mask = "[REDACTED]";
const normalize = (key: string) => key.toLowerCase().replace(/[-_\s]/g, "");
type Json = Diagnostic["request"]["body"];

export function redact(
  trace: Diagnostic,
  extraKeys: string[] = [],
): Diagnostic {
  const custom = new Set(extraKeys.map(normalize));
  function sensitive(key: string) {
    const name = normalize(key);
    return (
      custom.has(name) ||
      /authorization|cookie|token|password|secret|apikey|sessionid|credential/.test(
        name,
      )
    );
  }
  function cleanText(value: string) {
    return value.replace(/\b(Bearer|Basic)\s+[^\s,;]+/gi, "$1 " + mask);
  }
  function clean(value: Json): Json {
    if (Array.isArray(value)) return value.map(clean);
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, item]) => [
          key,
          sensitive(key) ? mask : clean(item),
        ]),
      );
    }
    return typeof value === "string" ? cleanText(value) : value;
  }
  function headers(input: Record<string, string>) {
    return Object.fromEntries(
      Object.entries(input).map(([key, value]) => [
        key,
        sensitive(key) ? mask : cleanText(value),
      ]),
    );
  }
  const url = new URL(trace.request.url);
  url.username = "";
  url.password = "";
  url.hash = "";
  for (const key of new Set(url.searchParams.keys())) {
    if (sensitive(key) || key === "code") url.searchParams.set(key, mask);
  }
  const { request, response } = trace;
  return {
    ...trace,
    environment: cleanText(trace.environment),
    request: {
      ...request,
      url: url.href,
      headers: headers(request.headers),
      body: clean(request.body),
    },
    response: {
      ...response,
      headers: headers(response.headers),
      body: clean(response.body),
    },
  };
}

export function importDiagnostic(text: string, keys: string[] = []) {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      "Invalid JSON. Check double quotes, commas and closing brackets.",
    );
  }
  const result = diagnosticSchema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue.path.slice(0, 2).join(".") || "Diagnostic";
    throw new Error(
      path +
        " — " +
        (issue.code === "unrecognized_keys"
          ? "Remove unexpected fields."
          : issue.message),
    );
  }
  return redact(result.data, keys);
}
