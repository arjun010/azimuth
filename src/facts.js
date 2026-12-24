import { format } from './model.js';

const total = group => group.values.reduce((sum, point) => sum + point.value, 0);
const fixed = value => value.toFixed(2);

export function describeView(block, view, previous, change = false) {
  if (block.type === 'text') return '';
  if (!view.groups.length) return block.title + ' has no matching data.';
  const measure = block.measures.length > 1
    ? block.measureTitle ?? block.measures.join(' and ') : block.measures[0];
  const aggregation = block.aggregate === 'mean' ? 'average' : 'total';
  if (block.type === 'metric') {
    const value = total(view.groups[0]);
    const prior = previous?.groups[0] ? total(previous.groups[0]) : undefined;
    const name = aggregation + ' ' + measure;
    if (prior === undefined) return name + ' is ' + fixed(value) + '.';
    const difference = value - prior;
    const movement = (difference < 0 ? ' reduced by ' : ' increased by ') + fixed(Math.abs(difference));
    return name + movement + ' from ' + fixed(prior) + ' to ' + fixed(value) + '.';
  }
  if (view.quartiles) {
    const [q1,q3] = view.quartiles;
    if (previous?.quartiles) {
      const [oldQ1,oldQ3] = previous.quartiles;
      if (oldQ1 === q1 && oldQ3 === q3) return measure + ' range: ' + format(q1) + ' to ' + format(q3) + ' continues to have the most number of items.';
      const article = q1 < oldQ1 && q3 > oldQ3 ? 'a larger' : q1 > oldQ1 && q3 < oldQ3 ? 'a smaller' : 'the';
      return 'Most items are now in ' + article + ' ' + measure + ' range of ' + format(q1) + ' to ' + format(q3) + '.';
    }
    return 'Most items are in the ' + measure + ' range of ' + format(q1) + ' to ' + format(q3) + '.';
  }

  const lowest = block.sort === 'ascending';
  const rank = group => block.type === 'scatter' ? group.values[1].value : total(group);
  const extreme = groups => groups.reduce((best, candidate) =>
    (lowest ? rank(candidate) < rank(best) : rank(candidate) >= rank(best)) ? candidate : best);
  const current = extreme(view.groups);
  const prior = previous?.groups.length ? extreme(previous.groups) : undefined;
  const dimension = block.dimensionTitle ?? block.dimension ?? 'Category';
  const subject = dimension + ': ' + current.label;
  const degree = lowest ? 'lowest' : 'highest';
  const verb = prior ? prior.label !== current.label ? ' replaced ' + prior.label + ' as the category with ' :
    ' continues to have ' : ' has ';
  const value = rank(current);
  const displayedValue = format(value);
  if (block.type === 'pie') {
    const denominator = view.groups.reduce((sum, group) => sum + total(group), 0);
    if (denominator <= 0 || view.groups.some(group => total(group) < 0)) {
      return subject + verb + 'the '+degree+' value, ' + displayedValue + ', for ' + aggregation + ' ' + measure + '.';
    }
    const share = fixed(value / denominator * 100);
    const wording = prior ? 'value, accounting for ' : change ? 'value, ' + displayedValue + ', accounting for ' :
      'value, ' + displayedValue + ' and accounts for ';
    return subject + verb + 'the ' + degree + ' ' + wording + share + '% of the ' + aggregation + ' ' + measure + '.';
  }
  if (block.type === 'stacked-bar' && value) {
    const shares = [...current.values].sort((a,b)=>b.value-a.value)
      .map(point=>point.name + ': ' + fixed(point.value / value * 100) + '%');
    return subject + verb + 'the ' + degree + ' value, ' + displayedValue + ', for ' + aggregation + ' ' + measure +
      ' and is composed of '+shares.join(', ')+'.';
  }
  if (block.type === 'grouped-bar') {
    const series = block.series ? [...new Set(view.groups.flatMap(group=>group.values.map(point=>point.name)))] : block.measures;
    return series.map(name=>{
      const values = view.groups.flatMap(group=>group.values.filter(point=>point.name===name)
        .map(point=>({ label:group.label, values:[point] })));
      if (!values.length) return '';
      const best = extreme(values);
      const old = previous?.groups.flatMap(group=>group.values.filter(point=>point.name===name)
        .map(point=>({ label:group.label, values:[point] })));
      const comparison = old?.length ? ', compared with '+extreme(old).label+' ('+format(rank(extreme(old)))+') previously' : '';
      return name+' is '+degree+' for '+best.label+' ('+format(rank(best))+')'+comparison+'.';
    }).filter(Boolean).join(' ');
  }
  if (block.type === 'scatter') {
    return subject+verb+'the '+degree+' value, '+displayedValue+', for '+block.measures[1]+'.';
  }
  return subject + verb + 'the '+degree+' value, ' + displayedValue + ', for ' + aggregation + ' ' + measure + '.';
}

export function orderedFacts(blocks, views, previous, skip) {
  const metrics = blocks.filter(block => block.type === 'metric');
  // The original change description orders KPI sentences by absolute change.
  if (previous) {
    const diff = block => Math.abs((views.get(block.id)?.groups[0]?.values[0]?.value ?? 0) -
      (previous.get(block.id)?.groups[0]?.values[0]?.value ?? 0));
    metrics.sort((a,b)=>diff(b)-diff(a));
  }
  const order = [...metrics, ...blocks.filter(block=>block.type !== 'metric')];
  return order.filter(block=>block.id !== skip && (!previous || previous.has(block.id)))
    .map(block=>describeView(block,views.get(block.id),previous?.mode === 'summary' ? undefined :
      previous?.get(block.id),Boolean(previous))).filter(Boolean);
}

export function changeDescription(blocks, views, change, active, mode) {
  const current = mode === 'comparison' ? active || 'the overall dataset' : active ? 'For the selection of '+active : 'Across the overall dataset';
  const prior = change.previous || 'the overall dataset';
  const prefix = change.before.size+' blocks updated. ';
  const intro = mode === 'comparison' ? prefix+'Key changes for the current selection of '+current+
    ' compared to the previous selection of '+prior+' include:' : prefix+current+', key observations include:';
  const before = new Map(change.before);
  if (mode === 'summary') before.mode = mode;
  return { intro, facts: orderedFacts(blocks, views, before, change.skip) };
}
