export interface ActivityPreset {
  name: string;
  domain: string;
  activityType: string;
  minutes: number;
  location: string;
  planned: boolean;
}

export const ACTIVITY_PRESETS: ActivityPreset[] = [
  {
    name: "Friday temple sevā",
    domain: "Sevā",
    activityType: "Friday temple sevā",
    minutes: 180,
    location: "Temple",
    planned: true,
  },
  {
    name: "Harināma near home",
    domain: "Harināma",
    activityType: "Harināma — near home",
    minutes: 120,
    location: "Public",
    planned: true,
  },
  {
    name: "Harināma on the plaza",
    domain: "Harināma",
    activityType: "Harināma — plaza",
    minutes: 120,
    location: "Public",
    planned: true,
  },
  {
    name: "Sunday feast",
    domain: "Temple Program",
    activityType: "Sunday feast",
    minutes: 180,
    location: "Temple",
    planned: true,
  },
];
