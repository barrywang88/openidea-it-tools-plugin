// Measurement tools: chronometer.

import { tool } from '../core/registry.js';
import { clear, h } from '../core/dom.js';
import { button, stats, table } from '../core/ui.js';

tool('chronometer', 'measurement', '⏱️', (root) => {
  const display = h('div', { class: 'stat' }, h('div', { class: 'v' }, '00:00.000'), h('div', { class: 'l' }, '计时'));
  const lapsBody = h('tbody');
  const state = { running: false, startedAt: 0, accumulated: 0, laps: [] };
  let timer = null;

  const elapsed = () => state.accumulated + (state.running ? performance.now() - state.startedAt : 0);
  const format = (ms) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const millis = Math.floor(ms % 1000);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  };
  const paint = () => {
    display.querySelector('.v').textContent = format(elapsed());
  };
  const renderLaps = () => {
    clear(lapsBody);
    let previous = 0;
    state.laps.forEach((lap, index) => {
      lapsBody.append(h('tr', null,
        h('td', { class: 'num' }, index + 1),
        h('td', { class: 'num' }, format(lap)),
        h('td', { class: 'num' }, format(lap - previous))));
      previous = lap;
    });
  };
  const start = () => {
    if (state.running) return;
    state.running = true;
    state.startedAt = performance.now();
    timer = setInterval(() => {
      if (!root.isConnected) {
        clearInterval(timer);
        return;
      }
      paint();
    }, 31);
  };
  const pause = () => {
    if (!state.running) return;
    state.accumulated = elapsed();
    state.running = false;
    clearInterval(timer);
    paint();
  };
  const reset = () => {
    pause();
    state.accumulated = 0;
    state.laps = [];
    renderLaps();
    paint();
  };
  const lap = () => {
    state.laps.push(elapsed());
    renderLaps();
  };

  root.append(
    h('div', { class: 'stats' }, display),
    h('div', { class: 'row tight' },
      button('开始', start, { primary: true }),
      button('暂停', pause),
      button('计次', lap),
      button('重置', reset)),
    h('div', { class: 'table-wrap' },
      h('table', { class: 'data' },
        h('thead', null, h('tr', null, h('th', { class: 'num' }, '#'), h('th', { class: 'num' }, '总时间'), h('th', { class: 'num' }, '单圈'))),
        lapsBody)),
  );
  paint();
});
