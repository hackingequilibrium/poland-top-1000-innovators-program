/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agendaDays, publicAgendaDays, PRE_SUMMIT_DAY, confirmedSpeakers, isHiddenSession } from './agenda2026';

test('Public agenda starts with the shared Sunday reception without changing the four main summit days', () => {
  assert.equal(publicAgendaDays[0], PRE_SUMMIT_DAY);
  assert.equal(PRE_SUMMIT_DAY.date, 'Sunday, December 13');
  assert.equal(PRE_SUMMIT_DAY.sessions[0].time, '5:30–7:00 PM');
  assert.equal(PRE_SUMMIT_DAY.venue, 'San Francisco Airport Marriott Waterfront, San Ramon Conference Room, second floor');
  assert.deepEqual(publicAgendaDays.slice(1), agendaDays);
  assert.deepEqual(agendaDays.map(day => day.id), ['day-1', 'day-2', 'day-3', 'day-4']);
});

test('Patrick Consorti joins every Innovation and Technology Readiness track alongside Hamid Farzaneh', () => {
  const tracks = agendaDays.flatMap(day => day.sessions.flatMap(session =>
    (session.tracks ?? []).filter(track => track.title === 'Innovation and Technology Readiness')
  ));
  assert.equal(tracks.length, 2);
  for (const track of tracks) {
    assert.deepEqual(track.details, ['Hamid Farzaneh', 'Patrick Consorti']);
  }
  const patrick = confirmedSpeakers().find(speaker => speaker.name === 'Patrick Consorti');
  assert.equal(patrick?.sessions.filter(session => session.title.endsWith(' — Innovation and Technology Readiness')).length, 2);
});

test('Maria Kaszyńska and Jerzy Orkiszewski join the Day 2 collaboration agreement and confirmed roster', () => {
  const title = 'Collaboration Agreement Between Poland’s Foundation for Science, Innovation, and Entrepreneurship and PolSV';
  const session = agendaDays.find(day => day.id === 'day-2')?.sessions.find(session => session.title === title);
  assert.ok(session);
  assert.deepEqual(session.details, ['Piotr D. Moncarz', 'Dariusz Rosati', 'Maria Kaszyńska', 'Jerzy Orkiszewski']);
  const maria = confirmedSpeakers().find(speaker => speaker.name === 'Maria Kaszyńska');
  assert.ok(maria?.sessions.some(session => session.dayId === 'day-2' && session.title === title));
  const jerzy = confirmedSpeakers().find(speaker => speaker.name === 'Jerzy Orkiszewski');
  assert.ok(jerzy?.sessions.some(session => session.dayId === 'day-2' && session.title === title));
});

test('Agata Braja replaces Michał Wyrębkowski on the panel with Esther Wojcicki', () => {
  const day = agendaDays.find(day => day.id === 'day-1');
  assert.ok(day);
  const session = day.sessions.find(session => session.title === 'Education for the Future');
  assert.ok(session);
  assert.equal(session.time, '3:45–4:10 PM');
  assert.deepEqual(session.details, ['Esther Wojcicki', 'Waldemar Miksa', 'Agata Braja']);
  const agata = confirmedSpeakers().find(speaker => speaker.name === 'Agata Braja');
  assert.ok(agata);
  assert.ok(agata.sessions.some(s => s.dayId === 'day-1' && s.title === session.title));
});

test('Piotr D. Moncarz replaces Maciej Kawecki in the fireside with Zuzanna', () => {
  const day = agendaDays.find(day => day.id === 'day-4');
  assert.ok(day);
  const session = day.sessions.find(session => session.title === 'Fireside: Crossing the AI Frontier');
  assert.ok(session);
  assert.equal(session.time, '9:20–9:45 AM');
  assert.deepEqual(session.details, ['Zuzanna Stamirowska', 'Piotr D. Moncarz']);
  const piotr = confirmedSpeakers().find(speaker => speaker.name === 'Piotr D. Moncarz');
  assert.ok(piotr);
  assert.ok(piotr.sessions.some(s => s.dayId === 'day-4' && s.title === session.title));
  const maciej = confirmedSpeakers().find(speaker => speaker.name === 'Maciej Kawecki');
  assert.ok(!maciej?.sessions.some(s => s.dayId === 'day-4' && s.title === session.title));
});

