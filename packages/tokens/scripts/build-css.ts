import { mkdirSync, writeFileSync } from "node:fs";
import { tokens } from "../src/tokens.ts";
import { toCssVariables } from "../src/css.ts";

const outDir = new URL("../dist/", import.meta.url);
mkdirSync(outDir, { recursive: true });
writeFileSync(new URL("tokens.css", outDir), `/* Gerado por scripts/build-css.ts — não editar. */\n${toCssVariables(tokens)}`);
