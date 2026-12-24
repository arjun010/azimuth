import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import azimuth from '../src/azimuth.js';
import { describeView } from '../src/facts.js';
import { buildView } from '../src/model.js';
import { readSpec } from '../src/spec.js';

const channel = field => ({field});
const chart = params => ({id:'chart',type:'chart',title:'Chart',params});
const blockFor = params => readSpec({title:'Example',components:[chart(params)]}).blocks[0];

test('rotating stacked bars preserves values and facts', () => {
  const category = channel('Airport');
  const value = {field:'Delays',aggregate:'sum'};
  const params = {chartType:'bar',color:channel('Carrier'),arrangement:'stacked'};
  const vertical = blockFor({...params,x:category,y:value});
  const horizontal = blockFor({...params,x:value,y:category});
  const rows = [
    {Airport:'SEA',Carrier:'First',Delays:6},
    {Airport:'SEA',Carrier:'Second',Delays:2},
    {Airport:'SFO',Carrier:'First',Delays:4}
  ];
  const view = buildView(vertical,rows);
  assert.equal(vertical.type,'stacked-bar');
  assert.equal(horizontal.type,'stacked-bar');
  assert.equal(vertical.horizontal,false);
  assert.equal(horizontal.horizontal,true);
  assert.deepEqual(buildView(horizontal,rows),view);
  assert.equal(describeView(horizontal,view),describeView(vertical,view));
  assert.match(describeView(vertical,view),/SEA.*First: 75.00%, Second: 25.00%/);

  const grouped = blockFor({...params,arrangement:'grouped',x:category,y:value});
  assert.equal(grouped.type,'grouped-bar');
  assert.equal(blockFor({...params,arrangement:undefined,x:category,y:value}).type,'grouped-bar');
  assert.equal(describeView(grouped,buildView(grouped,rows)),
    'First is highest for SEA (6). Second is highest for SEA (2).');
});

test('sort ranks aggregated categories before topN and determines the reported extreme', () => {
  const rows = [
    {Region:'North',Sales:10},
    {Region:'West',Sales:2},
    {Region:'East',Sales:30},
    {Region:'West',Sales:50},
    {Region:'South',Sales:5}
  ];
  const params = {chartType:'bar',x:{field:'Sales',aggregate:'sum'},y:channel('Region'),topN:2};
  const descending = blockFor({...params,sort:'descending'});
  const ascending = blockFor({...params,sort:'ascending'});
  const descendingView = buildView(descending,rows);
  const ascendingView = buildView(ascending,rows);
  const labels = view => view.groups.map(group=>group.label);
  assert.deepEqual(labels(descendingView),['West','East']);
  assert.deepEqual(labels(ascendingView),['South','North']);
  assert.deepEqual(labels(buildView(blockFor(params),rows)),['North','West']);
  assert.equal(describeView(descending,descendingView),'Region: West has the highest value, 52, for total Sales.');
  assert.equal(describeView(ascending,ascendingView),'Region: South has the lowest value, 5, for total Sales.');
  assert.deepEqual(labels(buildView(descending,rows.filter(row=>row.Region!=='West'))),['East','North']);
});

test('init validates sort names and topN', async () => {
  const params = {chartType:'bar',x:{field:'Sales',aggregate:'sum'},y:channel('Region')};
  const init = options => azimuth.init({title:'Sales',components:[chart({...params,...options})]},[{Region:'East',Sales:30}]);
  await assert.rejects(init({sort:'desc'}),/sort to be "ascending" or "descending"/);
  await assert.rejects(init({sort:'asc'}),/sort to be "ascending" or "descending"/);
  await assert.rejects(init({topN:0}),/topN must be a positive integer/);
  await init({sort:'descending',topN:3});
  assert.equal(azimuth.getDataFacts()[0],'Region: East has the highest value, 30, for total Sales.');
  azimuth.destroy();
});

test('a folded pie aggregates the wide columns and retains their names', () => {
  const block = blockFor({
    chartType:'pie',color:{field:'Category',title:'Population'},angle:{field:'Count',title:'People'},
    transform:[{fold:['Adults','Children'],as:['Category','Count']}]
  });
  const view = buildView(block,[{Adults:10,Children:5},{Adults:8,Children:1}]);
  assert.deepEqual(view.groups.map(group=>[group.label,group.values[0].value]),
    [['Adults',18],['Children',6]]);
  assert.equal(describeView(block,view),
    'Population: Adults has the highest value, 18 and accounts for 75.00% of the total People.');
});

test('chart interactions default to all mark fields and allow explicit subsets', () => {
  const components = [
    chart({chartType:'bar',x:channel('Airport'),y:{field:'Delays',type:'quantitative'},color:channel('Carrier')}),
    {id:'count',type:'KPI',title:'Total',params:{value:channel('Delays')}}
  ];
  const read = options => readSpec({title:'Airports',components,interactions:[{source:'chart',targets:['count'],...options}]});
  assert.deepEqual(read().blocks[0].filterFields,['Airport','Carrier']);
  assert.deepEqual(read({fields:['Carrier']}).blocks[0].filterFields,['Carrier']);
  assert.deepEqual(read({field:'Airport'}).blocks[0].filterFields,['Airport']);
  assert.throws(()=>read({fields:['Airport','Delays']}),/Interaction fields/);
  assert.throws(()=>read({fields:['Airport','Airport']}),/nonempty and unique/);
  assert.throws(()=>read({fields:[]}),/nonempty and unique/);
  assert.throws(()=>read({field:'Airport',fields:['Carrier']}),/Specify field or fields/);
});