test('Day 1 closes the 11:20 gap, ends lunch at 1:00 PM and shifts every remaining slot', () => {
  const day = agendaDays.find(day => day.id === 'day-1');
  assert.ok(day);
  const index = day.sessions.findIndex(session => session.title === 'PolSV: Mission, Funding Model and the 2027 Quarterly Program');
  assert.ok(index > 0);
  assert.equal(day.sessions[index - 1].time, '10:55–11:20 AM');
  assert.deepEqual(day.sessions.slice(index).filter(session => !session.transport).map(session => session.time), [
    '11:20–11:55 AM',
    '11:55 AM–1:00 PM',
    '1:00–2:15 PM',
    '2:15–2:30 PM',
    '2:30–3:45 PM',
    '3:45–4:10 PM',
    '4:10–4:35 PM',
    '4:35–4:55 PM',
    '4:55–5:05 PM',
  ]);
});

test('Stanford reception starts at 5:50 PM immediately after the AI workshop', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const index = day.sessions.findIndex(session => session.title === 'Workshop: AI in Academia: From Experimentation to Application');
  assert.ok(index >= 0);
  assert.equal(day.sessions[index].time, '4:50–5:50 PM');
  assert.equal(day.sessions[index + 1].title, 'Reception');
  assert.equal(day.sessions[index + 1].time, '5:50–6:45 PM');
});

test('Agata Braja is the sole speaker assigned to the Day 2 AI workshop', () => {
  const session = agendaDays.find(day => day.id === 'day-2')?.sessions.find(session => session.title === 'Workshop: AI in Academia: From Experimentation to Application');
  assert.ok(session);
  assert.deepEqual(session.details, ['Agata Braja']);
});

test('Lamia Youseff joins the Day 4 VC funding panel', () => {
  const day = agendaDays.find(day => day.id === 'day-4');
  assert.ok(day);
  const panel = day.sessions.find(session => session.title === 'Panel: Demystifying Angel and VC Funding');
  assert.ok(panel);
  assert.ok(panel.details.includes('Lamia Youseff'));
  assert.ok(panel.details.includes('Hamid Farzaneh'));
});

test('Confirmed speakers includes Lamia Youseff with her Day 4 panel', () => {
  const lamia = confirmedSpeakers().find(speaker => speaker.name === 'Lamia Youseff');
  assert.ok(lamia);
  assert.ok(lamia.sessions.some(session => session.dayId === 'day-4' && session.title === 'Panel: Demystifying Angel and VC Funding'));
});

test('Anik Bose is no longer on the Day 4 VC funding panel or the confirmed roster', () => {
  const panel = agendaDays.find(day => day.id === 'day-4')!.sessions.find(session => session.title === 'Panel: Demystifying Angel and VC Funding')!;
  assert.deepEqual(panel.details, ['Hamid Farzaneh', 'Lamia Youseff', 'Agata Mroczkowska', 'John Ricci']);
  assert.equal(confirmedSpeakers().some(speaker => speaker.name === 'Anik Bose'), false);
});

test('John Ricci joins the Day 4 Demystifying Angel and VC Funding panel and confirmed roster', () => {
  const day = agendaDays.find(day => day.id === 'day-4');
  assert.ok(day);
  const panel = day.sessions.find(session => session.title === 'Panel: Demystifying Angel and VC Funding');
  assert.ok(panel);
  assert.ok(panel.details.includes('John Ricci'));
  const john = confirmedSpeakers().find(speaker => speaker.name === 'John Ricci');
  assert.ok(john);
  assert.ok(john.sessions.some(session => session.dayId === 'day-4' && session.title === panel.title));
});

test('Cyryl Kozaczewski joins the Day 2 Powering AI panel and confirmed roster', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const panel = day.sessions.find(session => session.title === 'Powering AI: The Energy Question');
  assert.ok(panel);
  assert.ok(panel.details.includes('Cyryl Kozaczewski'));
  const cyryl = confirmedSpeakers().find(speaker => speaker.name === 'Cyryl Kozaczewski');
  assert.ok(cyryl);
  assert.ok(cyryl.sessions.some(session => session.dayId === 'day-2' && session.title === panel.title));
});

test('Stefan Cichowski is not in the 2026 agenda', () => {
  for (const day of agendaDays) {
    for (const session of day.sessions) {
      assert.ok(!session.details.some(detail => detail.includes('Stefan Cichowski')));
    }
  }
  assert.ok(!confirmedSpeakers().some(speaker => speaker.name === 'Stefan Cichowski'));
});

