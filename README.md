# MxTrace

Inspect a Mendix REST exchange in your browser. MxTrace uses synthetic examples on startup. It has no backend, telemetry, credential prompts or request replay. Compare is a placeholder.

## Run locally

Use Node.js 24 and npm. Installation needs access to the npm registry.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For a production bundle, run `npm run build` and serve `dist/` locally with `npm run preview`. Use the production bundle for real data to avoid development tooling.

## Inspect a trace

1. Select the example GET for customers and inspect its 401 response. Switch the request to Headers to see how authorization is masked.
2. Choose **Import JSON**. Select [orders.json](examples/orders.json) or paste its contents. Enter `customerId` as an additional sensitive key.
3. Choose **Import trace**. Check that the request body masks the customer ID and the response shows the new order. Filter by URL, method or status. Times display in UTC.

## Data contract

Each file contains one MxTrace object. Map a captured REST call to these fields locally. Native Mendix logs need conversion. The example X-Microflow header illustrates optional custom metadata.

| Field                             | Required value                                                                      |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| request.method                    | Uppercase HTTP method listed in the schema                                          |
| request.url                       | Absolute HTTP or HTTPS URL                                                          |
| response.status                   | Integer from 100 through 599                                                        |
| request.headers, response.headers | Objects mapping header names to strings. Use {} for none                            |
| request.body, response.body       | JSON values. Use null for an empty body and structured objects for nested redaction |
| durationMs                        | Nonnegative number in milliseconds                                                  |
| timestamp                         | ISO 8601 date and time with Z or numeric offset                                     |
| environment                       | Nonblank string                                                                     |

[Runtime schemas](src/diagnostics/schema.ts) define the TypeScript types and reject extra envelope fields. Run `npm run schema` after changes to regenerate the [JSON Schema](diagnostic.schema.json). Browser validation also trims names and checks the URL protocol.

## Privacy and limits

The file reader and paste field temporarily hold raw input in memory. Cancel or close the dialog to discard a failed import. After validation only sanitized traces enter dashboard state. Reload to clear imported traces. MxTrace writes no imports to storage, logs or the network. Original files and the system clipboard remain under your control.

[redact](src/diagnostics/redact.ts) masks authorization, cookie, token, API key, password, credential, session ID and secret fields across headers, nested objects, arrays and URL query parameters. It removes URL credentials and fragments and masks the code query parameter. Extra keys are comma-separated and apply to the current import. Matching ignores case, spaces, underscores and hyphens.

Review data before importing or sharing. Arbitrary secrets in text, URL paths, encoded strings or unfamiliar fields can remain visible. Very large documents can slow the browser. No Mendix credentials are needed.

## Contribute

Run `npm test` for Vitest and `npm run build` for strict type checking and bundling. Keep fixtures synthetic. CI checks schema generation, tests and build on pushes and pull requests.

MIT licensed. See [LICENSE](LICENSE).
