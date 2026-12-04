import {rateScenario} from './shock.mjs';
import {currency} from './model.mjs';

const form = document.querySelector('#rate-scenario-form');
const status = document.querySelector('#rate-scenario-status');
const result = document.querySelector('#rate-scenario-result');
const plot = document.querySelector('#rate-plot');
const picker = document.querySelector('#inspect-rate');
const rateNumber = new Intl.NumberFormat('en-CA', {maximumFractionDigits: 12});
const shortMoney = new Intl.NumberFormat('en-CA', {notation: 'compact', maximumFractionDigits: 1});
const percent = rate => rateNumber.format(rate) + '%';
const change = cents => cents > 0 ? '+' + currency(cents) : currency(cents);
let scenario;
let points = [];

function svg(name, attrs, label) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (label !== undefined) node.textContent = label;
  return node;
}

function scaleLabel(cents) {
  if (Math.abs(cents) < 100000) return change(cents).replace(/\.00$/, '');
  return (cents < 0 ? '−$' : '+$') + shortMoney.format(Math.abs(cents) / 100);
}

function draw() {
  if (!scenario || result.hidden) return;
  const width = Math.max(210, Math.floor(plot.clientWidth));
  const height = width < 360 ? 165 : 178;
  plot.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  const left = 60, right = width - 31, top = 13, bottom = height - 29;
  const rows = scenario.rows;
  const minRate = rows[0].rate, maxRate = rows.at(-1).rate;
  const min = rows[0].payment - scenario.before, max = rows.at(-1).payment - scenario.before;
  const span = Math.max(max - min, 2);
  const magnitude = 10 ** Math.floor(Math.log10(span / 3));
  const step = Math.max(1, magnitude * [1, 2, 5, 10].find(n => n * magnitude >= span / 3));
  const yLow = Math.floor(min / step) * step;
  const yHigh = Math.max(yLow + step, Math.ceil(max / step) * step);
  const y = value => bottom - (value - yLow) / (yHigh - yLow) * (bottom - top);
  points = rows.map(row => ({
    x: left + (row.rate - minRate) / (maxRate - minRate) * (right - left),
    y: y(row.payment - scenario.before),
  }));
  const content = [];
  for (let tick = yLow; tick <= yHigh; tick += step) {
    const lineY = y(tick);
    content.push(svg('line', {x1: left, x2: right, y1: lineY, y2: lineY, class: tick === 0 ? 'baseline-rule' : 'guide-rule'}));
    content.push(svg('text', {x: left - 8, y: lineY + 4, 'text-anchor': 'end'}, scaleLabel(tick)));
  }
  const path = points.map((p, i) => (i ? 'L' : 'M') + p.x + ',' + p.y).join(' ');
  content.push(svg('path', {d: path, fill: 'none', class: 'curve-line'}));
  const active = Number(picker.value);
  points.forEach((p, i) => {
    if (rows[i].rate === scenario.oldRate) {
      content.push(svg('circle', {cx: p.x, cy: p.y, r: 7, class: 'current-mark'}));
    }
    if (i !== active) content.push(svg('circle', {cx: p.x, cy: p.y, r: 3, class: 'rate-mark'}));
  });
  const mark = points[active];
  content.push(svg('line', {x1: mark.x, x2: mark.x, y1: top, y2: bottom, class: 'inspect-rule'}));
  content.push(svg('circle', {cx: mark.x, cy: mark.y, r: 5, class: 'inspect-mark'}));
  // Intermediate rate labels can coincide when the visitor enters rates far apart.
  // Show the domain ends and reserve the precise inspected rate for the selector.
  for (const i of [0, rows.length - 1]) {
    content.push(svg('text', {x: points[i].x, y: height - 7, 'text-anchor': i === 0 ? 'start' : 'end'}, percent(rows[i].rate)));
  }
  plot.replaceChildren(...content);
}

function inspect(index) {
  picker.value = index;
  const row = scenario.rows[index], delta = row.payment - scenario.before;
  document.querySelector('#rate-after').textContent = currency(row.payment);
  document.querySelector('#rate-difference').textContent = change(delta) + ' / month';
  document.querySelector('#previous-rate').disabled = index === 0;
  document.querySelector('#next-rate').disabled = index === scenario.rows.length - 1;
  plot.setAttribute('aria-label', 'Change in monthly payment by annual renewal rate. At ' + percent(row.rate)
    + ' the estimated monthly payment is ' + currency(row.payment) + ', a change of ' + change(delta) + '.');
  draw();
}

function calculate() {
  try {
    const inputs = new FormData(form);
    scenario = rateScenario(inputs.get('scenarioBalance'), inputs.get('scenarioMonths'),
      inputs.get('scenarioOldRate'), inputs.get('scenarioNewRate'));
    document.querySelector('#rate-before').textContent = currency(scenario.before);
    document.querySelector('#current-rate-label').textContent = percent(scenario.oldRate);
    const body = document.querySelector('#rate-scenario-rows');
    body.replaceChildren();
    picker.replaceChildren();
    for (const [index, row] of scenario.rows.entries()) {
      picker.add(new Option(percent(row.rate), index));
      const tr = document.createElement('tr');
      for (const value of [percent(row.rate), currency(row.payment), change(row.payment - scenario.before)]) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      body.append(tr);
    }
    result.hidden = false;
    inspect(scenario.rows.findIndex(row => row.rate === scenario.newRate));
    status.textContent = 'Payment estimates updated.';
  } catch (error) {
    scenario = null;
    result.hidden = true;
    status.textContent = error.message;
  }
}

const months = form.elements.scenarioMonths;
function describeTimeLeft() {
  const count = months.valueAsNumber;
  const years = Math.floor(count / 12);
  const rest = count % 12;
  const parts = [];
  if (years) parts.push(`${years} year${years === 1 ? '' : 's'}`);
  if (rest) parts.push(`${rest} month${rest === 1 ? '' : 's'}`);
  document.querySelector('#years-left').textContent = months.validity.valid && count > 0
    ? `Time left to pay off the mortgage · ${parts.join(' and ')}` : '';
}
months.addEventListener('input', describeTimeLeft);
describeTimeLeft();
for (const button of form.querySelectorAll('[data-years]')) {
  button.addEventListener('click', () => {
    months.value = Number(button.dataset.years) * 12;
    describeTimeLeft();
    calculate();
  });
}
form.addEventListener('submit', event => {event.preventDefault(); calculate();});
form.addEventListener('input', () => {
  scenario = null;
  result.hidden = true;
  status.textContent = 'Inputs changed. Calculate to update the chart.';
});
picker.addEventListener('change', () => inspect(Number(picker.value)));
document.querySelector('#previous-rate').addEventListener('click', () => inspect(Number(picker.value) - 1));
document.querySelector('#next-rate').addEventListener('click', () => inspect(Number(picker.value) + 1));
plot.addEventListener('click', event => {
  const x = event.clientX - plot.getBoundingClientRect().left;
  let nearest = 0;
  points.forEach((point, index) => {
    if (Math.abs(point.x - x) < Math.abs(points[nearest].x - x)) nearest = index;
  });
  inspect(nearest);
});
document.querySelector('#scenario-controls').disabled = false;
new ResizeObserver(draw).observe(plot);
calculate();
