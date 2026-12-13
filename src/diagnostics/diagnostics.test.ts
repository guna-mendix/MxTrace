import { expect, it } from "vitest";
import sample from "../../examples/orders.json";
import { diagnosticSchema } from "./schema";
import { importDiagnostic, redact } from "./redact";

const trace = diagnosticSchema.parse(sample);
it("accepts all example files", () => {
  const files = import.meta.glob("../../examples/*.json", {
    eager: true,
    import: "default",
  });
  expect(Object.keys(files).length).toBeGreaterThan(1);
  for (const item of Object.values(files))
    expect(diagnosticSchema.safeParse(item).success).toBe(true);
});
it.each([
  { durationMs: -1 },
  { timestamp: "2026-02-30T00:00:00Z" },
  { environment: " " },
  { request: { ...trace.request, url: "file:///x" } },
  { request: { ...trace.request, method: "READ" } },
  { request: { ...trace.request, headers: { Accept: 42 } } },
  { response: { ...trace.response, status: 600 } },
  { response: { ...trace.response, status: 99 } },
  { response: { ...trace.response, body: undefined } },
  { extra: true },
])("rejects invalid field %#", (patch) => {
  expect(diagnosticSchema.safeParse({ ...trace, ...patch }).success).toBe(
    false,
  );
});
it("reports paths and handles bad syntax", () => {
  expect(() => importDiagnostic("{")).toThrow("Invalid JSON");
  expect(() =>
    importDiagnostic(JSON.stringify({ ...trace, durationMs: "10" })),
  ).toThrow("durationMs");
});
it("masks credentials across both messages without mutating input", () => {
  const data = structuredClone(trace);
  data.request.url =
    "https://private:private@example.test/path?access_token=private&limit=3#private";
  data.request.headers = {
    AUTHORIZATION: "private",
    Cookie: "private",
    "X-API-Key": "private",
  };
  data.response.headers = {
    "Set-Cookie": "private",
    "x-auth-token": "private",
  };
  data.request.body = [
    { email: "private", data: { refreshToken: "private", name: "Ada" } },
  ];
  data.response.body = { note: "Bearer private", password: "private" };
  const safe = redact(data, ["Email"]);
  expect(JSON.stringify(safe)).not.toContain("private");
  expect(safe.request.url).toContain("limit=3");
  expect(safe.request.body).toEqual([
    { email: "[REDACTED]", data: { refreshToken: "[REDACTED]", name: "Ada" } },
  ]);
  expect(data.request.headers.Cookie).toBe("private");
});
it("sanitizes on import", () => {
  expect(
    importDiagnostic(JSON.stringify(sample)).request.headers.Authorization,
  ).toBe("[REDACTED]");
});
