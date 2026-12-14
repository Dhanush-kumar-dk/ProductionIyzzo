/**
 * Builds the serverless API for self-hosting (Docker / prod-server.mjs).
 *
 * Vercel compiles api/*.ts itself; a plain Node server cannot import TypeScript, so
 * this copies every api/*.js file and transpiles every api/*.ts file into one folder
 * (default: api-build/). Relative imports already use ".js" specifiers, so they resolve.
 *
 *   node scripts/build-api.mjs [outDir]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "api");
const outDir = path.resolve(root, process.argv[2] || "api-build");

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

let count = 0;
for (const name of fs.readdirSync(srcDir)) {
  const from = path.join(srcDir, name);
  if (!fs.statSync(from).isFile()) continue;
  if (name.endsWith(".js")) {
    fs.copyFileSync(from, path.join(outDir, name));
    count++;
  } else if (name.endsWith(".ts") && !name.endsWith(".d.ts")) {
    const out = ts.transpileModule(fs.readFileSync(from, "utf8"), {
      fileName: name,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    });
    fs.writeFileSync(path.join(outDir, name.replace(/\.ts$/, ".js")), out.outputText, "utf8");
    count++;
  }
}
// The folder holds ES modules even if a parent package.json says otherwise.
fs.writeFileSync(path.join(outDir, "package.json"), JSON.stringify({ type: "module" }) + "\n");
console.log(`API built: ${count} modules -> ${path.relative(root, outDir)}`);
