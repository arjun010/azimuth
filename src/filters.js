import { fieldValue } from './model.js';

export function specifiedFields(field, fields, owner) {
  if (field !== undefined && fields !== undefined) {
    throw new TypeError('Specify field or fields for '+owner);
  }
  const names = fields !== undefined ? fields : field !== undefined ? [field] : undefined;
  if (names === undefined) return undefined;
  if (!Array.isArray(names) || !names.length || names.some(name=>typeof name!=='string' || !name.trim()) ||
      new Set(names).size!==names.length) {
    throw new TypeError('Filter fields must be nonempty and unique for '+owner);
  }
  return names;
}

export const filterKey = fields => JSON.stringify([...fields].sort());
export const filterName = fields => fields.join(' and ');

export function encodeFilterValue(values) {
  const labels = values.map(fieldValue);
  return labels.length===1 ? labels[0] : JSON.stringify(labels);
}

export const rowFilterValue = (row, fields) => encodeFilterValue(fields.map(field=>row[field]));

export function filterValueLabel(fields, value) {
  if (fields.length===1) return value;
  const parts = JSON.parse(value);
  return fields.map((field,i)=>field+': '+parts[i]).join(', ');
}

export function combinationsLabel(fields, values) {
  const combinations = [...values].map(value=>'('+filterValueLabel(fields,value)+')');
  return combinations.length===1 ? combinations[0] : '('+combinations.join(' or ')+')';
}
