import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { makeServer } from '../src/server.js';
import { createTransit, estimateArrival } from '../src/transit.js';

test('ETA uses remaining route distance and the reported speed', () => {
  const observation = { meters: 1000, speed: 10, observedAt: 100 };
  assert.deepEqual(estimateArrival(observation, 1600, 110), {
    status: 'approaching', ageSeconds: 10, etaSeconds: 60,
  });
  assert.equal(estimateArrival(observation, 1030, 110).status, 'at_stop');
  assert.equal(estimateArrival(observation, 900, 110).status, 'passed');
  assert.equal(estimateArrival({ ...observation, speed: 0 }, 1600, 110).etaSeconds, null);
  assert.equal(estimateArrival(observation, 1600, 159).status, 'approaching');
  assert.deepEqual(estimateArrival(observation, 1600, 160), {
    status: 'stale', ageSeconds: 60, etaSeconds: null,
  });
});

test('signal loss preserves the last reported position and recovery publishes the new one', () => {
  const transit = createTransit();
  const initial = transit.arrivals('market').buses[0];
  transit.control({ action: 'pause', busId: '12' });
  transit.control({ action: 'advance', seconds: 120 });

  const [lost, transmitting] = transit.arrivals('market').buses;
  assert.equal(lost.status, 'stale');
  assert.equal(lost.etaSeconds, null);
  assert.equal(lost.lastObservedMeters, initial.lastObservedMeters);
  assert.equal(transmitting.ageSeconds, 0);
  assert.ok(transit.simulator().buses[0].meters > lost.lastObservedMeters);

  transit.control({ action: 'resume', busId: '12' });
  const recovered = transit.arrivals('market').buses[0];
  assert.equal(recovered.status, 'approaching');
  assert.equal(recovered.ageSeconds, 0);
  assert.ok(recovered.etaSeconds < initial.etaSeconds);
  transit.control({ action: 'reset' });
  assert.deepEqual(transit.arrivals('market').buses[0], initial);
});

test('invalid and out-of-order telemetry leaves the newest observation unchanged', () => {
  const transit = createTransit();
  transit.control({ action: 'pause', busId: '12' });
  const { clock } = transit.control({ action: 'advance', seconds: 30 });
  const observation = { observedAt: clock, speed: 7, meters: 720 };
  assert.deepEqual(transit.publish('12', observation), observation);
  assert.throws(() => transit.publish('12', { ...observation, meters: 700 }), { status: 409 });
  assert.throws(() => transit.publish('12', { ...observation, observedAt: clock - 1 }), { status: 409 });
  assert.throws(() => transit.publish('12', { ...observation, observedAt: clock + 1 }), { status: 400 });
  assert.throws(() => transit.publish('12', { ...observation, meters: 7000 }), { status: 400 });
  assert.equal(transit.arrivals().buses[0].lastObservedMeters, 720);
});

test('missing route stops and invalid simulation commands fail without changing state', () => {
  const transit = createTransit();
  const initial = transit.simulator();
  assert.throws(() => transit.arrivals('missing'), { status: 404 });
  assert.throws(() => transit.control({ action: 'pause', busId: '99' }), { status: 404 });
  assert.throws(() => transit.control({ action: 'advance', seconds: -30 }), { status: 400 });
  assert.throws(() => transit.control({ action: 'unknown' }), { status: 400 });
  assert.deepEqual(transit.simulator(), initial);
});

test('HTTP commuter and simulator endpoints expose fresh, stale and recovered data', async (t) => {
  const server = makeServer().listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}`;

  async function post(path, payload) {
    return fetch(`${url}/api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  const arrivalUrl = `${url}/api/arrivals?stop=market`;
  const bus = async () => (await (await fetch(arrivalUrl)).json()).buses[0];
  const page = await fetch(url);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /BusSignal/);
  assert.deepEqual(await (await fetch(`${url}/api/health`)).json(), { status: 'ok' });
  assert.equal((await fetch(`${url}/api/arrivals?stop=missing`)).status, 404);
  assert.equal((await bus()).status, 'approaching');
  assert.equal((await post('/simulator', { action: 'pause', busId: '12' })).status, 200);
  const advanced = await post('/simulator', { action: 'advance', seconds: 120 });
  const { clock } = await advanced.json();
  assert.equal((await bus()).status, 'stale');
  assert.equal((await bus()).etaSeconds, null);
  const observation = { observedAt: clock, speed: 8, meters: 1400 };
  assert.equal((await post('/buses/12/observations', observation)).status, 201);
  assert.equal((await post('/buses/12/observations', observation)).status, 409);
  assert.equal((await bus()).status, 'approaching');
  assert.equal((await post('/simulator', { action: 'reset' })).status, 200);
  assert.equal((await bus()).lastObservedMeters, 500);
});
