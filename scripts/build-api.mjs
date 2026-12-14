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
// Recurses into sub-folders (e.g. api/_admin, api/_site: handlers behind the router functions).
function buildDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const name of fs.readdirSync(from)) {
    const src = path.join(from, name);
    if (fs.statSync(src).isDirectory()) {
      buildDir(src, path.join(to, name));
    } else if (name.endsWith(".js")) {
      fs.copyFileSync(src, path.join(to, name));
      count++;
    } else if (name.endsWith(".ts") && !name.endsWith(".d.ts")) {
      const out = ts.transpileModule(fs.readFileSync(src, "utf8"), {
        fileName: name,
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          esModuleInterop: true,
        },
      });
      fs.writeFileSync(path.join(to, name.replace(/\.ts$/, ".js")), out.outputText, "utf8");
      count++;
    }
  }
}
buildDir(srcDir, outDir);
// The folder holds ES modules even if a parent package.json says otherwise.
fs.writeFileSync(path.join(outDir, "package.json"), JSON.stringify({ type: "module" }) + "\n");
console.log(`API built: ${count} modules -> ${path.relative(root, outDir)}`);