test('Michał Adamkiewicz speaks on The University as a Testbed for Emerging Technologies', () => {
  const day = agendaDays.find(day => day.id === 'day-1');
  assert.ok(day);
  const testbed = day.sessions.find(session => session.title === 'The University as a Testbed for Emerging Technologies');
  assert.ok(testbed);
  assert.ok(testbed.details.includes('Michał Adamkiewicz'));
  const education = day.sessions.find(session => session.title === 'Education for the Future');
  assert.ok(education);
  assert.ok(!education.details.includes('Michał Adamkiewicz'));
});

test('Jerzy Orkiszewski joins the Day 2 Semiconductors Sovereignty panel', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const panel = day.sessions.find(session => session.title === 'Semiconductors Sovereignty');
  assert.ok(panel);
  assert.ok(panel.details.includes('Jerzy Orkiszewski'));
  assert.ok(panel.details.includes('Dominik J. Schmidt'));
  assert.ok(panel.details.includes('Michał Jaros'));
  const jerzy = confirmedSpeakers().find(speaker => speaker.name === 'Jerzy Orkiszewski');
  assert.ok(jerzy);
  assert.ok(jerzy.sessions.some(session => session.dayId === 'day-2' && session.title === 'Semiconductors Sovereignty'));
});

test('Jerzy Orkiszewski is no longer in the Fireside: Drug Discovery in the Age of AI session', () => {
  const day = agendaDays.find(day => day.id === 'day-1');
  assert.ok(day);
  const fireside = day.sessions.find(session => session.title === 'Fireside: Drug Discovery in the Age of AI');
  assert.ok(!fireside || !fireside.details.includes('Jerzy Orkiszewski'));
  const jerzy = confirmedSpeakers().find(speaker => speaker.name === 'Jerzy Orkiszewski');
  assert.ok(jerzy);
  assert.ok(!jerzy.sessions.some(session => session.title === 'Fireside: Drug Discovery in the Age of AI'));
});

test('Day 2 9:45 slot is Designing Your Innovation Journey with Bill Burnett and Agata Braja', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const session = day.sessions.find(s => s.time === '9:45–10:05 AM');
  assert.ok(session);
  assert.equal(session.title, 'Designing Your Innovation Journey');
  assert.deepEqual(session.details, ['Bill Burnett', 'Agata Braja']);
  assert.equal(session.hideSpeakers, undefined);
  assert.equal(session.speakerPlaceholder, undefined);
  const bill = confirmedSpeakers().find(speaker => speaker.name === 'Bill Burnett');
  assert.ok(bill);
  assert.ok(bill.sessions.some(s => s.dayId === 'day-2' && s.title === 'Designing Your Innovation Journey'));
});

test('Paul Marca replaces Mark Chandler in the Day 1 Summit Opening', () => {
  const day = agendaDays.find(day => day.id === 'day-1');
  assert.ok(day);
  const opening = day.sessions.find(session => session.title === 'Summit Opening');
  assert.ok(opening);
  assert.ok(opening.details.includes('Paul Marca'));
  assert.ok(!opening.details.includes('Mark Chandler'));
  const marca = confirmedSpeakers().find(speaker => speaker.name === 'Paul Marca');
  assert.ok(marca);
  assert.ok(marca.sessions.some(session => session.dayId === 'day-1' && session.title === 'Summit Opening'));
});
test('Gaia Montelatici mentors both Day 3 parallel workshop groups', () => {
  const day = agendaDays.find(day => day.id === 'day-3');
  assert.ok(day);
  for (const title of ['Parallel Workshops – 3A', 'Parallel Workshops – 3B']) {
    const session = day.sessions.find(s => s.title === title);
    assert.ok(session, title);
    assert.ok(session.tracks?.some(track => track.details.includes('Gaia Montelatici')), title);
  }
  const gaia = confirmedSpeakers().find(speaker => speaker.name === 'Gaia Montelatici');
  assert.ok(gaia);
  assert.ok(gaia.sessions.some(s => s.dayId === 'day-3' && s.title.startsWith('Parallel Workshops – 3A')));
  assert.ok(gaia.sessions.some(s => s.dayId === 'day-3' && s.title.startsWith('Parallel Workshops – 3B')));
});