test('explicit widgets accept one field or a group of fields', () => {
  const components = [
    {id:'region',type:'widget',params:{field:'Region',widgetType:'singleSelect'}},
    {id:'combination',type:'widget',params:{fields:['Region','Segment'],widgetType:'multiSelect'}},
    {id:'total',type:'KPI',title:'Total',params:{value:channel('Sales')}}
  ];
  const {filters} = readSpec({title:'Sales',components,interactions:[{source:'region',targets:['total']}]});
  assert.deepEqual(filters[0].fields,['Region']);
  assert.equal(filters[0].multiple,false);
  assert.deepEqual(filters[0].targets,['total']);
  assert.deepEqual(filters[1].fields,['Region','Segment']);
  assert.equal(filters[1].multiple,true);
});

test('date channels keep temporal order and generate facts with the source labels', () => {
  const rows = [{Date:'2020-02-03',Cases:12},{Date:'2020-01-01',Cases:10},{Date:'unknown',Cases:99}];
  const x = {field:'Date',type:'temporal'};
  const y = channel('Cases');
  const line = blockFor({chartType:'line',x,y});
  assert.deepEqual(buildView(line,rows).groups.map(group=>group.label),['2020-01-01','2020-02-03']);
  const scatter = blockFor({chartType:'scatter',x,y});
  const view = buildView(scatter,rows);
  assert.equal(view.groups[0].values[0].value,Date.UTC(2020,1,3));
  assert.equal(describeView(scatter,view),'Date: 2020-02-03 has the highest value, 12, for Cases.');
  assert.equal(scatter.dimension,'Date');
  assert.equal(blockFor({chartType:'scatter',x,y,labelField:'Country'}).dimension,'Country');
});

test('invalid arrangement and fold configurations are reported', () => {
  assert.throws(()=>blockFor({chartType:'bar',x:channel('Region'),y:channel('Sales')}),/exactly one bar axis/);
  assert.throws(()=>blockFor({
    chartType:'bar',x:channel('Region'),y:{field:'Sales',aggregate:'sum'},arrangement:'stacked'
  }),/arrangement requires color/);
  assert.throws(()=>blockFor({
    chartType:'pie',color:channel('Category'),angle:channel('Count'),
    transform:[{fold:['Sales'],as:['Category','Wrong']}]
  }),/fold into the color and value/);
});

test('the examples guide spec uses valid channels and interaction fields', async () => {
  const guide = await readFile(new URL('../examples/README.md',import.meta.url),'utf8');
  const [,example] = guide.match(/```json\n([\s\S]+?)\n```/);
  const {blocks} = readSpec(JSON.parse(example));
  assert.equal(blocks[0].measures[0],'Sales');
  assert.deepEqual(blocks[1].filterFields,['Region']);
});

test('init rejects unexpected spec properties at every nesting level', async () => {
  const base = {title:'Sales',components:[
    {id:'sales',type:'chart',title:'Sales by Region',params:{
      chartType:'bar',x:{field:'Sales',aggregate:'sum'},y:{field:'Region'}
    }},
    {id:'region-filter',type:'widget',params:{field:'Region',widgetType:'singleSelect'}}
  ],interactions:[{source:'region-filter',targets:['sales']}]};
  const cases = [
    ['spec.description', spec=>{spec.description={};}],
    ['spec.components[0].typo', spec=>{spec.components[0].typo=true;}],
    ['spec.components[0].params.dimensions', spec=>{spec.components[0].params.dimensions=['Region'];}],
    ['spec.components[0].params.x.aggregation', spec=>{spec.components[0].params.x.aggregation='sum';}],
    ['spec.components[1].params.associatedComponent', spec=>{spec.components[1].params.associatedComponent='sales';}],
    ['spec.interactions[0].target', spec=>{spec.interactions[0].target='sales';}]
  ];
  for (const [path,mutate] of cases) {
    const spec = structuredClone(base);
    mutate(spec);
    await assert.rejects(azimuth.init(spec,[]),{message:'Unknown property '+path});
  }
  await assert.rejects(azimuth.init({...base,components:[base.components[0],
    {...base.components[1],rows:1}]},[]),/widgets sit above the canvas.*components\[1\]\.rows/);
  await assert.rejects(azimuth.init({...base,components:[base.components[0],
    {...base.components[1],params:{field:'Region',widgetType:'single-select'}}]},[]),/Expected singleSelect or multiSelect/);
  await assert.rejects(azimuth.init({...base,interactions:[{source:'region-filter',targets:['sales'],fields:['Region']}]},[]),
    /Define widget filter fields in its params/);
});

test('chart-specific validation rejects ignored channel, bin, and transform keys', () => {
  const bar = {chartType:'bar',x:{field:'Region'},y:{field:'Sales',aggregate:'sum'}};
  assert.throws(()=>blockFor({...bar,x:{field:'Region',type:'something-else'}}),/params\.x\.type/);
  assert.throws(()=>blockFor({...bar,color:{field:'Segment',typo:true}}),/Unknown property spec\.components\[0\]\.params\.color\.typo/);
  assert.throws(()=>blockFor({chartType:'histogram',x:{field:'Value',bin:{count:10,step:2}}}),/\.bin\.step/);
  assert.throws(()=>blockFor({chartType:'scatter',x:{field:'x'},y:{field:'y'},topN:3}),/params\.topN/);
  assert.throws(()=>blockFor({chartType:'pie',color:{field:'Group'},angle:{field:'Value'},
    transform:[{fold:['A','B'],as:['Group','Value'],typo:true}]}),/transform\[0\]\.typo/);
});
