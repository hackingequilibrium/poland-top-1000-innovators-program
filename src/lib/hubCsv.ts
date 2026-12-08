import { splitFullName } from "@/lib/hub";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        cell += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell.replace(/\r$/, ""));
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  row.push(cell.replace(/\r$/, ""));
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

export type ParticipantCsvRow = {
  line: number;
  email: string;
  first_name: string;
  last_name: string;
  title: string;
  affiliation: string;
  phone: string;
  photo_url: string;
  bio: string;
  linkedin_url: string;
  roles: string[];
  access_days: number[];
  error?: string;
  conflict?: string;
};

const ALLOWED_ROLES = new Set(["attendee", "speaker", "organizer", "investor", "mentor", "community guest", "partner", "team", "volunteer"]);

export function participantCsvRows(text: string): ParticipantCsvRow[] {
  const [headers, ...lines] = parseCsv(text);
  if (!headers) return [];
  const normalized = headers.map((header) => header.trim().toLowerCase().replace(/[ -]/g, "_"));
  const value = (cells: string[], ...names: string[]) => {
    for (const name of names) {
      const index = normalized.indexOf(name);
      if (index >= 0) return (cells[index] ?? "").trim();
    }
    return "";
  };
  const seen = new Set<string>();
  return lines.map((cells, index) => {
    const email = value(cells, "email", "email_address").toLowerCase();
    const name = splitFullName(value(cells, "name", "full_name"));
    const roles = value(cells, "roles", "role").split(/[;|]/).map((role) => role.trim().toLowerCase()).filter(Boolean);
    const accessText = value(cells, "attendance_days", "access_days", "days");
    const access_days = accessText ? accessText.split(/[;|]/).map((day) => Number(day.trim())).filter(Number.isFinite) : [1, 2, 3, 4];
    const row: ParticipantCsvRow = {
      line: index + 2,
      email,
      first_name: value(cells, "first_name", "firstname") || name.first_name,
      last_name: value(cells, "last_name", "lastname", "surname") || name.last_name,
      title: value(cells, "title", "position"),
      affiliation: value(cells, "affiliation", "organization", "organisation"),
      phone: value(cells, "phone", "mobile"),
      photo_url: value(cells, "photo_url", "photo"),
      bio: value(cells, "bio", "biography"),
      linkedin_url: value(cells, "linkedin", "linkedin_url"),
      roles: roles.length ? roles : ["attendee"],
      access_days,
    };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) row.error = "A valid email is required.";
    else if (seen.has(email)) row.error = "Duplicate email in this file.";
    else if (row.roles.some((role) => !ALLOWED_ROLES.has(role))) row.error = "One or more roles are not recognized.";
    else if (!row.access_days.length || row.access_days.some((day) => day < 1 || day > 4)) row.error = "Attendance days must be between 1 and 4.";
    seen.add(email);
    return row;
  });
}

export type AssignmentCsvRow = { line: number; email: string; block_key: string; group_key: string; error?: string };

export function assignmentCsvRows(text: string): AssignmentCsvRow[] {
  const [headers, ...lines] = parseCsv(text);
  if (!headers) return [];
  const normalized = headers.map((header) => header.trim().toLowerCase().replace(/[ -]/g, "_"));
  const value = (cells: string[], ...names: string[]) => {
    for (const name of names) {
      const index = normalized.indexOf(name);
      if (index >= 0) return (cells[index] ?? "").trim();
    }
    return "";
  };
  const seen = new Set<string>();
  return lines.map((cells, index) => {
    const email = value(cells, "email", "participant_email", "id").toLowerCase();
    const block_key = value(cells, "block_id", "workshop_block_id", "block_key").toUpperCase();
    const group_key = value(cells, "group_id", "group_key");
    const row = { line: index + 2, email, block_key, group_key };
    const duplicate = `${email}|${block_key}`;
    if (!email || !block_key || !group_key) return { ...row, error: "Email, block and group are required." };
    if (seen.has(duplicate)) return { ...row, error: "Duplicate assignment in this file." };
    seen.add(duplicate);
    return row;
  });
}
