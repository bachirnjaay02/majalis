export const prayerReminderKeys = [
  "fajr",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
] as const;

export type PrayerReminderKey = (typeof prayerReminderKeys)[number];

export const prayerReminderLabels: Record<PrayerReminderKey, string> = {
  fajr: "Fajr",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};

export function isPrayerReminderKey(value: string): value is PrayerReminderKey {
  return prayerReminderKeys.some((key) => key === value);
}
