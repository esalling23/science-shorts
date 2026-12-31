import { CENTISECONDS_PER_SECOND, SECONDS_PER_MINUTE, MINUTES_PER_HOUR } from "./constants";

export const twoDigits = (value: number) => String(value).padStart(2, '0');
export const formatTimestamp = (timeInSeconds: number): string => {
  const totalCentiseconds = Math.round(timeInSeconds * CENTISECONDS_PER_SECOND);
  const centiseconds = totalCentiseconds % CENTISECONDS_PER_SECOND;

  const totalSeconds = Math.floor(totalCentiseconds / CENTISECONDS_PER_SECOND);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;

  const totalMinutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const minutes = totalMinutes % MINUTES_PER_HOUR;

  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);

  return `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}.${twoDigits(centiseconds)}`;
}