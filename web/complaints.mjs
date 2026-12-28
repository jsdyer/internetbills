// Match CCTS issue workbook labels exactly. A study area is a market, never a
// provider. Only the offer archive has brands. JUCE has no matching label.
const places = new Map([
  ['QC','Quebec'], ['ON','Ontario'], ['MB','Manitoba'], ['NS','Nova Scotia'],
  ['SK','Saskatchewan'], ['BC','British Columbia'],
]);
const brands = new Map([
  ['ebox','EBOX'], ['eastlink','Eastlink'], ['purple','Purple Cow Internet'],
]);
const services = new Map([['fixed','Internet'], ['mobile','Wireless']]);

// Only public explorer filters may return. CCTS checks dropdown membership
// against the actual edition. Never forward the whole hash, a URL or a form.
export function issueFilters(params) {
  if (!/^20\d\d$/.test(params.get('iy'))) return {};
  const filters = {iy: params.get('iy')};
  for (const key of ['ip','place','line','with','scope','topic']) {
    const text = params.get(key);
    if (text && text.length <= 180 && !/[\x00-\x1f<>]/.test(text)) filters[key] = text;
  }
  return filters;
}

function destination(label, filters, choices) {
  const query = new URLSearchParams({...filters, ...choices});
  return {label, href:'https://coolcode.ca/ccts-ledger/?' + query + '#issues'};
}

export function studyIssues(choice, filters, originalRegion) {
  const {service, level, region, year} = choice;
  const line = services.get(service);
  if (!line || !/^202[345]$/.test(year)) return;
  const place = places.get(region);
  const match = filters.iy === year && (!filters.line || filters.line === line)
    && (originalRegion === region || (filters.place || '') === (place || ''));
  const selected = match ? filters : {iy:year, line, ...(place && {place})};
  const label = match ? 'Back to CCTS issues' : line + ' issues in CCTS Ledger';
  const area = match && selected.place ? selected.place : region;
  const study = {service, level, region, priceYear:year};
  if (choice.pinArea) Object.assign(study, {pinArea:choice.pinArea, pinYear:choice.pinYear});
  return destination(label + ' · ' + area + ' ' + year, selected, study);
}

export function offerIssues(pair, filters) {
  const [A,B] = pair.map(row => row.token);
  const names = [...new Set(pair.map(row => brands.get(row.key)).filter(Boolean))];
  const missing = [...new Set(pair.filter(row => !brands.has(row.key)).map(row => row.provider))];
  const selected = {iy:'2025', line:'Internet'};
  if (names.length) selected.ip = names[0];
  if (names.length === 2) selected.with = names[1];
  if (names.length === 1 && names[0] === 'EBOX') selected.place = 'Quebec';
  if (!names.length && pair.every(row => row.key === 'juce')) selected.place = 'British Columbia';
  const match = filters.iy && (!filters.line || filters.line === 'Internet')
    && names.every(name => name === filters.ip || name === filters.with)
    && (names.length > 0 || !filters.ip);
  const provider = names.join(' and ') || 'all providers';
  const label = match ? 'Back to CCTS issues' : 'CCTS internet issues for ' + provider;
  const scope = match ? filters : selected;
  const location = scope.place ? ' · ' + scope.place : ' · Canada';
  return {
    ...destination(label + location + ', year ending July ' + scope.iy, scope, {A,B}),
    missing,
  };
}
