export const chartNames = {
  text: 'text block', metric: 'summary statistic', bar: 'bar chart', column: 'column chart',
  pie: 'pie chart', map: 'choropleth map', histogram: 'histogram',
  'stacked-bar': 'stacked bar chart', 'grouped-bar': 'grouped bar chart',
  line: 'line chart', scatter: 'scatterplot'
};

export const format = value => value === null ? 'No data' :
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(value);

export function parseCSV(input) {
  const records = [];
  let record = [], value = '', quoted = false;
  const csv = input.replace(/^\uFEFF/, '');
  for (let index = 0; index < csv.length; index++) {
    const character = csv[index];
    if (character === '"') {
      if (quoted && csv[index + 1] === '"') {
        value += '"';
        index++;
      } else if (quoted || value === '') {
        quoted = !quoted;
      } else {
        value += character;
      }
    } else if (!quoted && [',', '\n', '\r'].includes(character)) {
      record.push(value);
      value = '';
      if (character !== ',') {
        if (character === '\r' && csv[index + 1] === '\n') index++;
        if (record.length > 1 || record[0] !== '') records.push(record);
        record = [];
      }
    } else {
      value += character;
    }
  }
  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  if (record.length || value !== '') records.push([...record, value]);
  const [fields = [], ...rows] = records;
  return rows.map(row => Object.fromEntries(fields.map((field, index) => [field, row[index] ?? ''])));
}

const numeric = value => (typeof value === 'number' ||
  (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));

export const fieldValue = value => value === null || value === undefined || value === '' ? 'Missing' : String(value);

export const timestamp = value => numeric(value) ? Number(value) : Date.parse(value);

export function buildView(block, rows) {
  const { type, dimension, series, measures, aggregate = 'sum' } = block;
  if (type === 'text') return { groups: [] };
  if (type === 'histogram') {
    const values = rows.map(row => row[measures[0]]).filter(numeric).map(Number).sort((a,b) => a - b);
    if (!values.length) return { groups: [] };
    const low = values[0], high = values.at(-1);
    const count = low === high ? 1 : Math.min(12, Math.ceil(Math.sqrt(values.length)));
    const step = (high - low) / count || 1;
    const groups = Array.from({length: count}, (_, index) => ({
      label: count === 1 ? format(low) : format(low + index * step) + ' to ' + format(low + (index + 1) * step),
      values: [{ name: 'Count', value: 0 }]
    }));
    for (const value of values) groups[Math.min(count - 1, Math.floor((value - low) / step))].values[0].value++;
    const quantile = fraction => {
      const index = (values.length - 1) * fraction;
      const before = Math.floor(index);
      return values[before] + (values[Math.ceil(index)] - values[before]) * (index - before);
    };
    return { groups, observations:values, quartiles: [quantile(.25), quantile(.75)] };
  }
  const buckets = new Map();
  const add = (label, name, value) => {
    if (!numeric(value)) return;
    if (!buckets.has(label)) buckets.set(label, new Map());
    const cells = buckets.get(label);
    if (!cells.has(name)) cells.set(name, { sum: 0, count: 0 });
    const cell = cells.get(name);
    cell.sum += Number(value);
    cell.count++;
  };
  if (type === 'scatter') {
    const groups = [];
    for (const row of rows) {
      const values = measures.map((name,index)=>{
        const raw = row[name];
        const temporal = index===0 ? block.temporalX : block.temporalY;
        return {name,value:temporal ? timestamp(raw) : numeric(raw) ? Number(raw) : NaN};
      });
      if (values.every(point=>Number.isFinite(point.value))) {
        groups.push({label:dimension ? fieldValue(row[dimension]) : 'Point '+(groups.length+1),
          ...(series ? {series:fieldValue(row[series])} : {}),values});
      }
    }
    return {groups};
  }
  for (const row of rows) {
    if (block.temporalX && !Number.isFinite(timestamp(row[dimension]))) continue;
    for (const measure of measures) {
      const widePie = type === 'pie' && !dimension;
      const label = widePie ? measure : dimension ? fieldValue(row[dimension]) : block.title;
      const name = widePie ? 'Value' : series ? fieldValue(row[series]) : measure;
      add(label, name, row[measure]);
    }
  }
  const groups = Array.from(buckets, ([label, cells]) => ({
    label, values: Array.from(cells, ([name, cell]) => ({
      name, value: aggregate === 'mean' ? cell.sum / cell.count : cell.sum
    }))
  }));
  const direction = block.sort === 'ascending' ? 1 : -1;
  if (block.sort) groups.sort((a,b) => direction * (total(a) - total(b)));
  else if (type === 'line') groups.sort((a,b) =>
    (block.temporalX ? timestamp(a.label) - timestamp(b.label) : 0) ||
    a.label.localeCompare(b.label, 'en', {numeric:true}));
  return { groups: groups.slice(0, block.limit ?? groups.length) };
}

const total = group => group.values.reduce((sum, point) => sum + point.value, 0);

export function layoutRows(blocks) {
  const rows = [];
  let remaining = 0;
  for (const block of blocks) {
    const span = block.span ?? 12;
    if (span > remaining) {
      rows.push([]);
      remaining = 12;
    }
    rows.at(-1).push(block);
    remaining -= span;
  }
  return rows;
}
