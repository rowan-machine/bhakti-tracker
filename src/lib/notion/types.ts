export type Moment = "Morning" | "Work" | "Reading" | "Evening";

export interface DailyCheckinInput {
  date: string;
  moment: Moment;
  values: Record<string, unknown>;
}

export interface DailyCheckin {
  id: string;
  appKey: string;
  completedMoments: Moment[];
  cycleId?: string;
  date: string;
  values: Record<string, unknown>;
}

export interface ActivityInput {
  date: string;
  clientSaveToken: string;
  domain: string;
  activityType: string;
  minutes: number;
  location: string;
  planned: boolean;
  presence?: number;
  energyEffect?: number;
  notes?: string;
}

export interface Activity {
  id: string;
  appKey: string;
  date: string;
  domain: string;
  activityType: string;
  minutes: number;
  location: string;
  planned: boolean;
  presence?: number;
  energyEffect?: number;
  notes?: string;
}
