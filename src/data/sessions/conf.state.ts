import type { Location } from '../../models/Location';
import type { Schedule, Session } from '../../models/Schedule';
import type { Speaker } from '../../models/Speaker';

export interface ConfState {
  // One schedule per conference day, in date order
  schedule: Schedule[];
  // IANA time zone of the venue, for example "America/Chicago"
  timeZone: string;
  // Date of the day the schedule shows; the first day when unset
  selectedDate?: string;
  sessions: Session[];
  speakers: Speaker[];
  favorites: number[];
  locations: Location[];
  filteredCategories: string[];
  favoritesOnly: boolean;
  searchText?: string;
  mapCenterId?: number;
  loading?: boolean;
  allCategories: string[];
  menuEnabled: boolean;
}
