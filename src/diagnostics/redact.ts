import { parseInput } from "./input";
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
      /authorization|cookie|token|password|secret|apikey|sessionid|credential|privatekey|passphrase|passwd|accesskey|signingkey|signature|^auth$|^pwd$|^xauth$/.test(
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
  // URLSearchParams decodes one layer of percent encoding, including key names.
  const params = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    const hidden = sensitive(key) || /^(code|sig|key)$/i.test(key);
    params.append(key, hidden ? mask : cleanText(value));
  }
  url.search = params.toString();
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
  const data = parseInput(text);
  const result = diagnosticSchema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue.path.slice(0, 2).join(".") || "Diagnostic";
    const hints: Record<string, string> = {
      "request.url": "Use an absolute HTTP or HTTPS URL.",
      "request.method": "Use an uppercase HTTP method such as GET or POST.",
      "response.status": "Use an integer from 100 to 599.",
      "request.body": "Provide a JSON value or null for an empty body.",
      "response.body": "Provide a JSON value or null for an empty body.",
      "request.headers":
        "Provide an object with nonblank header names and string values.",
      "response.headers":
        "Provide an object with nonblank header names and string values.",
      timestamp:
        "Use an ISO timestamp with a time zone, e.g. 2026-05-14T10:42:00Z.",
      durationMs: "Provide a nonnegative number of milliseconds.",
      environment: "Provide a nonblank environment name.",
    };
    throw new Error(
      path +
        " — " +
        (issue.code === "unrecognized_keys"
          ? "Remove unexpected fields."
          : (hints[path] ?? issue.message)),
    );
  }
  return redact(result.data, keys);
}
