// Builds the status page from the pinned @upptime/status-page package, with
// the patches in patches/ applied. Replaces the "site" command of
// upptime/uptime-monitor, which always installs the latest package, unpatched.
// See docs/operations.md, "The page build".
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
const site = join(here, "site");
const exported = join(site, "__sapper__", "export");

function run(command: string, args: string[]): void {
  execFileSync(command, args, { cwd: site, stdio: "inherit" });
}

/**
 * Adds a content security policy that only runs the page's own scripts. The
 * inline ones are allowed by hash, so an inline script or event handler that
 * gets into the page some other way is blocked. Sapper's loader needs
 * 'unsafe-eval' to detect module support.
 */
function addContentSecurityPolicy(html: string): string {
  const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${createHash("sha256").update(code).digest("base64")}'`,
  );
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-eval' ${[...new Set(hashes)].join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://raw.githubusercontent.com",
    "connect-src 'self' https://api.github.com https://raw.githubusercontent.com",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  const charset = "<meta charset=utf-8>";
  if (!html.includes(charset)) throw new Error("No charset tag to put the policy after");
  return html.replace(
    charset,
    () => `${charset}<meta http-equiv="Content-Security-Policy" content="${policy}">`,
  );
}

rmSync(site, { recursive: true, force: true });
cpSync(join(here, "node_modules", "@upptime", "status-page"), site, { recursive: true });
// The package reads the configuration from its parent folder.
cpSync(join(here, "..", ".upptimerc.yml"), join(here, ".upptimerc.yml"));

for (const patch of readdirSync(join(here, "patches")).sort()) {
  // No fuzz: a patch that no longer fits the package must stop the build.
  run("patch", ["-p1", "--fuzz=0", "--batch", "--forward", "-i", join(here, "patches", patch)]);
}
run("npm", ["run", "export"]);

for (const file of readdirSync(exported).filter((name) => name.endsWith(".html"))) {
  const path = join(exported, file);
  writeFileSync(path, addContentSecurityPolicy(readFileSync(path, "utf8")));
}

const assets = join(here, "..", "assets");
if (existsSync(assets)) cpSync(assets, exported, { recursive: true });
