import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

interface RawSession {
  id: string;
  name: string;
  location: string;
  description?: string;
  timeStart: string;
  timeEnd: string;
  categories: string[];
  eventType?: string;
  speakerNames?: string[];
}

interface RawData {
  schedule: { date: string; groups: { time: string; sessions: RawSession[] }[] }[];
  speakers: { name: string }[];
  categories: { name: string }[];
}

const raw = readFileSync(join(import.meta.dirname, '../../public/assets/data/data.json'));
const data = JSON.parse(raw.toString('utf8')) as RawData;

const entries = data.schedule.flatMap((day) =>
  day.groups.flatMap((group) => group.sessions.map((session) => ({ day: day.date, group: group.time, session }))),
);
const sessions = entries.map((entry) => entry.session);

const rooms = [
  'Madison Ballroom',
  'Lecture Hall',
  'Hall of Ideas E',
  'Hall of Ideas F',
  'Hall of Ideas G',
  'Community Terrace',
  'Grand Terrace',
  'Rooftop Garden',
];
const generalNames = [
  'Registration and Badge Pickup',
  'Breakfast',
  'Lunch',
  'Coffee Break',
  'Closing Remarks',
  'Welcome Reception',
  'Conference Party',
];
const eventTypes = ['Registration', 'Food & Drink', 'Break', 'Conference Event', 'Social Event'];
const isoTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/;

describe('conference data', () => {
  it('matches the known fingerprint', () => {
    // The conference data is shared, so this fingerprint changes whenever the data does
    expect(createHash('sha256').update(raw).digest('hex')).toBe(
      '2592e0fec0eaab22b1722a8d78f94dfab8d5720f5318ca6bab689c7b44860621',
    );
  });

  it('gives every session an id, a name and a known room', () => {
    for (const session of sessions) {
      expect(session.id, session.name).toBeTruthy();
      expect(session.name.trim(), session.id).not.toBe('');
      expect(rooms, session.name).toContain(session.location);
    }
  });

  it('times every session on its day and at its group time', () => {
    for (const { day, group, session } of entries) {
      expect(session.timeStart, session.name).toMatch(isoTime);
      expect(session.timeEnd, session.name).toMatch(isoTime);
      expect(Number.isNaN(Date.parse(session.timeStart)), session.name).toBe(false);
      expect(Number.isNaN(Date.parse(session.timeEnd)), session.name).toBe(false);
      expect(Date.parse(session.timeEnd), session.name).toBeGreaterThan(Date.parse(session.timeStart));
      expect(session.timeStart.slice(0, 10), session.name).toBe(day);
      expect(session.timeEnd.slice(0, 10), session.name).toBe(day);
      expect(session.timeStart, session.name).toBe(group);
    }
  });

  it('numbers the sessions from 1 to 75 with no repeats and only the removed ids missing', () => {
    const ids = sessions.map((session) => Number(session.id));
    // Sessions 2, 3 and 5 were removed, and their ids are not reused so saved favorites never point at another session
    const removed = [2, 3, 5];

    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 75 }, (_, index) => index + 1).filter((id) => !removed.includes(id)),
    );
  });

  it('only uses the general names for sessions without a category and describes and categorizes them all', () => {
    const general = sessions.filter((session) => session.categories.length === 0);

    expect(new Set(general.map((session) => session.name))).toEqual(new Set(generalNames));
    for (const session of general) {
      expect(session.description?.trim(), session.name).toBeTruthy();
      expect(eventTypes, session.name).toContain(session.eventType);
    }
  });

  it('gives every other session exactly one known category and no event type', () => {
    const categoryNames = data.categories.map((category) => category.name);

    for (const session of sessions.filter((session) => session.categories.length > 0)) {
      expect(session.categories, session.name).toHaveLength(1);
      expect(categoryNames, session.name).toContain(session.categories[0]);
      expect(session, session.name).not.toHaveProperty('eventType');
    }
  });

  it('never books two sessions in the same room at the same time', () => {
    for (const [index, session] of sessions.entries()) {
      for (const other of sessions.slice(index + 1)) {
        if (other.location !== session.location) continue;
        const overlaps =
          Date.parse(session.timeStart) < Date.parse(other.timeEnd) &&
          Date.parse(other.timeStart) < Date.parse(session.timeEnd);
        expect(overlaps, `${session.name} and ${other.name} in ${session.location}`).toBe(false);
      }
    }
  });

  it('lists the categories by name only', () => {
    expect(data.categories).toEqual(
      ['Ionic', 'Angular', 'React', 'Vue', 'Design', 'Tooling', 'Community'].map((name) => ({ name })),
    );
  });

  it('opens Tuesday at 9:30 am with the 25-minute Design session that ends before the 10:00 am sessions', () => {
    const tuesday = entries.filter((entry) => entry.day === '2027-10-12');
    const designSession = sessions.find((session) => session.id === '75');

    expect(tuesday).toHaveLength(23);
    expect(
      tuesday.filter((entry) => entry.group === '2027-10-12T09:30:00-05:00').map((entry) => entry.session.id),
    ).toEqual(['75']);
    expect(designSession).toMatchObject({
      name: 'Designing Cross-Platform Experiences That Feel Native',
      location: 'Hall of Ideas F',
      timeStart: '2027-10-12T09:30:00-05:00',
      timeEnd: '2027-10-12T09:55:00-05:00',
      categories: ['Design'],
      speakerNames: ['Gino Giraffe'],
    });
    expect(Date.parse(designSession!.timeEnd) - Date.parse(designSession!.timeStart)).toBe(25 * 60 * 1000);
  });

  it('matches every speaker name to a speaker', () => {
    const speakers = data.speakers.map((speaker) => speaker.name);

    for (const session of sessions) {
      for (const name of session.speakerNames ?? []) {
        expect(speakers, session.name).toContain(name);
      }
    }
  });
});
