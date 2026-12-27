import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

const authRouter = readFileSync(path.resolve(process.cwd(), "../deeptutor/api/routers/auth.py"), "utf8");

// What the accounts page itself does is in accounts-desk.spec.tsx.
test("bulk imports are for learners only", () => {
  assert.match(authRouter, /fieldnames != expected/);
  assert.match(authRouter, /if role != "student":/);
  assert.match(authRouter, /Only non-admin users can be provisioned/);
});
