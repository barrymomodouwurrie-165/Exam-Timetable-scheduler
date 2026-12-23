import assert from "node:assert/strict";
import { test } from "node:test";
import { canUseTimetables, getAccessState } from "./access.js";

const now = new Date("2026-06-01T12:00:00Z");

test("pending and suspended schools keep that state whatever the end date", () => {
  for (const status of ["pending", "suspended"]) {
    assert.equal(getAccessState({ status }, now), status);
    assert.equal(
      getAccessState({ status, subscriptionEndsAt: new Date("2027-01-01") }, now),
      status,
    );
  }
});

test("an active school expires once its end date has passed", () => {
  assert.equal(getAccessState({ status: "active" }, now), "active");
  assert.equal(getAccessState({ status: "active", subscriptionEndsAt: null }, now), "active");
  assert.equal(
    getAccessState({ status: "active", subscriptionEndsAt: new Date("2026-06-02") }, now),
    "active",
  );
  assert.equal(
    getAccessState({ status: "active", subscriptionEndsAt: new Date("2026-05-31") }, now),
    "expired",
  );
});

test("only active schools can change timetables; expired ones can still read", () => {
  assert.ok(canUseTimetables("active", "PUT"));
  assert.ok(canUseTimetables("expired", "GET"));
  assert.ok(!canUseTimetables("expired", "PUT"));
  assert.ok(!canUseTimetables("expired", "DELETE"));
  for (const state of ["pending", "suspended"]) {
    assert.ok(!canUseTimetables(state, "GET"));
    assert.ok(!canUseTimetables(state, "POST"));
  }
});
