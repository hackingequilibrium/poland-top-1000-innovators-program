import { test } from "node:test";
import assert from "node:assert/strict";
import { cardDownloadStats } from "./cardDownloadStats";

test("My Card downloads are included in overall totals and counted separately", () => {
  assert.deepEqual(cardDownloadStats([
    { name: "Agata", page: "/speaker-card" },
    { name: " Agata ", page: "/my-card" },
    { name: "AGATA", page: "/my-card" },
    { name: "Patrick", page: "/speaker-card-2" },
    { name: "Maria", page: "/my-card" },
  ]), { downloads: 5, names: 3, myCardDownloads: 3, myCardNames: 2 });
});

test("My Card statistics start at zero when there are no recorded downloads", () => {
  assert.deepEqual(cardDownloadStats([]), {
    downloads: 0, names: 0, myCardDownloads: 0, myCardNames: 0,
  });
});