test('Whitney Hischier mentors both Day 3 parallel workshop groups', () => {
  const day = agendaDays.find(day => day.id === 'day-3');
  assert.ok(day);
  for (const title of ['Parallel Workshops – 3A', 'Parallel Workshops – 3B']) {
    const session = day.sessions.find(s => s.title === title);
    assert.ok(session, title);
    assert.ok(session.tracks?.some(track => track.details.includes('Whitney Hischier')), title);
  }
  const whitney = confirmedSpeakers().find(speaker => speaker.name === 'Whitney Hischier');
  assert.ok(whitney);
  assert.ok(whitney.sessions.some(s => s.dayId === 'day-3' && s.title.startsWith('Parallel Workshops – 3A')));
  assert.ok(whitney.sessions.some(s => s.dayId === 'day-3' && s.title.startsWith('Parallel Workshops – 3B')));
});

test('Matthew Rappaport mentors both Day 3 parallel workshop groups', () => {
  const day = agendaDays.find(day => day.id === 'day-3');
  assert.ok(day);
  for (const title of ['Parallel Workshops – 3A', 'Parallel Workshops – 3B']) {
    const session = day.sessions.find(s => s.title === title);
    assert.ok(session, title);
    assert.ok(session.tracks?.some(track => track.details.includes('Matthew Rappaport')), title);
  }
  const matthew = confirmedSpeakers().find(speaker => speaker.name === 'Matthew Rappaport');
  assert.ok(matthew);
  assert.ok(matthew.sessions.some(s => s.dayId === 'day-3' && s.title.startsWith('Parallel Workshops – 3A')));
  assert.ok(matthew.sessions.some(s => s.dayId === 'day-3' && s.title.startsWith('Parallel Workshops – 3B')));
});

test('Day 1 ends with the Understanding the AI Frontier fireside before Open Mic', () => {
  const day = agendaDays.find(day => day.id === 'day-1');
  assert.ok(day);
  const index = day.sessions.findIndex(session => session.title === 'Understanding the AI Frontier');
  assert.ok(index > 0);
  const fireside = day.sessions[index];
  assert.equal(fireside.time, '4:35–4:55 PM');
  assert.equal(fireside.sessionType, 'fireside');
  assert.deepEqual(fireside.details, ['Łukasz Kaiser', 'Agata Braja']);
  assert.equal(day.sessions[index + 1].title, 'Open Mic');
  assert.equal(day.sessions[index + 1].time, '4:55–5:05 PM');
});

test('Day 2: the morning order after Designing Your Innovation Journey', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const visible = day.sessions
    .filter(session => !isHiddenSession('day-2', session))
    .map(session => `${session.time} | ${session.title}`);
  const start = visible.findIndex(entry => entry.includes('Designing Your Innovation Journey'));
  assert.ok(start >= 0);
  assert.deepEqual(visible.slice(start, start + 8), [
    '9:45–10:05 AM | Designing Your Innovation Journey',
    '10:05–10:25 AM | Powering AI: The Energy Question',
    '10:25–10:45 AM | Coffee Break',
    '10:45–11:05 AM | Building a Silicon Valley Legend',
    '11:05–11:35 AM | Semiconductors Sovereignty',
    '11:35–11:50 AM | Bringing Polish History to Light – Digitization of the Hoover Institution Collections',
    '11:50 AM–12:10 PM | IP as a Living Asset: How Patents and Data Work Together to Create Commercial Value',
    '12:10–1:05 PM | Networking Lunch',
  ]);
  const semi = day.sessions.find(session => session.title === 'Semiconductors Sovereignty');
  assert.ok(semi);
  assert.deepEqual(semi.details, ['Dominik J. Schmidt', 'Michał Jaros', 'Jerzy Orkiszewski']);
});

test('Day 2: Building a Silicon Valley Legend takes the 10:45 slot and Hoover digitization takes the 11:35 slot', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const early = day.sessions.find(session => session.time === '10:45–11:05 AM');
  assert.ok(early);
  assert.equal(early.title, 'Building a Silicon Valley Legend');
  assert.deepEqual(early.details, ['Piotr D. Moncarz', 'Skip Ross']);
  const later = day.sessions.find(session => session.time === '11:35–11:50 AM');
  assert.ok(later);
  assert.equal(later.title, 'Bringing Polish History to Light – Digitization of the Hoover Institution Collections');
  assert.deepEqual(later.details, ['Joanna Jaworek-Korjakowska']);
});

