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
import { issueFilters, studyIssues } from './complaints.mjs';
import { money, compare, referencePrice, closestYear } from './model.mjs';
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
  let price, pinned;
  const filters = issueFilters(params);
  const study = () => pinned
    ? { ...state(), pinArea: pinned.region, pinYear: pinned.year }
    : state();
  function selectCell(region, year) {
    $('region').value = region;
    $('year').value = String(year);
    draw();
  }
  function compareCells(hist, region, year, edition) {
    const here = referencePrice(hist, region, year);
    const available = $('available');
    const nearest = here ? undefined : closestYear(hist, region, year);
    const reference = $('reference');
    reference.replaceChildren();
    $('pin').hidden = !here || !!pinned;
    $('unpin').hidden = !pinned;
    $('swap').hidden = !pinned || !here ||
      (pinned.region === region && pinned.year === year);
    if (pinned) {
      const label = (area[pinned.region] || pinned.region) + ' · ' + pinned.year;
      reference.append(el('div', 'Pinned · ' + label + ' · ' + money(pinned.price)));
      if (here) {
        const delta = here.price - pinned.price;
        const prompt = !$('swap').hidden ? 'Same monthly price.' : 'Choose another year or area above, or select a bar below.';
        reference.append(el('strong', delta
          ? money(Math.abs(delta)) + (delta > 0 ? ' more' : ' less') + ' per month than pinned'
          : prompt));
        if (edition === 'archive' && ['Iqaluit', 'Whitehorse', 'Yellowknife'].includes(pinned.region))
          reference.append(link('Northern city table', cfg.sources['2023'] + '#s5.3'));
        else if (edition === 'archive')
          reference.append(link('Historical table', cfg.sources['2023'] + '#tablea2.2'));
      }
    } else if (here) {
      reference.append('Compare two years or areas at this service level.');
    }
    if (!here) {
      if (nearest !== undefined) {
        available.textContent = 'See ' + nearest + ' price';
        available.onclick = () => {
          selectCell(region, nearest);
          $(pinned ? 'unpin' : 'pin').focus({preventScroll: true});
        };
      } else if (edition !== 'archive' && !hist.some(row => Number.isFinite(row[4]))) {
        reference.append(link('See the separate 2025 advertised prices', '#offers'));
      } else {
        reference.append(el('p', 'Choose another study area or service level.'));
      }
    }
    available.hidden = nearest === undefined;
    $('compare').hidden = !here && !pinned && available.hidden;
    $('pin').onclick = () => {
      pinned = here;
      draw();
      $('unpin').focus({preventScroll: true});
    };
    $('unpin').onclick = () => {
      pinned = null;
      draw();
      $(here ? 'pin' : 'year').focus();
    };
    $('swap').onclick = () => {
      const target = pinned;
      pinned = here;
      selectCell(target.region, target.year);
    };
  }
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
    $('shared').textContent = 'Shared links include study selections only.';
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
    if (reset)
      pinned = referencePrice(hist, want.pinArea, Number(want.pinYear));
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
        'Study average in Canadian dollars. Bars start at zero. A dash means no price.',
      ),
      link('Open the ' + (old ? '2023' : '2025') + ' study table', url),
    );
    compareCells(hist, r, y, s);
    const issues = studyIssues(study(), filters, params.get('region'));
    $('complaints').hidden = !issues;
    if (issues) {
      $('issueLink').href = issues.href;
      $('issueLink').textContent = issues.label;
    }
    $('method').textContent = old
      ? 'Original 2023 speed bands. Some series begin later than 2008. The three northern cities have a separate 2023 observation only.'
      : (mobile
          ? 'Levels 2–6 include unlimited nationwide talk and text. Level 1 can include under 5 GB in 2025. The top tier requires at least 150 Mbps. '
          : 'The 2025 speed minimums overlap. Earlier editions used different speed ranges. ') +
        'ISED grouped earlier prices to approximate newer levels. The historical columns use the older market groupings. These lines do not track a single plan.';
    // Area names use the study codes in the bars. Spell them out in the accessible name.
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
        'hbar printable' + (picked ? ' picked' : ''),
      );
      b.setAttribute('aria-pressed', String(picked));
      const name = id === 'region' && area[title] ? title + ' · ' + area[title] : title;
      b.setAttribute('aria-label', name + ' · ' + (n === null ? 'No published price' : money(n) + ' per month'));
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
  $('jump-bill').hidden = false;
  $('jump-bill').onclick = () => {
    $('bill').focus({ preventScroll: true });
    $('bill').scrollIntoView({ block: 'center' });
  };
  for (const back of document.querySelectorAll('.back')) back.onclick = () => {
    $('headline').focus({ preventScroll: true });
    $('headline').scrollIntoView({ block: 'center' });
  };
  $('bill').oninput = $('speed').oninput = receipt;
  $('clear').onclick = () => {
    $('bill').value = $('speed').value = '';
    receipt();
    $('bill').focus();
  };
  $('service').onchange = () => {
    $('speed').value = '';
    draw(true, {});
  };
  $('level').onchange = () => {
    pinned = null;
    draw();
  };
  for (const id of ['year', 'region']) $(id).onchange = () => draw();
  $('early').onclick = () => {
    $('service').value = 'archive';
    $('speed').value = '';
    draw(true, { year: 2008 });
    $('work').scrollIntoView();
  };
  if (cfg.bands[params.get('service')] instanceof Array)
    $('service').value = params.get('service');
  draw(true, Object.fromEntries(params));
  ready(study);
}
main().catch(fail);
