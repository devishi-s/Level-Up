# Credits, licences, and AI tools

## AI tools used

- **Cursor** — AI coding assistant used during development for scaffolding, TypeScript domain logic, UI implementation, unit tests, and AWS wiring.
- **Amazon Bedrock (`amazon.nova-lite-v1:0`)** — Used at runtime to suggest additional skill matches from pasted text and PDFs on top of the deterministic rule-based extractor. All suggestions are validated against the curated skill taxonomy and verbatim source excerpts.

## Fonts & visuals

- Manrope, SIL Open Font License 1.1, via `next/font/google`
- Source Sans 3, SIL Open Font License 1.1, via `next/font/google`
- No icon set was added. Snowflakes are CSS/text.

## Libraries

- Next.js, MIT
- React, MIT
- Tailwind CSS, MIT
- React Flow (`@xyflow/react`), MIT — interactive skill graph (zoom, pan, node clicks)
- Dagre (`@dagrejs/dagre`), MIT — automatic left-to-right graph layout
- unpdf, MIT — in-memory PDF text extraction
- AWS SDK for JavaScript v3 (`@aws-sdk/client-dynamodb`, `@aws-sdk/lib-dynamodb`, `@aws-sdk/client-s3`, `@aws-sdk/client-bedrock-runtime`), Apache-2.0
- Vitest, MIT
