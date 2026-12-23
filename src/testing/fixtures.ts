import type { AppState } from '../data/state';
import { initialState } from '../data/state';
import type { Session } from '../models/Schedule';
import { GENERAL_FILTER } from '../models/Schedule';
import type { Speaker } from '../models/Speaker';

// The data files store ids as strings, which is what the route params are matched against.
const id = (value: string) => value as unknown as number;

// A date-time on the first conference day, in the conference time zone, from a 24-hour clock time such as "09:15".
export const wed = (time: string): string => `2047-05-15T${time}:00-05:00`;
const thu = (time: string): string => `2047-05-16T${time}:00-05:00`;

export const makeSession = (overrides: Partial<Session> & Pick<Session, 'id' | 'name'>): Session => ({
  timeStart: wed('09:00'),
  timeEnd: wed('09:30'),
  location: 'Hall 1',
  description: `About ${overrides.name}`,
  speakerNames: [],
  categories: ['Ionic'],
  ...overrides,
});

export const breakfast = makeSession({
  id: id('1'),
  name: 'Breakfast',
  timeStart: wed('08:00'),
  timeEnd: wed('09:00'),
  location: 'Dining Hall',
  categories: [],
  eventType: 'Food & Drink',
});
export const ionicTooling = makeSession({
  id: id('2'),
  name: 'Ionic Tooling',
  timeStart: wed('09:45'),
  timeEnd: wed('10:00'),
  location: 'Executive Ballroom',
  categories: ['Tooling'],
  speakerNames: ['Rachel Rabbit'],
});
export const gettingStarted = makeSession({
  id: id('3'),
  name: 'Getting Started with Ionic',
  timeStart: wed('09:15'),
  timeEnd: wed('09:45'),
  location: 'Hall 2',
  categories: ['Ionic'],
  speakerNames: ['Ted Turtle'],
});
export const reactSession = makeSession({
  id: id('4'),
  name: "What's New in React",
  timeStart: wed('13:00'),
  timeEnd: wed('13:30'),
  location: 'Hall 3',
  categories: ['React'],
  speakerNames: ['Rachel Rabbit', 'Ted Turtle'],
});
export const lunch = makeSession({
  id: id('5'),
  name: 'Lunch',
  timeStart: wed('12:00'),
  timeEnd: wed('13:00'),
  location: 'Dining Hall',
  categories: [],
  eventType: 'Food & Drink',
});

export const keynote = makeSession({
  id: id('6'),
  name: "Keynote: What's Next for Cross-Platform Development",
  timeStart: thu('09:00'),
  timeEnd: thu('09:45'),
  location: 'Grand Ballroom A',
  categories: ['Ionic'],
  speakerNames: ['Ted Turtle'],
});

export const makeSpeaker = (overrides: Partial<Speaker> & Pick<Speaker, 'id' | 'name'>): Speaker => ({
  profilePic: `/assets/img/speakers/${overrides.name}.jpg`,
  twitter: 'ionicframework',
  instagram: 'ionicframework',
  about: `${overrides.name} is a speaker.`,
  title: 'Software Engineer',
  location: 'Everywhere',
  email: 'speaker@example.com',
  phone: '555-555-5555',
  ...overrides,
});

export const rachel = makeSpeaker({ id: id('1'), name: 'Rachel Rabbit' });
export const ted = makeSpeaker({ id: id('2'), name: 'Ted Turtle' });

export const sessions = [breakfast, ionicTooling, gettingStarted, reactSession, lunch, keynote];

/**
 * App state with a small two-day conference loaded. The first day's groups are deliberately out of time order, and so
 * are the sessions in its 9:00 am group, like the real data.
 */
export const makeState = ({
  data,
  user,
  settings,
}: {
  data?: Partial<AppState['data']>;
  user?: Partial<AppState['user']>;
  settings?: Partial<AppState['settings']>;
} = {}): AppState => ({
  ...initialState,
  data: {
    ...initialState.data,
    schedule: [
      {
        date: '2047-05-15',
        groups: [
          { time: wed('13:00'), sessions: [reactSession] },
          { time: wed('08:00'), sessions: [breakfast] },
          { time: wed('12:00'), sessions: [lunch] },
          { time: wed('09:00'), sessions: [ionicTooling, gettingStarted] },
        ],
      },
      { date: '2047-05-16', groups: [{ time: thu('09:00'), sessions: [keynote] }] },
    ],
    timeZone: 'America/Chicago',
    sessions,
    speakers: [rachel, ted],
    allCategories: ['Ionic', 'React', 'Tooling'],
    // General events like meals have no category, and General starts shown along with every category
    filteredCategories: [GENERAL_FILTER, 'Ionic', 'React', 'Tooling'],
    ...data,
  },
  user: { ...initialState.user, hasSeenTutorial: true, ...user },
  settings: { ...initialState.settings, ...settings },
});
