import { writeFileSync } from "node:fs";
import { diagnosticSchema } from "../src/diagnostics/schema.ts";
writeFileSync(
  "diagnostic.schema.json",
  JSON.stringify(diagnosticSchema.toJSONSchema(), null, 2) + "\n",
);
