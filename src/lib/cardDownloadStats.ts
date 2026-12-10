type DownloadEntry = { name: string; page: string };

export function cardDownloadStats(rows: readonly DownloadEntry[]) {
  const myCardRows = rows.filter((row) => row.page === "/my-card");
  const distinctNames = (entries: readonly DownloadEntry[]) =>
    new Set(entries.map((row) => row.name.trim().toLowerCase())).size;
  return {
    downloads: rows.length,
    names: distinctNames(rows),
    myCardDownloads: myCardRows.length,
    myCardNames: distinctNames(myCardRows),
  };
}