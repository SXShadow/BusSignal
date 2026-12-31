export const ROUTE = {
  id: 'green-line',
  name: 'Green Line',
  direction: 'Railway Station to Civil Hospital',
  lengthMeters: 6400,
  stops: [
    { id: 'station', name: 'Railway Station', meters: 0 },
    { id: 'college', name: 'City College', meters: 1400 },
    { id: 'market', name: 'Market Square', meters: 3200 },
    { id: 'depot', name: 'Old Bus Depot', meters: 4800 },
    { id: 'hospital', name: 'Civil Hospital', meters: 6400 },
  ],
};

export const STALE_SECONDS = 60;
const START_TIME = 8 * 3600 + 30 * 60;
const STOP_RADIUS_METERS = 40;
const MAX_SPEED_METERS_PER_SECOND = 30;

export class TransitError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function estimateArrival(observation, stopMeters, now) {
  const ageSeconds = now - observation.observedAt;
  const remainingMeters = stopMeters - observation.meters;
  let status;
  let etaSeconds = null;

  if (ageSeconds >= STALE_SECONDS) status = 'stale';
  else if (Math.abs(remainingMeters) <= STOP_RADIUS_METERS) status = 'at_stop';
  else if (remainingMeters < 0) status = 'passed';
  else if (observation.speed === 0) status = 'stationary';
  else {
    status = 'approaching';
    etaSeconds = Math.ceil(remainingMeters / observation.speed);
  }

  return { status, etaSeconds, ageSeconds };
}

export function createTransit() {
  let now;
  let buses;

  function report(bus) {
    bus.observation = { meters: bus.meters, speed: bus.speed, observedAt: now };
  }

  function reset() {
    now = START_TIME;
    buses = [
      { id: '12', meters: 500, speed: 8, signal: true },
      { id: '27', meters: 2050, speed: 6, signal: true },
    ];
    buses.forEach(report);
  }

  function findBus(id) {
    const bus = buses.find((item) => item.id === id);
    if (!bus) throw new TransitError(404, 'That bus is not part of this route.');
    return bus;
  }

  function publish(id, observation) {
    const bus = findBus(id);
    const { meters, speed, observedAt } = observation;
    if (!Number.isFinite(meters) || meters < 0 || meters > ROUTE.lengthMeters
      || !Number.isFinite(speed) || speed < 0 || speed > MAX_SPEED_METERS_PER_SECOND
      || !Number.isSafeInteger(observedAt) || observedAt < START_TIME || observedAt > now) {
      throw new TransitError(400, 'Send a valid route distance, speed and simulation timestamp.');
    }
    if (observedAt <= bus.observation.observedAt) {
      throw new TransitError(409, 'This observation is older than or equal to the latest update.');
    }

    bus.meters = meters;
    bus.speed = speed;
    bus.observation = { meters, speed, observedAt };
    return bus.observation;
  }

  function advance(seconds) {
    if (!Number.isSafeInteger(seconds) || seconds < 1 || seconds > 300) {
      throw new TransitError(400, 'Advance the clock by 1 to 300 seconds.');
    }
    now += seconds;
    for (const bus of buses) {
      bus.meters = Math.min(ROUTE.lengthMeters, bus.meters + bus.speed * seconds);
      if (bus.meters === ROUTE.lengthMeters) bus.speed = 0;
      if (bus.signal) report(bus);
    }
  }

  function simulator() {
    return {
      clock: now,
      route: ROUTE,
      buses: buses.map(({ observation, ...bus }) => ({ ...bus, lastSeenAt: observation.observedAt })),
    };
  }

  function control({ action, busId, seconds }) {
    switch (action) {
      case 'reset':
        reset();
        break;
      case 'advance':
        advance(seconds);
        break;
      case 'pause':
        findBus(busId).signal = false;
        break;
      case 'resume': {
        const bus = findBus(busId);
        bus.signal = true;
        report(bus);
        break;
      }
      default:
        throw new TransitError(400, 'Unknown simulator action.');
    }
    return simulator();
  }

  reset();

  return {
    arrivals(stopId = 'market') {
      const stop = ROUTE.stops.find((item) => item.id === stopId);
      if (!stop) throw new TransitError(404, 'This stop is not served by the Green Line.');
      return {
        clock: now,
        route: ROUTE,
        stop,
        buses: buses.map(({ id, observation }) => ({
          id,
          lastObservedMeters: observation.meters,
          ...estimateArrival(observation, stop.meters, now),
        })),
      };
    },
    simulator,
    control,
    publish,
  };
}
