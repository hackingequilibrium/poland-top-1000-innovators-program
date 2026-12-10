import { test } from "node:test";
import assert from "node:assert/strict";
import { autoEnableStep, pushKeyBytes, pushSituation, type PushEnvironment } from "./hubPush";

const base: PushEnvironment = { supported: true, ios: false, standalone: false, framed: false, permission: "default", subscribed: false };

test("The switch reflects what this device can do", () => {
  assert.equal(pushSituation(base), "ready");
  assert.equal(pushSituation({ ...base, permission: "granted", subscribed: true }), "on");
  assert.equal(pushSituation({ ...base, permission: "granted" }), "ready");
  assert.equal(pushSituation({ ...base, permission: "denied", subscribed: true }), "blocked");
  assert.equal(pushSituation({ ...base, supported: false }), "unsupported");
  assert.equal(pushSituation({ ...base, framed: true }), "framed");
});

test("iPhone needs the Hub on the Home Screen first", () => {
  assert.equal(pushSituation({ ...base, ios: true, supported: false }), "ios-install");
  assert.equal(pushSituation({ ...base, ios: true, standalone: true }), "ready");
});

test("Notifications are on by default: the Hub asks once per device", () => {
  const fresh = { turnedOff: false, asked: false };
  assert.equal(autoEnableStep(base, fresh), "ask");
  assert.equal(autoEnableStep(base, { turnedOff: false, asked: true }), "none");
  assert.equal(autoEnableStep({ ...base, permission: "granted" }, { turnedOff: false, asked: true }), "now");
});

test("Switching off on a device is remembered, and blocked or unsupported devices are never asked", () => {
  assert.equal(autoEnableStep(base, { turnedOff: true, asked: false }), "none");
  assert.equal(autoEnableStep({ ...base, permission: "granted" }, { turnedOff: true, asked: true }), "none");
  assert.equal(autoEnableStep({ ...base, permission: "denied" }, { turnedOff: false, asked: false }), "none");
  assert.equal(autoEnableStep({ ...base, ios: true }, { turnedOff: false, asked: false }), "none");
  assert.equal(autoEnableStep({ ...base, permission: "granted", subscribed: true }, { turnedOff: false, asked: false }), "none");
});

test("The public key is decoded from URL-safe base64", () => {
  assert.deepEqual([...pushKeyBytes("-_8A")], [251, 255, 0]);
  assert.equal(pushKeyBytes("BGC7JQo-HG70eSJu3D5c8t5STBX0bK0Y-alQCJgwQ3UZ4MJycCOn2j15oIovAhRP88Su4FcIgZlGccQh-or8aTw").length, 65);
});
