const maxBytes = 2 * 1024 * 1024;
const tooLarge = "Diagnostic exceeds 2 MiB. Trim the payload before importing.";

export async function readInput(
  file: Pick<File, "size" | "text"> | undefined,
  paste: string,
) {
  if (!file && !paste.trim())
    throw new Error("Choose a JSON file or paste a diagnostic.");
  if (!file) return paste;
  if (paste.trim())
    throw new Error("Choose one source. Clear the file or the pasted JSON.");
  if (file.size > maxBytes) throw new Error(tooLarge);
  try {
    return await file.text();
  } catch {
    throw new Error("Cannot read the file. Select it again or paste the JSON.");
  }
}

export function parseInput(text: string): unknown {
  if (
    text.length > maxBytes ||
    new TextEncoder().encode(text).length > maxBytes
  )
    throw new Error(tooLarge);
  if (!text.trim()) throw new Error("Empty diagnostic. Provide a JSON object.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      "Invalid JSON. Check double quotes, commas and closing brackets.",
    );
  }
  // Bound work before recursive Zod validation, masking and rendering.
  let count = 0;
  function check(value: unknown, depth: number) {
    if (++count > 10000)
      throw new Error(
        "More than 10,000 JSON values. Reduce the number of fields or array entries.",
      );
    if (typeof value === "number" && !Number.isFinite(value))
      throw new Error("A number exceeds the supported range.");
    if (value && typeof value === "object") {
      if (depth > 64)
        throw new Error(
          "JSON exceeds 64 nesting levels. Flatten the diagnostic.",
        );
      for (const key in value) {
        if (Object.hasOwn(value, key))
          check((value as Record<string, unknown>)[key], depth + 1);
      }
    }
  }
  check(data, 1);
  return data;
}
