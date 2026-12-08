import { test } from "node:test";
import assert from "node:assert/strict";
import { hubPhotoPath, validateHubPhoto } from "./hubPhotoRules";

test("Profile photo uploads accept JPG, PNG and WebP, but not SVG or other files", () => {
  for (const type of ["image/jpeg", "image/png", "image/webp"]) assert.equal(validateHubPhoto({ type, size: 100 }), null);
  for (const type of ["image/svg+xml", "application/pdf", ""]) assert.ok(validateHubPhoto({ type, size: 100 }));
});
test("Profile photo uploads reject empty files and files exceeding 5 MB", () => {
  assert.ok(validateHubPhoto({ type: "image/jpeg", size: 0 }));
  assert.equal(validateHubPhoto({ type: "image/jpeg", size: 5 * 1024 * 1024 }), null);
  assert.ok(validateHubPhoto({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 }));
});
test("Private stored photos resolve a stable path, never an expiring URL", () => {
  assert.equal(hubPhotoPath("https://example.com/storage/v1/object/authenticated/hub-photos/user/photo.jpg"), "user/photo.jpg");
  assert.equal(hubPhotoPath("https://example.com/speaker.jpg"), null);
  assert.equal(hubPhotoPath(""), null);
});