test('Day 2: the Intellectual Property plenary runs 20 minutes', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const session = day.sessions.find(s => s.title === 'IP as a Living Asset: How Patents and Data Work Together to Create Commercial Value');
  assert.ok(session);
  assert.equal(session.time, '11:50 AM–12:10 PM');
  assert.deepEqual(session.details, ['Soody Tronson']);
});

test('Defense-Tech Ecosystem is hidden from the public agenda while its speakers stay in the data', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const session = day.sessions.find(s => s.title === 'Defense-Tech Ecosystem');
  assert.ok(session);
  assert.ok(isHiddenSession('day-2', session));
  assert.deepEqual(session.details, ['Mike Lyons', 'Nuri Capanoglu']);
  const roster = confirmedSpeakers();
  assert.ok(!roster.some(s => s.sessions.some(x => x.title === 'Defense-Tech Ecosystem')));
});

test('Adam Januszko is removed from Defense-Tech Ecosystem and its confirmed-speaker assignment', () => {
  const day = agendaDays.find(d => d.id === 'day-2');
  assert.ok(day);
  const session = day.sessions.find(s => s.title === 'Defense-Tech Ecosystem');
  assert.ok(session);
  assert.ok(!session.details.includes('Adam Januszko'));
  const adam = confirmedSpeakers().find(speaker => speaker.name === 'Adam Januszko');
  assert.ok(!adam?.sessions.some(s => s.dayId === 'day-2' && s.title === 'Defense-Tech Ecosystem'));
});

test('Ecosystem Exchange lists Dione Rossiter and Agata Braja immediately after Julie Shapiro', () => {
  const day = agendaDays.find(d => d.id === 'day-3');
  assert.ok(day);
  const session = day.sessions.find(s => s.title === 'Ecosystem Exchange');
  assert.ok(session);
  assert.equal(session.time, '9:00–9:20 AM');
  assert.deepEqual(session.details, ['Piotr D. Moncarz', 'Shana Penn', 'Julie Maigret Shapiro', 'Dione Rossiter', 'Agata Braja']);
  for (const name of ['Dione Rossiter', 'Agata Braja']) {
    const speaker = confirmedSpeakers().find(s => s.name === name);
    assert.ok(speaker);
    assert.ok(speaker.sessions.some(s => s.dayId === 'day-3' && s.title === 'Ecosystem Exchange'));
  }
});

test('Khalid Alsweilem is off Powering AI and the confirmed roster', () => {
  const day = agendaDays.find(d => d.id === 'day-2');
  const session = day?.sessions.find(s => s.title === 'Powering AI: The Energy Question');
  assert.ok(session);
  assert.equal(session.time, '10:05–10:25 AM');
  assert.deepEqual(session.details, ['Piotr D. Moncarz', 'Marta Gajowa', 'Cyryl Kozaczewski']);
  assert.ok(!confirmedSpeakers().some(speaker => speaker.name === 'Khalid Alsweilem'));
});

for (const [workshop, trackTitle] of [
  ['Parallel Workshops – 3A', 'Pitch Rehearsal: Refining Your Innovation Pitch'],
  ['Parallel Workshops – 3B', 'Defending Your Pitch: Investor Q&A Practice'],
]) {
  test(`Paul Bryzek joins ${trackTitle} on Day 3`, () => {
    const day = agendaDays.find(d => d.id === 'day-3');
    assert.ok(day);
    const session = day.sessions.find(s => s.title === workshop);
    assert.ok(session);
    const track = session.tracks?.find(t => t.title === trackTitle);
    assert.ok(track);
    assert.equal(track.details?.filter(name => name === 'Paul Bryzek').length, 1);
    const paul = confirmedSpeakers().find(speaker => speaker.name === 'Paul Bryzek');
    assert.ok(paul);
    assert.ok(paul.sessions.some(s => s.dayId === 'day-3' && s.title === `${workshop} — ${trackTitle}`));
  });
}

test('All four Commercialization workshops retain Nico Fara and exclude Agata Braja', () => {
  const matches: string[] = [];
  for (const day of agendaDays) {
    for (const session of day.sessions) {
      for (const track of session.tracks ?? []) {
        if (track.title === 'Commercialization: From Technology to Market Opportunity') {
          matches.push(`${day.id} | ${session.title}`);
          assert.deepEqual(track.details, ['Nico Fara'], `${day.id} ${session.title}`);
        }
      }
    }
  }
  assert.equal(matches.length, 4);
});

