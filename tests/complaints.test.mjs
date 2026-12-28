import test from 'node:test';
import assert from 'node:assert/strict';
import {issueFilters, offerIssues, studyIssues} from '../web/complaints.mjs';

const query = link => Object.fromEntries(new URL(link.href).searchParams);
const choice = {service:'mobile',region:'QC',level:'3',year:'2024',pinArea:'BC',pinYear:'2023'};

test('study uses report end year, service, exact province and public pin only', () => {
  const link = studyIssues({...choice,bill:93,speed:500}, {});
  assert.equal(new URL(link.href).origin, 'https://coolcode.ca');
  assert.equal(new URL(link.href).hash, '#issues');
  assert.deepEqual(query(link), {
    iy:'2024',line:'Wireless',place:'Quebec',service:'mobile',level:'3',
    region:'QC',priceYear:'2024',pinArea:'BC',pinYear:'2023',
  });
  assert.equal(studyIssues({...choice,service:'archive'},{}),undefined);
  assert.equal(studyIssues({...choice,year:'2021'},{}),undefined);
});

test('return to both providers and original scope, including a Canada study fallback', () => {
  const fields = {iy:'2024',ip:'TELUS Communications Inc.',with:'Rogers/Shaw',
    line:'Wireless',place:'Alberta',scope:'Out-of-mandate',topic:'Billing'};
  const filters = issueFilters(new URLSearchParams({...fields,bill:'80',url:'https://example.com'}));
  assert.deepEqual(filters,fields);
  const q = query(studyIssues({...choice,region:'Canada'}, filters, 'Canada'));
  assert.equal(q.ip,fields.ip);
  assert.equal(q.with,fields.with);
  assert.equal(q.place,'Alberta');
  assert.equal(q.topic,'Billing');
  assert.equal(query(studyIssues(choice,filters,'Canada')).ip,undefined);
});

test('match only named offer brands, deduplicate and preserve exact editions', () => {
  const ebox = {key:'ebox',token:'ebox-150@2026-12-24T08:18:54+00:00',price:98765};
  const juce = {key:'juce',provider:'JUCE',token:'juce-110@2026-12-24T08:18:54+00:00'};
  const east = {key:'eastlink',token:'eastlink-940@2026-12-24T08:35:21+00:00'};
  assert.deepEqual(query(offerIssues([ebox,ebox],{})), {
    iy:'2025',line:'Internet',ip:'EBOX',place:'Quebec',A:ebox.token,B:ebox.token,
  });
  const pair = query(offerIssues([east,ebox],{}));
  assert.equal(pair.ip,'Eastlink');
  assert.equal(pair.with,'EBOX');
  assert.equal(pair.place,undefined);
  const unknown = offerIssues([juce,juce],{});
  assert.deepEqual(unknown.missing,['JUCE']);
  assert.equal(query(unknown).ip,undefined);
  assert.equal(query(unknown).place,'British Columbia');
  const selected = {iy:'2023',line:'Internet',ip:'EBOX',scope:'Out-of-mandate'};
  assert.equal(query(offerIssues([ebox,ebox],selected)).iy,'2023');
});
