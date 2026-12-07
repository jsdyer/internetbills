import {
  $,
  el,
  box,
  button,
  options,
  read,
  params,
  ready,
  fail,
  download,
  meter,
  link,
} from './common.mjs';
import { money, compare } from './model.mjs';
const state = () =>
  Object.fromEntries(
    ['service', 'level', 'region', 'year'].map((k) => [k, $(k).value]),
  );
const area = {
  NS: 'Nova Scotia',
  QC: 'Québec',
  ON: 'Ontario',
  MB: 'Manitoba',
  SK: 'Saskatchewan',
  BC: 'British Columbia',
  AC: 'Atlantic',
  NU: 'Nunavut',
  'BC+AB': 'BC + AB',
  'YT+NT': 'YT + NT',
};
async function main() {
  const [cfg, prices] = await Promise.all([read('settings'), read('prices')]);
  $('newSource').href = cfg.sources['2025'];
  $('oldSource').href = cfg.sources['2023'];
  let price;
  function receipt() {
    const r = compare($('bill').value, $('speed').value, price),
      mobile = $('service').value === 'mobile',
      out = $('receipt');
    out.replaceChildren();
    if (!r) {
      out.textContent = 'Enter a monthly charge to see a comparison.';
      return;
    }
    const line = (k, v) =>
      out.append(box('p', '', el('span', k), el('strong', v)));
    line('Your bill × 12', money(r.annual));
    if (r.unit !== null)
      line(mobile ? 'Per included GB' : 'Per advertised Mbps', money(r.unit));
    if (r.delta === null) out.append('No published price for this selection.');
    else if (!r.delta)
      out.append('Your monthly charge matches this study price.');
    else {
      const direction = r.delta > 0 ? 'above' : 'below';
      line('Per month ' + direction + ' study', money(Math.abs(r.delta)));
      line('Over 12 months at those prices', money(Math.abs(r.delta) * 12));
    }
  }
  function draw(reset = false, want = state()) {
    const s = $('service').value,
      old = s === 'archive',
      mobile = s === 'mobile';
    if (reset)
      options(
        $('level'),
        cfg.bands[s].map((b, i) => [i + 1, b + (mobile ? '' : ' Mbps')]),
        want.level || (old ? 1 : mobile ? 3 : 4),
      );
    const level = +$('level').value,
      rows = prices.filter(([a, b]) => a === s && b === level),
      hist = rows.filter((r) => !r[3].endsWith(' available'));
    const years = [...new Set(hist.map((r) => r[2]))],
      regions = [...new Set(hist.map((r) => r[3]))].sort((a, b) =>
        a === 'Canada' ? -1 : b === 'Canada' ? 1 : a.localeCompare(b),
      );
    options(
      $('region'),
      regions.map((r) => [r, area[r] || r]),
      want.region || 'Canada',
    );
    options($('year'), [...years].reverse(), want.year);
    const y = +$('year').value,
      r = $('region').value,
      v = (year, region) =>
        hist.find((a) => a[2] === year && a[3] === region)?.[4] ?? null;
    price = v(y, r);
    const label = $('level').selectedOptions[0].textContent,
      place = area[r] || r,
      city = ['Iqaluit', 'Yellowknife', 'Whitehorse'].includes(r);
    const url = old
      ? cfg.sources['2023'] + (city ? '#s5.3' : '#tablea2.2')
      : cfg.sources['2025'] + (mobile ? '#t5' : '#t6');
    $('headline').replaceChildren(
      el('small', place + ' · ' + y + ' · ' + label),
      el(
        'h2',
        price === null ? 'No published price' : money(price) + ' / month',
      ),
      el(
        'p',
        'Study average in Canadian dollars. All bars start at zero. A dash means no price.',
      ),
      link('Open the ' + (old ? '2023' : '2025') + ' study table', url),
    );
    $('method').textContent = old
      ? 'Original 2023 speed bands. Some series begin later than 2008. The three northern cities have a separate 2023 observation only.'
      : (mobile
          ? 'Levels 2–6 include unlimited nationwide talk and text. Level 1 can include under 5 GB in 2025. The top tier requires at least 150 Mbps. '
          : 'The 2025 speed minimums overlap. Earlier editions used different speed ranges. ') +
        'ISED grouped earlier prices to approximate newer levels. The historical columns use the older market groupings. These lines do not track a single plan.';
    $('historyTitle').textContent = place + ' over time';
    $('placeTitle').textContent = y + ' by area';
    const max = Math.max(0, ...hist.map((a) => a[4] || 0));
    function row(title, n, id, key, picked) {
      const b = button(
        title,
        () => {
          $(id).value = key;
          draw();
          document
            .querySelector(
              '#' +
                (id === 'year' ? 'history' : 'places') +
                ' [aria-pressed=true]',
            )
            ?.focus({ preventScroll: true });
        },
        'hbar' + (picked ? ' picked' : ''),
      );
      b.setAttribute('aria-pressed', String(picked));
      b.append(meter(n, max), el('b', money(n)));
      return b;
    }
    $('history').replaceChildren(
      ...years.map((a) => row(a, v(a, r), 'year', a, a === y)),
    );
    $('places').replaceChildren(
      ...regions.map((a) => row(a, v(y, a), 'region', a, a === r)),
    );
    $('unit').textContent = mobile ? 'Included GB' : 'Advertised Mbps';
    $('offers').hidden = old;
    const pairs = rows.filter((a) => Array.isArray(a[4])),
      ceiling = Math.max(0, ...pairs.flatMap((a) => a[4]));
    $('pairs').replaceChildren(
      ...pairs.map((a) => {
        const [avg, low] = a[4],
          code = a[3].split(' ')[0];
        return box(
          'div',
          'pair',
          el('strong', area[code] || code),
          ...[
            [low, 'Lowest'],
            [avg, 'Average'],
          ].map(([n, k]) =>
            box('div', 'hbar', k, meter(n, ceiling), el('b', money(n))),
          ),
        );
      }),
    );
    $('caution').textContent =
      mobile && level === 5
        ? 'The source repeats Québec and omits Atlantic Canada at this level. We show Québec once.'
        : '';
    $('csv').onclick = () =>
      download('internet-bills-' + s + '-' + level + '.csv', [
        [
          'edition',
          'service',
          'level',
          'year',
          'study area',
          'monthly CAD',
          'source',
        ],
        ...hist.map((a) => [
          old ? 2023 : 2025,
          s,
          label,
          a[2],
          a[3],
          a[4] == null ? '' : (a[4] / 100).toFixed(2),
          cfg.sources[old ? '2023' : '2025'],
        ]),
      ]);
    receipt();
  }
  $('bill').oninput = $('speed').oninput = receipt;
  $('clear').onclick = () => {
    $('bill').value = $('speed').value = '';
    receipt();
  };
  $('service').onchange = () => {
    $('speed').value = '';
    draw(true, {});
  };
  for (const id of ['level', 'year', 'region']) $(id).onchange = () => draw();
  $('early').onclick = () => {
    $('service').value = 'archive';
    $('speed').value = '';
    draw(true, { year: 2008 });
    $('work').scrollIntoView();
  };
  if (cfg.bands[params.get('service')] instanceof Array)
    $('service').value = params.get('service');
  draw(true, Object.fromEntries(params));
  ready(state);
}
main().catch(fail);
