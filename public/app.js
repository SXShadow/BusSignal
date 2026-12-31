const byId = (id) => document.getElementById(id);
const state = { view: 'commuter', stop: 'market', arrivals: null, busy: false, requestId: 0 };
const names = {
  stale: 'Last seen',
  passed: 'Passed stop',
  at_stop: 'At stop',
  stationary: 'ETA unavailable',
  offline: 'Disconnected',
  approaching: 'Approaching',
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function api(path, body) {
  const options = { signal: AbortSignal.timeout(3500) };
  if (body !== undefined) {
    options.method = 'POST';
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`/api${path}`, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function duration(seconds) {
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds} sec ago`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
}

function clock(seconds) {
  const hours = String(Math.floor(seconds / 3600) % 24).padStart(2, '0');
  const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

function message(text = '', error = false) {
  const node = byId('notice');
  node.textContent = text;
  node.classList.toggle('error', error);
  node.hidden = !text;
}

function renderRoute(data, offline) {
  const line = byId('route-line');
  const track = element('div', 'track');
  track.setAttribute('aria-hidden', 'true');
  line.replaceChildren(track);
  const top = (meters) => `calc(8px + ${94 * meters / data.route.lengthMeters}%)`;
  for (const stop of data.route.stops) {
    const marker = element('div', stop.id === data.stop.id ? 'route-stop selected' : 'route-stop', stop.name);
    marker.style.top = top(stop.meters);
    if (stop.id === data.stop.id) marker.setAttribute('aria-current', 'location');
    line.append(marker);
  }
  const busPositions = new Map();
  for (const bus of data.buses) {
    const position = bus.lastObservedMeters;
    const stack = busPositions.get(position) ?? 0;
    busPositions.set(position, stack + 1);
    const marker = element('span', offline || bus.status === 'stale' ? 'route-bus warning' : 'route-bus', `Bus ${bus.id}`);
    marker.style.top = top(position);
    if (stack > 0) marker.style.marginTop = `-${stack * 21}px`;
    line.append(marker);
  }
}

function renderArrivals(data, offline = false) {
  byId('clock').textContent = clock(data.clock);
  byId('poll-status').textContent = offline ? 'Disconnected · last received positions' : 'Refreshes every 5 seconds';
  const selector = byId('stop');
  if (selector.disabled) {
    selector.replaceChildren(...data.route.stops.map((stop) => new Option(stop.name, stop.id)));
    selector.disabled = false;
  }
  const rows = data.buses.map((bus) => {
    const status = offline ? 'offline' : bus.status;
    const row = element('div', 'arrival-row');
    const summary = element('div');
    const observed = offline ? 'Position from last successful refresh' : `Last seen ${duration(bus.ageSeconds)}`;
    summary.append(element('strong', 'bus-name', `Bus ${bus.id}`), element('span', 'observation', observed));
    const eta = status === 'approaching' ? `~${Math.ceil(bus.etaSeconds / 60)} min` : names[status];
    const tone = status === 'stale' || status === 'offline' ? ' warning'
      : status === 'passed' || status === 'stationary' ? ' dim' : '';
    row.append(summary, element('span', `badge${tone}`, eta));
    return row;
  });
  byId('arrival-list').replaceChildren(...rows);
  renderRoute(data, offline);
}

function renderDriver(data) {
  const focus = document.activeElement?.dataset.busId;
  byId('clock').textContent = clock(data.clock);
  const rows = data.buses.map((bus) => {
    const row = element('div', 'driver-row');
    const info = element('div');
    const signal = bus.signal ? 'Sending updates' : 'Signal paused';
    info.append(
      element('strong', 'bus-name', `Bus ${bus.id}`),
      element('span', 'observation', `${signal} · ${(bus.meters / 1000).toFixed(2)} km from start`),
      element('span', 'observation', `Last sent at ${clock(bus.lastSeenAt)}`),
    );
    const control = element('button', 'button secondary', `${bus.signal ? 'Pause' : 'Resume'} Bus ${bus.id} signal`);
    control.type = 'button';
    control.dataset.busId = bus.id;
    control.addEventListener('click', () => void controlDriver({
      action: bus.signal ? 'pause' : 'resume', busId: bus.id,
    }, control));
    row.append(info, control);
    return row;
  });
  byId('driver-list').replaceChildren(...rows);
  if (focus) byId('driver-list').querySelector(`button[data-bus-id="${focus}"]`)?.focus();
}

async function refresh() {
  const id = ++state.requestId;
  const view = state.view;
  const stop = state.stop;
  try {
    const result = await api(view === 'driver' ? '/simulator' : `/arrivals?stop=${encodeURIComponent(stop)}`);
    if (id !== state.requestId) return;
    if (view === 'driver') renderDriver(result);
    else {
      state.arrivals = result;
      byId('stop').value = result.stop.id;
      renderArrivals(result);
    }
    message();
  } catch {
    if (id !== state.requestId) return;
    message(view === 'commuter'
      ? 'Could not reach the tracker. Use Refresh to try again.'
      : 'Could not reach the simulator. Reopen this view to retry.', true);
    if (view === 'commuter' && state.arrivals?.stop.id === stop) renderArrivals(state.arrivals, true);
    else if (view === 'commuter') {
      byId('poll-status').textContent = 'Disconnected';
      byId('arrival-list').replaceChildren();
      byId('route-line').replaceChildren();
    }
  }
}

function showView(view) {
  if (state.busy) return;
  state.view = view;
  const commuter = view === 'commuter';
  byId('commuter-view').hidden = !commuter;
  byId('driver-view').hidden = commuter;
  byId('commuter-tab').setAttribute('aria-pressed', String(commuter));
  byId('driver-tab').setAttribute('aria-pressed', String(!commuter));
  byId('page-title').textContent = commuter ? 'Know when to go.' : 'Run the route.';
  byId('page-description').textContent = commuter
    ? 'Check approaching buses and see when each one last reported its position.'
    : 'Send position updates or pause a bus signal to see what riders see.';
  if (commuter) {
    byId('poll-status').textContent = 'Loading arrivals…';
    byId('arrival-list').replaceChildren();
  }
  void refresh();
}

async function controlDriver(command, control) {
  if (state.busy) return;
  state.busy = true;
  state.requestId += 1;
  control.setAttribute('aria-busy', 'true');
  try {
    renderDriver(await api('/simulator', command));
    message();
  } catch (error) {
    message(error.message, true);
  } finally {
    control.removeAttribute('aria-busy');
    state.busy = false;
  }
}

byId('commuter-tab').addEventListener('click', () => showView('commuter'));
byId('driver-tab').addEventListener('click', () => showView('driver'));
byId('refresh').addEventListener('click', () => void refresh());
byId('stop').addEventListener('change', (event) => {
  state.stop = event.target.value;
  byId('arrival-list').replaceChildren();
  byId('poll-status').textContent = 'Loading arrivals…';
  void refresh();
});
for (const seconds of [30, 120]) {
  const control = byId(`advance-${seconds}`);
  control.addEventListener('click', () => void controlDriver({ action: 'advance', seconds }, control));
}
const reset = byId('reset');
reset.addEventListener('click', () => void controlDriver({ action: 'reset' }, reset));
setInterval(() => {
  if (state.view === 'commuter') void refresh();
}, 5000);
void refresh();