test('Day 2: no gap after the 9:25 signing, lunch runs 55 minutes and the Gala Dinner stays at 6:45 PM', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const times = day.sessions.filter(session => !isHiddenSession('day-2', session) && !session.transport).map(session => session.time);
  assert.deepEqual(times, [
    '8:00–9:00 AM', '9:00–9:15 AM', '9:15–9:25 AM', '9:25–9:45 AM', '9:45–10:05 AM', '10:05–10:25 AM',
    '10:25–10:45 AM', '10:45–11:05 AM', '11:05–11:35 AM', '11:35–11:50 AM', '11:50 AM–12:10 PM',
    '12:10–1:05 PM', '1:05–1:25 PM', '1:25–1:45 PM', '1:55–3:10 PM', '3:20–4:35 PM', '4:35–4:50 PM', '4:50–5:50 PM',
    '5:50–6:45 PM', '6:45–8:45 PM',
  ]);
  assert.equal(day.sessions.find(session => session.title === 'Networking Lunch')?.time, '12:10–1:05 PM');
});

test('Day 2: Bogdan Klich opens the unchanged Gala Dinner with a nested 20-minute keynote', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  const gala = day?.sessions.find(session => session.title === 'Gala Dinner');
  assert.ok(gala);
  assert.equal(gala.time, '6:45–8:45 PM');
  assert.equal(day.sessions.filter(session => session.title.startsWith('Gala Dinner')).length, 1);
  assert.deepEqual(gala.subSessions, [{
    time: '6:45–7:05 PM',
    title: 'Keynote: Building the Future Together: Poland–U.S. Partnership in Science, Technology and Innovation',
    details: ['Bogdan Klich'],
    sessionType: 'keynote',
  }]);
  const bogdan = confirmedSpeakers().find(speaker => speaker.name === 'Bogdan Klich');
  assert.ok(bogdan?.sessions.some(session => session.dayId === 'day-2' && session.time === '6:45–7:05 PM' && session.sessionType === 'keynote'));
});

test('Day 2: Semiconductors Sovereignty runs 30 minutes', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.equal(day?.sessions.find(session => session.title === 'Semiconductors Sovereignty')?.time, '11:05–11:35 AM');
});

test('Day 2: the Satellites panel follows Diplomacy with Tomasz Zawistowski and Nuri Capanoglu', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const index = day.sessions.findIndex(session => session.title === 'Diplomacy in a World Without Borders');
  const panel = day.sessions[index + 1];
  assert.equal(panel.title, 'Satellites: Science, Technology, and Security');
  assert.equal(panel.time, '1:25–1:45 PM');
  assert.deepEqual(panel.details, ['Tomasz Zawistowski', 'Nuri Capanoglu']);
  for (const name of ['Tomasz Zawistowski', 'Nuri Capanoglu']) {
    const speaker = confirmedSpeakers().find(speaker => speaker.name === name);
    assert.ok(speaker?.sessions.some(session => session.title === panel.title));
  }
});

test('Day 2: a 10-minute transition separates workshops 2A and 2B', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.equal(day?.sessions.find(session => session.title === 'Parallel Workshops – 2A')?.time, '1:55–3:10 PM');
  assert.equal(day?.sessions.find(session => session.title === 'Parallel Workshops – 2B')?.time, '3:20–4:35 PM');
});

test('Day 2: both Intellectual Property workshops are titled Applying IP Essentials to Your Invention', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  const titles = (day?.sessions ?? []).flatMap(session => (session.tracks ?? []).map(track => track.title));
  assert.equal(titles.filter(title => title === 'Intellectual Property: Applying IP Essentials to Your Invention').length, 2);
  assert.ok(!titles.includes('Intellectual Property Working Session – Continued'));
});


test('Day 2: workshops 2A start at 1:55 PM and subsequent sessions shift ten minutes except the Gala', () => {
  const day = agendaDays.find(day => day.id === 'day-2');
  assert.ok(day);
  const index = day.sessions.findIndex(session => session.title === 'Parallel Workshops – 2A');
  assert.ok(index >= 0);
  assert.deepEqual(day.sessions.slice(index).filter(session => !session.transport).map(session => session.time), [
    '1:55–3:10 PM', '3:20–4:35 PM', '4:35–4:50 PM',
    '4:50–5:50 PM', '5:50–6:45 PM', '6:45–8:45 PM',
  ]);
});
