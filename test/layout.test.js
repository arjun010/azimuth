import assert from 'node:assert/strict';
import { test } from 'node:test';
import azimuth from '../src/azimuth.js';
import { buildLayout } from '../src/layout.js';

const positions = ({placements}) => placements.map(({block,row,col})=>[block.id,row,col]);

test('coordinate-free specs retain their original row packing', () => {
  const blocks = [
    {id:'first',span:8,rows:2},
    {id:'second',span:8,rows:1},
    {id:'third',span:4,rows:1}
  ];
  assert.deepEqual(positions(buildLayout(blocks)),[
    ['first',1,1],['second',3,1],['third',3,9]
  ]);
});

test('reserves explicit cells before auto-placement and returns visual order', () => {
  const blocks = [
    {id:'automatic-wide',span:8,rows:1},
    {id:'right',startRow:1,startCol:5,span:8,rows:2},
    {id:'automatic-narrow',span:4,rows:1}
  ];
  const grid = buildLayout(blocks);
  assert.deepEqual(positions(grid),[
    ['automatic-narrow',1,1],['right',1,5],['automatic-wide',3,1]
  ]);
  assert.deepEqual(grid.rows.map(row=>row.map(block=>block.id)),[
    ['automatic-narrow','right'],['automatic-wide']
  ]);
});

test('rejects missing coordinates, out-of-bounds spans, and overlaps', () => {
  assert.throws(()=>buildLayout([{id:'partial',startRow:1}]),/both startRow and startCol.*partial/);
  assert.throws(()=>buildLayout([{id:'too-wide',startRow:1,startCol:6,span:8}]),/too-wide.*column 12/);
  assert.throws(()=>buildLayout([{id:'bad-height',rows:0}]),/positive rows.*bad-height/);
  assert.throws(()=>buildLayout([
    {id:'map',startRow:1,startCol:1,span:8,rows:3},
    {id:'chart',startRow:3,startCol:8,span:5,rows:1}
  ]),/map and chart overlap at row 3, column 8/);
});

test('rejects canvas coordinates on a filter widget through the public API', async () => {
  await assert.rejects(azimuth.init({title:'Filters',components:[
    {type:'widget',id:'region',startRow:1,startCol:1,params:{field:'Region'}}
  ]},[]),/widgets sit above the canvas.*region/);
});
