import { compileShortcuts, shortcutAction } from './shortcuts.js';
import { buildLayout, gridColumns } from './layout.js';
import { buildView, chartNames, parseCSV } from './model.js';
import { combinationsLabel, encodeFilterValue, filterKey, filterName, filterValueLabel, rowFilterValue, specifiedFields } from './filters.js';
import { changeDescription, orderedFacts } from './facts.js';
import { readSpec } from './spec.js';
import { drawChart, element, pointFilterValue } from './render.js';


async function loadRows(data) {
  if (Array.isArray(data)) return data;
  if (typeof Blob !== 'undefined' && data instanceof Blob) {
    const text = await data.text();
    return data.type.includes('json') || data.name?.endsWith('.json') ? JSON.parse(text) : parseCSV(text);
  }
  const url = new URL(data, globalThis.document?.baseURI ?? import.meta.url);
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not load data (' + response.status + '): ' + url);
  return url.pathname.endsWith('.json') || response.headers.get('content-type')?.includes('json')
    ? response.json() : parseCSV(await response.text());
}

function normalize(spec) {
  if (!spec?.title || !Array.isArray(spec.blocks) || !spec.blocks.length) {
    throw new TypeError('Provide a title and at least one chart block.');
  }
  const { blocks } = spec;
  const ids = new Set(blocks.map(block => block.id));
  if (ids.size !== blocks.length) throw new TypeError('Block IDs must be unique.');
  const checkTargets = targets => {
    if (!Array.isArray(targets) || targets.some(id => !ids.has(id))) {
      throw new TypeError('Filter targets must name existing blocks.');
    }
  };
  for (const block of blocks) {
    if (typeof block.id !== 'string' || !block.id || !Object.hasOwn(chartNames, block.type) ||
        !block.title || !Array.isArray(block.measures) || (block.type !== 'text' && !block.measures.length) ||
        (block.type === 'scatter' && block.measures.length !== 2)) {
      throw new TypeError('Invalid block: ' + block.id);
    }
    if (block.span !== undefined && (!Number.isInteger(block.span) || block.span < 1 || block.span > 12)) {
      throw new TypeError('Block span must be an integer from 1 to 12: ' + block.id);
    }
    if (block.aggregate !== undefined && !['sum','mean'].includes(block.aggregate)) {
      throw new TypeError('Unknown aggregation: ' + block.aggregate);
    }
    if (block.sort !== undefined && !['ascending','descending'].includes(block.sort)) {
      throw new TypeError('Expected sort to be "ascending" or "descending" for '+block.id);
    }
    if (block.limit !== undefined && (!Number.isInteger(block.limit) || block.limit < 1)) {
      throw new TypeError('topN must be a positive integer for ' + block.id);
    }
    if (block.targets) {
      checkTargets(block.targets);
    }
  }
  const filters = new Map();
  for (const filter of spec.filters ?? []) {
    if (!filter.fields?.length || filters.has(filterKey(filter.fields))) {
      throw new TypeError('Filter fields must be nonempty and unique.');
    }
    const targets = filter.targets ?? [...ids];
    checkTargets(targets);
    filters.set(filterKey(filter.fields), {...filter, targets});
  }
  const sources = blocks.filter(block=>block.targets?.length);
  for (const block of sources) block.filterKey = filterKey(block.filterFields);
  sources.sort((a,b)=>(a.interactionOrder ?? Infinity)-(b.interactionOrder ?? Infinity));
  for (const block of sources) {
    if (!filters.has(block.filterKey)) {
      const targets = [...new Set(sources.filter(candidate=>candidate.filterKey===block.filterKey)
        .flatMap(candidate=>[candidate.id,...candidate.targets]))];
      filters.set(block.filterKey,{fields:block.filterFields,multiple:true,targets});
    }
    const filter = filters.get(block.filterKey);
    // The first matching chart interaction provides the widget's context and tuple order.
    filter.sourceComponent ??= block.id;
    block.filterFields = filter.fields;
  }
  return {filters, blocks};
}

const months = 'January February March April May June July August September October November December'.split(' ');
const listText = values => new Intl.ListFormat('en-US').format(values);

const prefix = 'azimuth-';
let state, generation = 0;

function getState() {
  if (!state) throw new Error('Await azimuth.init(spec, data) before generating output.');
  return state;
}

