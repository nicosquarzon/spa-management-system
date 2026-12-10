export type TimeInterval = {
  startsAt: Date;
  endsAt: Date;
};

export const isHalfHourBoundary = (value: Date) =>
  value.getUTCMinutes() % 30 === 0 &&
  value.getUTCSeconds() === 0 &&
  value.getUTCMilliseconds() === 0;

export const availableStartTimes = (
  window: TimeInterval,
  durationMinutes: number,
  occupied: TimeInterval[],
) => {
  const durationMs = durationMinutes * 60_000;
  const slots: Date[] = [];

  for (
    let start = window.startsAt.getTime();
    start + durationMs <= window.endsAt.getTime();
    start += 30 * 60_000
  ) {
    const end = start + durationMs;
    const overlapsAppointment = occupied.some(
      (appointment) =>
        start < appointment.endsAt.getTime() &&
        end > appointment.startsAt.getTime(),
    );

    if (!overlapsAppointment) {
      slots.push(new Date(start));
    }
  }

  return slots;
};
