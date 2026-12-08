type NamedPerson = { first_name: string; last_name: string };

const alphabetKey = (value: string) => value.trim().replace(/ł/gi, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

/** Stable surname groups for the People list; displayed names remain untouched. */
export function groupPeopleBySurname<T extends NamedPerson>(people: T[]) {
  const sorted = [...people].sort((a, b) => alphabetKey(a.last_name).localeCompare(alphabetKey(b.last_name), "en") || a.first_name.localeCompare(b.first_name, "en"));
  const groups: { letter: string; people: T[] }[] = [];
  for (const person of sorted) {
    const initial = alphabetKey(person.last_name)[0] ?? "#";
    const letter = /^[A-Z]$/.test(initial) ? initial : "#";
    const previous = groups.at(-1);
    if (previous?.letter === letter) previous.people.push(person);
    else groups.push({ letter, people: [person] });
  }
  return groups;
}