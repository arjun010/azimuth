import { resolveChannels } from './channels.js';
import { specifiedFields } from './filters.js';
import { validateSpec } from './validate-spec.js';

export function readSpec(spec) {
  validateSpec(spec);
  const components = spec.components.map(({params,...component}) => ({
    ...params,...component,
    type:component.type === 'KPI' ? 'kpi' : component.type
  }));
  const byId = new Map();
  for (const component of components) {
    if (typeof component.id !== 'string' || !component.id || byId.has(component.id)) {
      throw new TypeError('Component IDs must be nonempty and unique.');
    }
    byId.set(component.id, component);
  }
  const blocks = components.filter(component => component.type !== 'widget').map(component => ({
    ...component,
    ...resolveChannels(component),
    span: component.columns,
    height: (component.rows ?? 4)*80,
    limit: component.topN
  }));
  const charts = blocks.filter(block => block.type !== 'text');
  const filters = components.filter(component => component.type === 'widget').map(widget => ({
    fields: specifiedFields(widget.field,widget.fields,widget.id),
    multiple: widget.widgetType !== 'singleSelect',
    targets: charts.map(block => block.id),
    id: widget.id
  }));
  const sources = new Set();
  for (const [index, interaction] of (spec.interactions ?? []).entries()) {
    const {source, targets} = interaction;
    const component = byId.get(source);
    if (!component || !['chart', 'widget'].includes(component.type) || sources.has(source)) {
      throw new TypeError('Expected a unique chart or widget interaction source: ' + source);
    }
    sources.add(source);
    const ids = targets === '*' ? charts.filter(block => block.id !== source).map(block => block.id) : targets;
    if (!Array.isArray(ids) || ids.some(id => !charts.some(block => block.id === id))) {
      throw new TypeError('Interaction targets must be chart or KPI IDs.');
    }
    if (component.type === 'widget') {
      if (interaction.field!==undefined || interaction.fields!==undefined) {
        throw new TypeError('Define widget filter fields in its params, not spec.interactions['+index+'] ('+source+')');
      }
      filters.find(filter => filter.id === source).targets = ids;
    } else {
      const block = blocks.find(block=>block.id===source);
      const available = [...new Set([block.dimension,block.series].filter(Boolean))];
      const fields = specifiedFields(interaction.field,interaction.fields,source) ?? available;
      if ((ids.length && !fields.length) || fields.some(field=>!available.includes(field))) {
        throw new TypeError('Interaction fields must identify the chart categories or series for '+source);
      }
      Object.assign(block,{targets:ids,filterFields:fields,interactionOrder:index});
    }
  }
  return { ...spec, blocks, filters };
}
