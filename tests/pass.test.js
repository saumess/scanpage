import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { prepare, message } from "../src/pass.js";
const token = "SAU1." + "b".repeat(64);
test("sends only the digest, selected counter and a new attempt ID", async () => {
  const first = await prepare(token, "Veg"),
    second = await prepare(token, "Non-veg");
  assert.equal(first.p_hash, createHash("sha256").update(token).digest("hex"));
  assert.equal(second.p_hash, first.p_hash);
  assert.notEqual(first.p_attempt, second.p_attempt);
  assert.deepEqual(Object.keys(first).sort(), [
    "p_attempt",
    "p_counter",
    "p_hash",
  ]);
  assert.equal(second.p_counter, "Non-veg");
});
test("rejects old card numbers, links, invalid tokens and unknown counters", async () => {
  for (const input of [
    "M1001",
    "https://example.invalid/#t=" + token,
    token + "a",
    token.toLowerCase(),
    null,
  ])
    assert.equal(await prepare(input, "Veg"), null);
  assert.equal(await prepare(token, "Other"), null);
});
test("only the first confirmed use gives a green result", () => {
  for (const state of [
    "closed",
    "used",
    "recorded",
    "wrong_counter",
    "invalid",
    "denied",
    "connection",
    "checking",
    undefined,
    "unexpected",
  ])
    assert.notEqual(message(state, "Veg")[0], "ok");
  assert.equal(message("accepted", "Non-veg")[0], "ok");
  assert.equal(message("wrong_counter", "Non-veg")[1], "Go to Veg");
  assert.equal(message("wrong_counter", "Veg")[1], "Go to Non-veg");
});
