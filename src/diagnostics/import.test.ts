import { it, expect, vi } from "vitest";
import { readInput, parseInput } from "./input";
import { importDiagnostic } from "./redact";
import example from "../../examples/orders.json";

it("requires a single source and handles unreadable files", async () => {
  const file = {
    size: 2,
    text: vi.fn().mockRejectedValue(new Error("private details")),
  };
  await expect(readInput(undefined, " ")).rejects.toThrow("Choose");
  await expect(readInput(file, "{}")).rejects.toThrow("one source");
  await expect(readInput(file, "")).rejects.toThrow("Cannot read");
  await expect(readInput(undefined, "{}")).resolves.toBe("{}");
});
it("checks byte limits before reading files and counts UTF-8 bytes for paste", async () => {
  const text = vi.fn();
  await expect(readInput({ size: 2097153, text }, "")).rejects.toThrow("2 MiB");
  expect(text).not.toHaveBeenCalled();
  expect(() => importDiagnostic("€".repeat(700000))).toThrow("2 MiB");
});
it("limits depth and breadth before schema validation", () => {
  expect(() => parseInput("[".repeat(5000) + "]".repeat(5000))).toThrow(
    "64 nesting",
  );
  expect(() => parseInput(JSON.stringify(Array(10000).fill(null)))).toThrow(
    "10,000",
  );
  expect(parseInput("[".repeat(64) + "]".repeat(64))).toBeDefined();
  expect(() => parseInput("  ")).toThrow("Empty");
  expect(() => parseInput("1e999")).toThrow("range");
});
it("gives a field-specific error without quoting input", () => {
  const request = { ...example.request, url: "private" };
  expect(() =>
    importDiagnostic(JSON.stringify({ ...example, request })),
  ).toThrow(/^request.url — Use an absolute HTTP or HTTPS URL\.$/);
});
it("masks mixed case and uncommon secret names in nested arrays and headers", () => {
  const request = {
    ...example.request,
    headers: { "PrOxY-AuThOrIzAtIoN": "private", "x-auth": "private" },
    body: [
      [
        {
          pRiVaTe_Key: "private",
          "Access-Token": "private",
          passphrase: "private",
          vendorProof: "private",
          publicId: "ok",
        },
      ],
    ],
  };
  const result = importDiagnostic(JSON.stringify({ ...example, request }), [
    "Vendor_proof",
  ]);
  expect(JSON.stringify(result)).not.toContain('"private"');
  expect(JSON.stringify(result)).toContain("publicId");
});
it("handles repeated encoded query keys, encoded credentials and custom keys", () => {
  const request = {
    ...example.request,
    url: "https://example.test/?%74oken=a%2Fb&token=c&CODE=d&note=Bearer%20hidden&Vendor_Id=e&keep=1&keep=2",
  };
  const result = importDiagnostic(JSON.stringify({ ...example, request }), [
    "vendorId",
  ]);
  const query = new URL(result.request.url).searchParams;
  expect([...query.values()]).toEqual([
    "[REDACTED]",
    "[REDACTED]",
    "[REDACTED]",
    "Bearer [REDACTED]",
    "[REDACTED]",
    "1",
    "2",
  ]);
});
