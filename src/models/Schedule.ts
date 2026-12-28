export interface Schedule {
  date: string;
  groups: ScheduleGroup[];
}

export interface ScheduleGroup {
  time: string;
  sessions: Session[];
}

export interface Session {
  id: number;
  timeStart: string;
  timeEnd: string;
  name: string;
  location: string;
  description: string;
  speakerNames: string[];
  categories: string[];
  // The event type of a general event with no category, such as "Food & Drink", shown as its badge
  eventType?: string;
}

// The filter name for general events like meals, which have no category
export const GENERAL_FILTER = 'General';
