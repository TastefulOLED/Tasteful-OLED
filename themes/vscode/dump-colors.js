#!/usr/bin/env node
// Dump every effective workbench colour of a VS Code colour theme.
//   node dump-colors.js                    stock default dark theme -> effective-colors.json
//   node dump-colors.js "Theme" out.json   any installed theme (uses your extensions)
// Works with node >= 22 or bun. Starts VS Code with a throw-away profile on a
// free debugging port, reads the --vscode-* CSS variables, and closes it again.
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = "/usr/share/code/resources/app";
const stock = /COLOR_THEME_DARK="([^"]+)"/.exec(readFileSync(app + "/out/vs/workbench/workbench.desktop.main.js", "utf8"))?.[1] ?? "Dark 2026";
const theme = process.argv[2] ?? stock;
const out = process.argv[3] ?? join(here, "effective-colors.json");
const port = 9300 + Math.floor(Math.random() * 500);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profile = mkdtempSync(join(tmpdir(), "vscode-colors-"));
mkdirSync(join(profile, "User"), { recursive: true });
writeFileSync(join(profile, "User/settings.json"), JSON.stringify({
  "workbench.colorTheme": theme, "window.autoDetectColorScheme": false,
  "workbench.startupEditor": "none", "security.workspace.trust.enabled": false,
  "chat.disableAIFeatures": true, "telemetry.telemetryLevel": "off", "update.mode": "none",
}));
const args = ["--user-data-dir", profile, "--remote-debugging-port=" + port, "--new-window", "--disable-workspace-trust",
  ...(process.argv[2] ? ["--extensions-dir", join(homedir(), ".vscode/extensions")] : ["--disable-extensions"])];
const child = spawn("/usr/share/code/code", [...args, "--ozone-platform=wayland"], { stdio: "ignore" });

try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await sleep(500);
    try { page = (await (await fetch("http://127.0.0.1:" + port + "/json")).json()).find(t => t.type === "page" && t.url.includes("workbench")); } catch {}
  }
  if (!page) throw new Error("VS Code did not start");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  const evaluate = expression => new Promise(res => {
    ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id === 1) res(m.result?.result?.value); };
    ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression, returnByValue: true } }));
  });
  // the window first paints a cached/default theme: wait until the values settle
  let colors = {}, previous = "", stable = 0;
  for (let i = 0; i < 60 && stable < 6; i++) {
    await sleep(500);
    const snapshot = JSON.stringify(colors);
    stable = Object.keys(colors).length > 300 && snapshot === previous ? stable + 1 : 0;
    previous = snapshot;
    colors = JSON.parse(await evaluate('(() => { const r = {}; for (const sheet of document.styleSheets) { let rules; try { rules = sheet.cssRules; } catch { continue; } for (const rule of rules) { if (!rule.style) continue; for (const name of rule.style) if (name.startsWith("--vscode-")) r[name] = rule.style.getPropertyValue(name).trim(); } } return JSON.stringify(r); })()') ?? "{}");
  }
  ws.close();
  // --vscode-editor-background -> editor.background (colour ids never contain "-")
  const result = {};
  for (const [name, value] of Object.entries(colors).sort()) {
    if (/^#[0-9a-f]{3,8}$/i.test(value)) result[name.slice(9).replaceAll("-", ".")] = value;
  }
  writeFileSync(out, JSON.stringify(result, null, "\t") + "\n");
  console.log(Object.keys(result).length + " colours of " + JSON.stringify(theme) + " -> " + out);
} finally {
  child.kill();
  await sleep(1500);
  rmSync(profile, { recursive: true, force: true });
}