function mount(kind, target) {
  const s = getState();
  const { mounts } = s;
  const node = typeof target === 'string' ? document.querySelector(target) : target;
  if (!node?.replaceChildren) throw new TypeError('Mount target does not exist: ' + target);
  if ([...mounts].some(([name, other]) => name !== kind && (other.contains(node) || node.contains(other)))) {
    throw new TypeError('Azimuth outputs require separate mount elements.');
  }
  if (kind === 'dashboard' && typeof node.ownerDocument.defaultView?.Highcharts?.mapChart !== 'function') {
    const map = s.blocks.find(block=>block.type==='map' && s.maps[block.map]);
    if (map) {
      throw new Error('Azimuth: Map "'+map.id+'" requires Highcharts Maps. Load highmaps.js before calling generateDashboard.');
    }
  }
  if (mounts.get(kind) !== node) unmount(kind);
  mounts.set(kind,node);
  if (kind === 'dashboard') destroyCharts();
  node.replaceChildren();
  node.classList.add('azimuth');
  if (s.bindings.length && !s.shortcutDocument) {
    const ownerDocument = node.ownerDocument;
    ownerDocument.addEventListener('keydown', shortcuts, true);
    s.shortcutDocument = ownerDocument;
  }
  return node;
}

function unmount(kind) {
  const { mounts } = getState();
  const node = mounts.get(kind);
  if (node) {
    if (kind === 'dashboard') destroyCharts();
    node.replaceChildren();
    node.classList.remove('azimuth');
    if (kind === 'shortcuts') node.hidden = false;
    mounts.delete(kind);
  }
}

function destroyCharts() {
  const { charts } = getState();
  for (const chart of charts.values()) chart.destroy();
  charts.clear();
}

const widthFractions = {4:'one third',6:'half',8:'two thirds'};
const rowCounts = ['four','five','six','seven','eight','nine','ten','eleven','twelve'];
const layoutName = block => block.layoutName ?? chartNames[block.type];

function describeWidth(columns, roundingStep) {
  if (widthFractions[columns]) return widthFractions[columns];
  const percent = columns*100/gridColumns;
  if (Number.isInteger(percent)) return percent+'%';
  return 'about '+Math.round(percent/roundingStep)*roundingStep+'%';
}

const blockId = block => prefix + 'block-' + encodeURIComponent(block.id);
const heading = (parent, level, text) => element('h'+level,text,parent);
const list = (parent, items) => {
  const ul = element('ul',undefined,parent);
  for (const item of items) element('li',item,ul);
};
const filterLabel = active => active.size === 0 ? 'all data' :
  listText([...active.values()].map(({fields,values})=>fields.length===1?
    fields[0]+' = '+listText([...values]):combinationsLabel(fields,values)));

