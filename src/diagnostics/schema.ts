import { z } from "zod";

const message = {
  headers: z.record(z.string().trim().min(1), z.string()),
  body: z.json(),
};
export const requestSchema = z.strictObject({
  method: z.enum([
    "GET",
    "POST",
    "PUT",
    "PATCH",
    "DELETE",
    "HEAD",
    "OPTIONS",
    "TRACE",
    "CONNECT",
  ]),
  url: z.url({ protocol: /^https?$/ }),
  ...message,
});
export const responseSchema = z.strictObject({
  status: z.int().min(100).max(599),
  ...message,
});
export const diagnosticSchema = z.strictObject({
  request: requestSchema,
  response: responseSchema,
  durationMs: z.number().nonnegative(),
  timestamp: z.iso.datetime({ offset: true }),
  environment: z.string().trim().min(1),
});
export type Diagnostic = z.infer<typeof diagnosticSchema>;
