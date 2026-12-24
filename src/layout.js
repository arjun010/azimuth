import { layoutRows } from './model.js';

export const gridColumns = 12;
const positiveInteger = value => Number.isSafeInteger(value) && value > 0;

function dimensions(block) {
  const rows = block.rows === undefined ? 4 : block.rows;
  const columns = block.span === undefined ? gridColumns : block.span;
  if (!positiveInteger(rows) || !positiveInteger(columns) || columns > gridColumns) {
    throw new TypeError('Expected positive rows and 1 to 12 columns for '+block.id);
  }
  return {rows,columns};
}

function placement(block, row, col) {
  const {rows,columns} = dimensions(block);
  if (!positiveInteger(row) || !positiveInteger(col)) {
    throw new TypeError('Provide both startRow and startCol as positive integers for '+block.id);
  }
  if (col + columns - 1 > gridColumns) {
    throw new RangeError('Component '+block.id+' extends beyond column '+gridColumns);
  }
  if (!Number.isSafeInteger(row + rows)) {
    throw new RangeError('Component '+block.id+' extends beyond the supported row coordinates');
  }
  return {block,row,col,rows,columns};
}

function overlaps(first, second) {
  return first.row < second.row + second.rows && second.row < first.row + first.rows &&
    first.col < second.col + second.columns && second.col < first.col + first.columns;
}

function placeInFirstSpace(block, occupied) {
  const {columns} = dimensions(block);
  let best;
  for (let col=1; col<=gridColumns-columns+1; col++) {
    let candidate = placement(block,1,col);
    let collision = occupied.find(other=>overlaps(candidate,other));
    while (collision && (!best || candidate.row < best.row)) {
      candidate = placement(block,collision.row+collision.rows,col);
      collision = occupied.find(other=>overlaps(candidate,other));
    }
    if (!collision && (!best || candidate.row < best.row)) best = candidate;
    if (best?.row===1) break;
  }
  return best;
}

export function buildLayout(blocks) {
  let placements = [];
  const explicit = blocks.filter(block=>block.startRow!==undefined || block.startCol!==undefined);
  for (const block of blocks) dimensions(block);

  if (!explicit.length) {
    // Specs without coordinates keep their existing left-to-right row packing.
    let row = 1;
    for (const band of layoutRows(blocks)) {
      let col = 1;
      let height = 0;
      for (const block of band) {
        const item = placement(block,row,col);
        placements.push(item);
        col += item.columns;
        height = Math.max(height,item.rows);
      }
      row += height;
    }
  } else {
    for (const block of explicit) {
      const item = placement(block,block.startRow,block.startCol);
      const overlap = placements.find(other=>overlaps(item,other));
      if (overlap) {
        throw new RangeError('Components '+overlap.block.id+' and '+block.id+' overlap at row '+
          Math.max(overlap.row,item.row)+', column '+Math.max(overlap.col,item.col));
      }
      placements.push(item);
    }
    const reserved = new Set(explicit);
    for (const block of blocks) {
      if (!reserved.has(block)) placements.push(placeInFirstSpace(block,placements));
    }
    placements.sort((a,b)=>a.row-b.row || a.col-b.col);
  }

  const rows = new Map();
  for (const item of placements) {
    if (!rows.has(item.row)) rows.set(item.row,[]);
    rows.get(item.row).push(item.block);
  }
  return {placements, rows:[...rows.values()]};
}