function generateDescription(target, rendering = true) {
  const s = getState();
  const root = mount('description', target);
  heading(root,1,'Dashboard Description');
  heading(root,2,'Summary');
  const { blocks, layout } = s;
  const fields = [...s.filters.values()].map(filter=>filterName(filter.fields));
  const formControls = fields.length===1 ? 'control' : 'controls';
  const fieldWord = fields.length===1 && ![...s.filters.values()].some(filter=>filter.fields.length>1) ? 'field' : 'fields';
  const filterText = fields.length ? (rendering ?
    ' The dashboard contains '+fields.length+' interactive filter form '+formControls+' for the data '+fieldWord+': ' :
    ' Interactive filter fields include ')+listText(fields)+'.' : '';
  const count = blocks.length;
  const metrics = blocks.filter(block=>block.type==='metric').length;
  const charts = blocks.filter(block=>!['metric','text'].includes(block.type)).length;
  const inventory = [charts && charts+' '+(charts===1?'chart':'charts'),
    metrics && metrics+' data summary '+(metrics===1?'statistic':'statistics')].filter(Boolean);
  const summary = s.title+' is '+(fields.length?'an interactive':'a static')+' dashboard containing '+count+
    (count===1?' block':' blocks')+(inventory.length?', including '+listText(inventory):'')+'.'+filterText;
  element('p',summary,root);
  heading(root,2,'Data Facts');
  const facts = orderedFacts(s.blocks, s.baseline);
  if (facts.length) {
    element('p','The key data facts from the dashboard include:',root);
    list(root,facts);
  }
  heading(root,2,'Layout Summary');
  const reference = (parent, label, id) => {
    if (!rendering) return parent.append(label);
    const link = element('a',label,parent);
    link.href = '#' + encodeURIComponent(id);
    link.addEventListener('click', event => {
      const destination = link.ownerDocument.getElementById(id);
      if (!destination || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      destination.focus();
      destination.scrollIntoView({block:'nearest'});
    });
  };
  const rowCount = layout.rows.length;
  const intro = element('p',undefined,root);
  if (rendering && fields.length) {
    intro.append('There is a ');
    reference(intro,'filter region',prefix+'filters');
    intro.append(' with '+fields.length+(fields.length===1?' form control':' form controls')+
      ' at the top, followed by a ');
  } else {
    intro.append('The ');
  }
  reference(intro,'dashboard canvas',prefix+'canvas');
  intro.append(rendering && fields.length ? ' structured' : ' is structured',
    ' as a grid with '+rowCount+(rowCount===1?' row.':' rows.'),
    ' A summary of the grid’s content is as follows:');

  const positions = new Map(layout.placements.map(item=>[item.block.id,item]));
  const rows = element('ul',undefined,root);
  const ordinals = ['first','second','third'];
  layout.rows.forEach((row,rowIndex)=>{
    const count = row.length;
    const ordinal = ordinals[rowIndex];
    const name = ordinal ? 'the '+ordinal+' row' : 'row '+(rowIndex+1);
    const inOrder = count >= 3;
    const item = element('li',(inOrder ? 'From left to right, '+name : name[0].toUpperCase()+name.slice(1))+' contains ',rows);
    const sameType = count > 3 && row.every(block=>layoutName(block)===layoutName(row[0]));
    if (sameType) item.append(rowCounts[count-4]+' '+layoutName(row[0])+'s titled ');
    const fillsRow = count===2 && positions.get(row[0].id).columns+positions.get(row[1].id).columns===gridColumns;
    row.forEach((block,index)=>{
      if (index) item.append(index===count-1 ? (count>2?', and ':' and ') : ', ');
      if (!sameType) item.append('a '+layoutName(block)+' titled ');
      reference(item,block.title,blockId(block));
      const {col,columns} = positions.get(block.id);
      if (count > 3 || columns === gridColumns) return;
      if (!inOrder) {
        const left = col - 1;
        const right = gridColumns - left - columns;
        const location = left===0 ? 'on the left' : right===0 ? 'on the right' :
          left===right ? 'in the middle' : 'starting at column '+col;
        item.append(' '+location);
      }
      item.append(' covering '+describeWidth(columns,fillsRow ? 10 : 1)+' of the width');
    });
    item.append('.');
  });
  return root;
}

function renderBlock(block) {
  const s = getState();
  const content = s.content.get(block.id);
  if (!content) return;
  const focusedChart = content.contains(document.activeElement);
  s.charts.get(block.id)?.destroy();
  s.charts.delete(block.id);
  content.replaceChildren();
  const geography = s.maps[block.map];
  const chart = drawChart(content,block,s.views.get(block.id),geography,block.targets?.length ?
    (value, multiple)=>selectMark(block,value,multiple) : null);
  if (chart) s.charts.set(block.id,chart);
  if (chart && block.type==='map' && !geography && !s.mapFallbacks.has(block.id)) {
    s.mapFallbacks.add(block.id);
    console.info('Azimuth: Map "'+block.id+'" has no geography for key "'+block.map+'". Rendering a horizontal bar chart.');
  }
  if (focusedChart) content.parentElement.focus();
}

function generateDashboard(target) {
  const s = getState();
  const root = mount('dashboard',target);
  root.id ||= prefix + 'dashboard';
  s.content.clear();
  s.controls.clear();
  heading(root,1,s.title);
  if (s.filters.size) {
    const region = element('section',undefined,root);
    region.id = prefix + 'filters';
    region.tabIndex = -1;
    heading(region,2,'Filters');
    const controls = element('div',undefined,region);
    controls.className = 'az-filters';
    for (const [key,filter] of s.filters) {
      const {fields} = filter;
      const wrapper = element('fieldset',undefined,controls);
      const legend = element('legend',filterName(fields),wrapper);
      legend.id = fields.length===1 ? prefix+'filter-'+encodeURIComponent(fields[0]) :
        prefix+'compound-filter-'+encodeURIComponent(key);
      const select = element('select',undefined,wrapper);
      select.setAttribute('aria-labelledby',legend.id);
      select.multiple = filter.multiple ?? true;
      if (select.multiple) select.size = 4;
      else element('option','All',select).value = '';
      const values = [...new Set(s.rows.map(row=>rowFilterValue(row,fields)))];
      values.sort((a,b)=>fields.length===1 && fields[0]==='Month' && months.includes(a) && months.includes(b) ?
        months.indexOf(a)-months.indexOf(b) : filterValueLabel(fields,a).localeCompare(filterValueLabel(fields,b),'en',{numeric:true}));
      for (const value of values) element('option',filterValueLabel(fields,value),select).value = value;
      select.addEventListener('change',()=>applyFilter(key,[...select.selectedOptions].map(option=>option.value).filter(Boolean),
        filter.targets,filter.sourceComponent));
      s.controls.set(key,select);
    }
    element('button','Reset Filters',region).addEventListener('click',resetFilters);
    s.filterStatus = element('p','',region);
    s.filterStatus.setAttribute('role','status');
    s.filterStatus.tabIndex = -1;
    syncControls();
  }
  heading(root,2,'Canvas');
  const grid = element('div',undefined,root);
  grid.className = 'az-grid';
  grid.id = prefix + 'canvas';
  grid.tabIndex = -1;
  for (const {block,row,col,rows,columns} of s.layout.placements) {
    const section = element('section',undefined,grid);
    section.id = blockId(block);
    section.tabIndex = -1;
    section.className = 'az-block';
    section.style.gridColumn = col + ' / span ' + columns;
    section.style.gridRow = row + ' / span ' + rows;
    const title = heading(section,3,block.title);
    if (block.type !== 'metric' && block.type !== 'text') title.className = 'az-visually-hidden';
    title.id = section.id+'-title';
    section.setAttribute('aria-labelledby',title.id);
    const content = element('div',undefined,section);
    if (block.type === 'metric') section.style.minHeight = block.height+'px';
    else if (block.type !== 'text') content.style.height = block.height+'px';
    s.content.set(block.id,content);
    renderBlock(block);
  }
  syncChartSelections();
  return root;
}

function syncChartSelections() {
  const s = getState();
  for (const block of s.blocks) {
    if (!block.targets?.length) continue;
    const values = s.active.get(block.filterKey)?.values;
    for (const series of s.charts.get(block.id)?.series ?? []) {
      for (const point of series.points) {
        const selected = !point.isNull && (values?.has(pointFilterValue(block,point)) ?? false);
        if (Boolean(point.selected) !== selected) point.select(selected,true);
      }
    }
  }
}

function syncControls() {
  const s = getState();
  for (const [key,select] of s.controls) {
    const values = s.active.get(key)?.values;
    const {fields,sourceComponent} = s.filters.get(key);
    const constraints = [...s.active].filter(([other,filter])=>other!==key && filter.targets.has(sourceComponent))
      .map(([,filter])=>filter);
    const available = constraints.length ? new Set(s.rows.filter(row=>constraints.every(filter=>
      filter.values.has(rowFilterValue(row,filter.fields)))).map(row=>rowFilterValue(row,fields))) : null;
    for (const option of select.options) {
      option.selected = values ? values.has(option.value) : option.value === '';
      option.disabled = Boolean(available && option.value && !option.selected && !available.has(option.value));
    }
  }
  if (s.filterStatus) s.filterStatus.textContent = s.active.size ? 'Active filters include: '+filterLabel(s.active)+'.' : 'No filters applied.';
}

function updateChange() {
  const s = getState();
  if (!s.changeStatus) return;
  s.changeStatus.replaceChildren();
  const mode = s.mode === 'comparison' ? 'Comparison' : 'Summary';
  element('span','Change description mode: '+mode+'. ',s.changeStatus).className = 'az-visually-hidden';
  s.replayStatus.textContent = '';
  if (!s.change) {
    element('p','Filter the dashboard to see what changes.',s.changeStatus);
    return;
  }
  const selection = active => [...active.values()].map(({fields,values})=>fields.length===1?
    fields[0]+': '+[...values].join(', '):combinationsLabel(fields,values)).join(' and ');
  const output = changeDescription(s.blocks, s.views,
    {...s.change, previous:selection(s.change.active)}, selection(s.active), s.mode);
  element('p',output.intro,s.changeStatus);
  if (output.facts.length) list(s.changeStatus,output.facts);
}

function generateChangeDescription(target) {
  const s = getState();
  const root = mount('change',target);
  heading(root,2,'Change Description');
  s.changeStatus = element('div',undefined,root);
  const controls = element('div',undefined,root);
  element('p','Change description type:',controls);
  s.modeControls = new Map();
  for (const [value,text] of [['summary','Summary'],['comparison','Comparison']]) {
    const label = element('label',undefined,controls);
    const input = element('input',undefined,label);
    input.type = 'radio';
    input.name = prefix+'description-mode';
    input.value = value;
    input.checked = s.mode === value;
    label.append(text);
    label.after(document.createElement('br'));
    input.addEventListener('change',()=>{s.mode=value; updateChange();});
    s.modeControls.set(value,input);
  }
  s.replayStatus = element('div',undefined,root);
  s.replayStatus.className = 'az-visually-hidden';
  s.replayStatus.setAttribute('role','status');
  s.replayStatus.setAttribute('aria-atomic','true');
  s.changeStatus.setAttribute('role','status');
  s.changeStatus.setAttribute('aria-live','polite');
  s.changeStatus.tabIndex = -1;
  s.changeStatus.setAttribute('aria-atomic','true');
  updateChange();
  return root;
}

function commit(active, affected, skip) {
  const s = getState();
  const before = new Map();
  const computed = new Map();
  for (const block of s.blocks.filter(block=>affected.has(block.id))) {
    const conditions = [...active.values()].filter(selection=>selection.targets.has(block.id));
    const matching = conditions.length ? s.rows.filter(row=>conditions.every(selection=>
      selection.values.has(rowFilterValue(row,selection.fields)))) : null;
    before.set(block.id,s.views.get(block.id));
    computed.set(block.id,matching ? buildView(block,matching) : s.baseline.get(block.id));
  }
  s.change = {before,active:s.active,skip};
  s.active = active;
  for (const [id,view] of computed) s.views.set(id,view);
  for (const block of s.blocks.filter(block=>affected.has(block.id))) renderBlock(block);
  syncChartSelections();
  syncControls();
  updateChange();
}

function selectMark(block,value,multiple) {
  if (value === undefined || value === null) return;
  const s = getState();
  const active = s.active.get(block.filterKey)?.values ?? new Set();
  const extend = multiple && s.filters.get(block.filterKey).multiple!==false;
  const values = extend ? new Set(active) : new Set();
  if (extend && values.has(value)) values.delete(value);
  else if (extend || active.size !== 1 || !active.has(value)) values.add(value);
  applyFilter(block.filterKey,[...values],block.targets);
}

function applyFilter(key, values, targets, skip) {
  if (!Array.isArray(values)) throw new TypeError('Filter values must be an array.');
  const s = getState();
  const old = s.active.get(key);
  const selected = new Set(values);
  const targetSet = new Set(targets);
  if (!old && !selected.size) return;
  if (old && old.values.size === selected.size && [...selected].every(value=>old.values.has(value)) &&
      old.targets.size === targetSet.size && [...targetSet].every(id=>old.targets.has(id))) return;
  const active = new Map(s.active);
  if (selected.size) active.set(key,{fields:s.filters.get(key).fields,values:selected,targets:targetSet});
  else active.delete(key);
  commit(active,new Set([...(old?.targets ?? []), ...targetSet]),skip);
}

function setFilter(field, values) {
  if (!Array.isArray(values)) throw new TypeError('Filter values must be an array.');
  const fields = Array.isArray(field) ? specifiedFields(undefined,field,'setFilter') : specifiedFields(field,undefined,'setFilter');
  if (!fields) throw new TypeError('Provide a filter field or array of fields.');
  const key = filterKey(fields);
  const filter = getState().filters.get(key);
  if (!filter) throw new Error('Unknown filter field: '+filterName(fields));
  if (filter.multiple === false && values.length > 1) throw new Error('Select one value for '+filterName(fields));
  const encoded = values.map(value=>{
    if (fields.length===1) return encodeFilterValue([value]);
    if (!Array.isArray(value) || value.length!==fields.length) {
      throw new TypeError('Provide one value per filter field in each combination.');
    }
    return encodeFilterValue(filter.fields.map(name=>value[fields.indexOf(name)]));
  });
  applyFilter(key,encoded,filter.targets,filter.sourceComponent);
}

function resetFilters() {
  const {active} = getState();
  if (active.size) commit(new Map(),new Set([...active.values()].flatMap(selection=>[...selection.targets])));
}

function generateKeyboardShortcuts(target) {
  const {bindings,filters} = getState();
  const root = mount('shortcuts',target);
  const available = bindings.filter(({action})=>
    filters.size || !['resetFilters','activeFilters'].includes(action));
  root.hidden = available.length===0;
  if (!available.length) return root;

  heading(root,2,'Keyboard Shortcuts');
  const items = element('ul',undefined,root);
  for (const {help,label} of available) {
    const item = element('li',help+' ',items);
    element('kbd',label,item);
  }
  return root;
}

function shortcuts(event) {
  if (event.repeat || event.defaultPrevented || event.isComposing) return;
  const s = getState();
  const action = shortcutAction(s.bindings,event);
  if (!action) return;
  const insideDashboard = [...s.mounts.values()].some(node => node.contains(event.target));
  if (!insideDashboard && event.target.closest?.('input, select, textarea, [contenteditable]')) return;
  if (action === 'resetFilters' && s.filterStatus) resetFilters();
  else if (action === 'readChangeDescription' && s.changeStatus) {
    const {replayStatus,changeStatus} = s;
    replayStatus.textContent = '';
    requestAnimationFrame(()=>{ replayStatus.textContent = changeStatus.textContent; });
  }
  else if (action === 'activeFilters' && s.filterStatus) s.filterStatus.focus();
  else if (action === 'toggleDescriptionMode' && s.modeControls) {
    s.mode = s.mode === 'summary' ? 'comparison' : 'summary';
    s.modeControls.get(s.mode).checked = true;
    updateChange();
  } else return;
  event.preventDefault();
}

function clearState() {
  if (!state) return;
  state.shortcutDocument?.removeEventListener('keydown', shortcuts, true);
  for (const kind of state.mounts.keys()) unmount(kind);
  state = undefined;
}

export const azimuth = {
  async init(spec, data, {mapRow = row=>row, maps = {}, shortcuts: shortcutOptions = {}} = {}) {
    const request = ++generation;
    const bindings = compileShortcuts(shortcutOptions);
    const input = readSpec(structuredClone(spec));
    const {blocks,filters} = normalize(input);
    const layout = buildLayout(blocks);
    const loaded = await loadRows(data);
    if (!Array.isArray(loaded) || loaded.some(row=>!row || typeof row!=='object' || Array.isArray(row))) {
      throw new TypeError('Dashboard data must be an array of records.');
    }
    for (const block of blocks) {
      if (!block.map || !maps[block.map]) continue;
      const shapes = Object.values(maps[block.map].objects ?? {}).flatMap(object=>object.geometries ?? []);
      block.stateCodes = new Map(shapes.map(({properties})=>[properties.name,properties['postal-code']]));
    }
    const rows = loaded.map((row,index)=>mapRow({...row},index));
    const baseline = new Map(blocks.map(block=>[block.id,buildView(block,rows)]));
    if (request !== generation) throw new Error('Dashboard initialization was superseded.');
    clearState();
    state = {title: input.title, blocks:layout.placements.map(item=>item.block), layout, filters, rows, maps, bindings, baseline, views:new Map(baseline),
      active:new Map(), mounts:new Map(), content:new Map(), charts:new Map(), controls:new Map(), mapFallbacks:new Set(), mode:'summary'};
    return azimuth;
  },
  generateDescription,
  generateDashboard,
  generateChangeDescription,
  generateKeyboardShortcuts,
  setFilter,
  resetFilters,
  getDataFacts() {
    const {blocks,baseline} = getState();
    return orderedFacts(blocks,baseline);
  },
  destroy() {
    generation++;
    clearState();
  }
};

export default azimuth;
