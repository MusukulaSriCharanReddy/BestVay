#!/usr/bin/env node
/**
 * BestVay - Unified Single Runfile (Cross-Platform)
 * 
 * Usage:
 *   node run.mjs [command]
 *   .\run.bat [command]
 *   .\run.ps1 [command]
 *   ./run.sh [command]
 * 
 * Available commands:
 *   dev (default) - Verify tests & launch local development server
 *   test          - Run the 11-vector Vitest test suite
 *   build         - Run production Next.js build
 *   start         - Launch production server
 *   check         - Run full verification (tests + build)
 */

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const command = process.argv[2] || "dev";

// ANSI Styling
const colors = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  red: "\x1b[31m",
};

function banner() {
  console.log(`
${colors.cyan}${colors.bold}========================================================================${colors.reset}
${colors.green}${colors.bold}   ____            _ __      __            
  / __ )___  _____/ /\\ \\    / /___ ___  __ 
 / __  / _ \\/ ___/ __/\\ \\  / / __ \`/ / / / 
/ /_/ /  __(__  ) /_   \\ \\/ / /_/ / /_/ /  
/_____/\\___/____/\\__/    \\_/ \\__,_/\\__, /   
                                  /____/    ${colors.reset}
${colors.cyan}${colors.bold} BestVay: Multi-Modal Journey Planner (SC / RGIA -> NDLS / DEL)${colors.reset}
${colors.dim} Door-to-Door Transit Engine | Zero-PII Offline Vault | PWA${colors.reset}
${colors.cyan}${colors.bold}========================================================================${colors.reset}
`);
}

function detectPackageManager() {
  // Check if pnpm is installed globally or in path
  try {
    execSync("pnpm --version", { stdio: "ignore" });
    return { cmd: "pnpm", npx: false };
  } catch {
    // Check if npx is available to run pnpm
    try {
      execSync("npx --version", { stdio: "ignore" });
      return { cmd: "npx", args: ["pnpm"], npx: true };
    } catch {
      return { cmd: "npm", npx: false };
    }
  }
}

function ensureDependencies(pm) {
  const nodeModulesPath = path.join(rootDir, "node_modules");
  if (!fs.existsSync(nodeModulesPath)) {
    console.log(`${colors.yellow}[*] node_modules not detected. Installing dependencies...${colors.reset}`);
    const installArgs = pm.npx ? [...pm.args, "install"] : ["install"];
    execSync(`${pm.cmd} ${installArgs.join(" ")}`, { stdio: "inherit", cwd: rootDir });
    console.log(`${colors.green}[✓] Dependencies successfully installed.${colors.reset}\n`);
  }
}

function runProcess(cmd, args) {
  return new Promise((resolve, reject) => {
    const fullCmd = [cmd, ...args].join(" ");
    const child = spawn(fullCmd, {
      stdio: "inherit",
      shell: true,
      cwd: rootDir,
      env: { ...process.env, FORCE_COLOR: "1" }
    });

    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command exited with status code ${code}`));
    });

    child.on("error", (err) => reject(err));
  });
}

async function main() {
  banner();
  const pm = detectPackageManager();
  const pmDisplay = pm.npx ? "npx pnpm" : pm.cmd;
  console.log(`${colors.dim}[*] Detected Package Manager:${colors.reset} ${colors.bold}${pmDisplay}${colors.reset}`);
  console.log(`${colors.dim}[*] Node Version:${colors.reset} ${process.version}`);
  console.log(`${colors.dim}[*] Mode:${colors.reset} ${colors.magenta}${command.toUpperCase()}${colors.reset}\n`);

  ensureDependencies(pm);

  const getArgs = (subCmd) => (pm.npx ? [...pm.args, subCmd] : [subCmd]);

  switch (command.toLowerCase()) {
    case "test":
      console.log(`${colors.blue}[i] Running 11-vector test suite (AFR vectors S1-S3 & B-01-B-06)...${colors.reset}`);
      await runProcess(pm.cmd, getArgs("test"));
      break;

    case "build":
      console.log(`${colors.blue}[i] Compiling production Next.js / Turbopack bundle...${colors.reset}`);
      await runProcess(pm.cmd, getArgs("build"));
      console.log(`\n${colors.green}[✓] Production build complete.${colors.reset}`);
      break;

    case "start":
      console.log(`${colors.blue}[i] Launching BestVay production server...${colors.reset}`);
      await runProcess(pm.cmd, getArgs("start"));
      break;

    case "check":
      console.log(`${colors.blue}[1/2] Running tests...${colors.reset}`);
      await runProcess(pm.cmd, getArgs("test"));
      console.log(`\n${colors.blue}[2/2] Running build check...${colors.reset}`);
      await runProcess(pm.cmd, getArgs("build"));
      console.log(`\n${colors.green}[✓] All checks passed successfully!${colors.reset}`);
      break;

    case "dev":
    default:
      console.log(`${colors.cyan}[1/2] Verifying engine test suite before startup...${colors.reset}`);
      try {
        await runProcess(pm.cmd, getArgs("test"));
        console.log(`${colors.green}[✓] Engine verified (11/11 tests passing).${colors.reset}\n`);
      } catch (err) {
        console.warn(`${colors.yellow}[!] Test suite warning, continuing to server...${colors.reset}`);
      }

      console.log(`${colors.cyan}[2/2] Starting BestVay Next.js dev server...${colors.reset}`);
      console.log(`${colors.green}${colors.bold}---> Local URL: http://localhost:3000${colors.reset}\n`);
      await runProcess(pm.cmd, getArgs("dev"));
      break;
  }
}

main().catch((err) => {
  console.error(`\n${colors.red}[!] Error: ${err.message}${colors.reset}`);
  process.exit(1);
});
