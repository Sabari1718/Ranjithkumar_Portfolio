/**
 * Runs before dev, build and start. It checks that the database can be reached, and starts
 * the local PostgreSQL of this computer when DATABASE_URL points to it.
 */
import "./lib/env.mjs";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";

const missing = ["DATABASE_URL", "AUTH_SECRET", "ADMIN_EMAIL"].filter((key) => !process.env[key]);
if (missing.length) {
  console.error(`\nMissing settings: ${missing.join(", ")}.\nAdd them to .env (see .env.example), then run: npm run cms:setup\n`);
  process.exit(1);
}

const url = new URL(process.env.DATABASE_URL);
const port = Number(url.port) || 5432;
const answers = () =>
  new Promise((done) => {
    const socket = connect({ host: url.hostname, port, timeout: 3000 });
    const end = (ok) => {
      socket.destroy();
      done(ok);
    };
    socket.once("connect", () => end(true)).once("error", () => end(false)).once("timeout", () => end(false));
  });

if (!(await answers())) {
  const home = process.env.LOCALAPPDATA ?? "";
  const control = join(home, "RanjithPortfolioPGTools/node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe");
  const data = join(home, "RanjithPortfolioPG");
  const local = ["127.0.0.1", "localhost"].includes(url.hostname) && port === 55437;
  if (local && existsSync(control) && existsSync(data)) {
    console.log("Starting the local PostgreSQL…");
    spawn(control, ["start", "-D", data, "-l", join(data, "server.log")], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    for (let i = 0; i < 60 && !(await answers()); i++) await new Promise((r) => setTimeout(r, 500));
  }
  if (!(await answers())) {
    console.error(`\nThe database at ${url.hostname}:${port} does not answer. Start it, or correct DATABASE_URL in .env.\n`);
    process.exit(1);
  }
}
process.exit(0);
