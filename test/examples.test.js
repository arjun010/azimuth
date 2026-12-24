import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import azimuth from '../src/azimuth.js';
import { changeDescription } from '../src/facts.js';
import { buildView, parseCSV } from '../src/model.js';
import { readSpec } from '../src/spec.js';

const read = path => readFile(new URL('../examples/' + path, import.meta.url), 'utf8');
const examples = JSON.parse(await read('index.json'));
const factCounts = { '504':5, acs:6, colleges:8, covid:2, diabetes:5, 'flight-delays':4,
  olympics:5, 'sales-geo-analysis':3, superstore:7 };

for (const {slug} of examples) {
  test(slug + ' generates standalone data facts', async () => {
    const spec = JSON.parse(await read(slug + '/dashboard.json'));
    const rows = parseCSV(await read(slug + '/data.csv'));
    await azimuth.init(spec,rows);
    const facts = azimuth.getDataFacts();
    assert.equal(facts.length,factCounts[slug]);
    assert.ok(facts.every(fact => !/undefined|NaN|no matching data/.test(fact)));
  });
}

test('the Azimuth and Vega-Lite COVID examples use the same data and facts', async () => {
  const csv = await read('covid/data.csv');
  assert.equal(csv,await read('vega-lite/data.csv'));
  const rows = parseCSV(csv);
  assert.equal(rows.length,174);
  const native = JSON.parse(await read('covid/dashboard.json'));
  const external = JSON.parse(await read('vega-lite/dashboard.json'));
  await azimuth.init(native,rows);
  const facts = azimuth.getDataFacts();
  await azimuth.init(external,rows);
  assert.deepEqual(azimuth.getDataFacts(),facts);
  assert.ok(facts.some(fact=>fact.includes('2020-04-12') && fact.includes('50,740')));
  assert.ok(facts.some(fact=>fact.includes('US') && fact.includes('568,573')));
});

test('Colleges Private to Public uses full-precision calculations and the prior minimum', async () => {
  const spec = readSpec(JSON.parse(await read('colleges/dashboard.json')));
  const rows = parseCSV(await read('colleges/data.csv'));
  const views = selection => new Map(spec.blocks.map(block => [block.id,
    buildView(block,rows.filter(row=>row['College Type']===selection))]));
  const change = { before:views('Private'), previous:'College Type: Private', skip:'college-type-breakdown' };
  const active = 'College Type: Public';
  assert.deepEqual(changeDescription(spec.blocks,views('Public'),change,active,'summary'),{
    intro:'8 blocks updated. For the selection of College Type: Public, key observations include:',
    facts:[
      'average Tuition Cost is 8443.91.',
      'average Price for out-of-state students is 32789.72.',
      'average Applicants is 10043.46.',
      'average Admissions is 6018.77.',
      'State: New York has the highest value, 34, for total Count.',
      'College: University of California-Berkeley has the lowest value, 17.998, for average Admission Rate.',
      'Highest Degree: Masters has the highest value, 237, accounting for 49.79% of the total Count.'
    ]
  });
  const comparison = changeDescription(spec.blocks,views('Public'),change,active,'comparison');
  assert.equal(comparison.facts[5],
    'College: University of California-Berkeley replaced Stanford University as the category with the lowest value, 17.998, for average Admission Rate.');
  assert.equal(comparison.facts[2],'average Applicants increased by 5485.29 from 4558.17 to 10043.46.');
});


test('aggregations retain decimal inputs and skip missing measures', () => {
  const rows = [1.25, '2.5', 0, '', ' ', null, undefined, 'N/A', Infinity].map(Value=>({Value}));
  const block = {type:'metric',title:'Total',measures:['Value']};
  assert.equal(buildView(block,rows).groups[0].values[0].value,3.75);
  assert.equal(buildView({...block,aggregate:'mean'},rows).groups[0].values[0].value,1.25);
});
