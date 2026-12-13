# MxTrace

Inspect a Mendix REST exchange in your browser. MxTrace uses synthetic examples on startup. It has no backend, telemetry, credential prompts or request replay. Compare two traces locally to find changes in a request or response.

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

## Compare two traces

Import the orders example again with the same sensitive keys and change the quantity in your pasted copy. Open **Compare** and choose **Import 1** as Before and **Import 2** as After. You can also choose any bundled example.

- Compare checks the sanitized request and response, including headers, URL, method and status. It skips the surrounding environment, duration and timestamp.
- Added means present only in After. Removed means present only in Before. Modified includes type changes. A dash indicates absence, distinct from JSON null. Whole added or removed subtrees appear once. Results show 50 changes per page.
- Ignore fields by case-sensitive name anywhere, or specify an exact object field such as `/request/body/items/0/id`. Separate entries with commas. For example, try `updatedAt, /response/headers/X-Request-ID`. Paths use JSON Pointer escaping (`~1` for slash and `~0` for tilde). Rules apply while Compare is open. They do not redact Inspector data.
- Object key order is irrelevant. Array positions are significant, so inserting a row can produce multiple changes. Rules target object fields, not individual array slots. No wildcard or comma escaping is supported. URLs and stringified JSON compare as strings. Matching masked values can hide differences in the originals.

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

Each file or paste is limited to **2 MiB** of UTF-8 input, **64** nested containers including the root and **10,000** JSON values including containers. Trim larger payloads before import. Use one source at a time. Empty files, malformed JSON and invalid fields leave the current trace unchanged. JSON numbers use JavaScript precision and duplicate keys keep the last value.

URL parameters are decoded once for matching. Private keys, passphrases and signatures are among additional masked fields. Custom key names help with vendor-specific secrets. Double encoding, opaque blobs and credentials under unrelated names can evade masking. Broad key matches can also hide harmless fields. Apply identical sensitive keys to both traces before comparing.

## Screenshots for contributors

Use a fresh tab with only synthetic examples. Capture Inspector with the customers 401 response and Compare with two synthetic orders. For a narrow layout try 360 px. Close the import dialog, crop out browser chrome and check paths, values and headers before sharing. Store reviewed images under `docs/screenshots/` and use relative Markdown links with descriptive alt text. Never commit real diagnostics or screenshots of pasted secrets.

## Tests and contributions

After `npm ci` on Node 24, run these commands from the repository root.

```sh
npm run schema
git diff --exit-code -- diagnostic.schema.json
npm test
npm run build
npx playwright install chromium --only-shell
npm run test:browser
```

Vitest covers parsing, schema validation, redaction and comparison. Playwright starts the built app on loopback port 4173 and tests file and paste imports, validation, comparison, ignored fields, narrow layout and reload. Rebuild before testing browser changes. On Linux use `npx playwright install --with-deps chromium --only-shell` if system libraries are missing. Alternatively set `CHROMIUM_PATH` to an installed Chromium executable. Browser installation needs network access. The app processes diagnostics locally.

Keep fixtures synthetic. CI runs these checks on pushes and pull requests.

MIT licensed. See [LICENSE](LICENSE).
