import { it, expect } from "vitest";
import { compareDiagnostics } from "./compare";
import { importDiagnostic } from "./redact";
import sample from "../../examples/orders.json";
const base = importDiagnostic(JSON.stringify(sample));
function trace(body: typeof base.request.body) {
  return { ...base, request: { ...base.request, body } };
}
it("distinguishes missing, null and type changes across messages", () => {
  const a = trace([{ x: null, y: 1 }]);
  const b = trace([{ y: "1", z: false }]);
  b.response = { ...b.response, status: 400 };
  expect(compareDiagnostics(a, b).map((c) => [c.kind, c.path])).toEqual([
    ["Removed", "/request/body/0/x"],
    ["Modified", "/request/body/0/y"],
    ["Added", "/request/body/0/z"],
    ["Modified", "/response/status"],
  ]);
});
it("escapes paths, ignores exact fields and prunes ignored descendants", () => {
  const a = trace({ "a/~": 0, t: 1 });
  const b = trace({ "a/~": 1, t: 2, extra: [{ t: 3, id: 5 }] });
  expect(compareDiagnostics(a, b, ["t", "/request/body/a~1~0"])).toEqual([
    { kind: "Added", path: "/request/body/extra", after: [{ id: 5 }] },
  ]);
  expect(compareDiagnostics(a, b)[0].path).toBe("/request/body/a~1~0");
});
it("ignores object order and trace metadata and handles inherited names", () => {
  expect(
    compareDiagnostics(trace({ a: 1, b: 2 }), {
      ...trace({ b: 2, a: 1 }),
      durationMs: 5,
    }),
  ).toEqual([]);
  expect(compareDiagnostics(trace({}), trace({ constructor: 1 }))[0].kind).toBe(
    "Added",
  );
  expect(compareDiagnostics(trace([]), trace({}))[0].kind).toBe("Modified");
});
