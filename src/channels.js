function field(component, name) {
  const channel = component[name];
  if (typeof channel?.field !== 'string' || !channel.field.trim()) {
    throw new TypeError('Expected '+name+'.field for '+component.id);
  }
  return channel.field;
}

function seriesEncoding(component, category, value, aggregate, color) {
  if (component.transform === undefined) {
    return {dimension:category, measures:[value], aggregate,
      series:color ? field(component,'color') : undefined};
  }
  const [transform] = Array.isArray(component.transform) ? component.transform : [];
  const {fold,as} = transform ?? {};
  if (!Array.isArray(component.transform) || component.transform.length !== 1 || !Array.isArray(fold) || !fold.length ||
      new Set(fold).size !== fold.length || fold.some(name=>typeof name !== 'string' || !name.trim()) ||
      !Array.isArray(as) || as.length !== 2 || !color || as[0] !== field(component,'color') ||
      as[1] !== value || as[0] === as[1] || as.includes(category)) {
    throw new TypeError('Expected a fold into the color and value fields for '+component.id);
  }
  // Folded columns already represent series in the data model. Keep the input rows
  // available for dashboard filters and aggregate the original columns directly.
  return {dimension:category, measures:fold, aggregate};
}

function resolveBar(component) {
  const {x,y,color,arrangement,id} = component;
  const numeric = channel => channel?.aggregate !== undefined || channel?.type === 'quantitative';
  if (numeric(x) === numeric(y)) {
    throw new TypeError('Mark exactly one bar axis quantitative or give it an aggregate for '+id);
  }
  if (arrangement !== undefined && (!color || !['grouped','stacked'].includes(arrangement))) {
    throw new TypeError('Bar arrangement requires color and must be grouped or stacked for '+id);
  }
  const horizontal = numeric(x);
  const category = horizontal ? 'y' : 'x';
  const value = horizontal ? 'x' : 'y';
  const type = color ? (arrangement === 'stacked' ? 'stacked-bar' : 'grouped-bar') : horizontal ? 'bar' : 'column';
  return {
    ...seriesEncoding(component,field(component,category),field(component,value),component[value].aggregate,color),
    type, horizontal, layoutName:horizontal && color ? 'horizontal '+(arrangement ?? 'grouped')+' bar chart' : undefined
  };
}

export function resolveChannels(component) {
  if (component.transform !== undefined && !['bar','line','pie'].includes(component.chartType)) {
    throw new TypeError('Fold is supported for bar, line, and pie charts: '+component.id);
  }
  if (component.type === 'kpi') {
    return {type:'metric', measures:[field(component,'value')], aggregate:component.value.aggregate};
  }
  if (component.type === 'text') return {type:'text',measures:[]};
  const { chartType, color, labelField, x, y, region, angle, map = 'us' } = component;
  const presentation = {xAxis:x?.title, yAxis:y?.title, seriesOrder:color?.order, seriesColors:color?.palette};
  let data;
  switch (chartType) {
    case 'bar':
      data = resolveBar(component);
      break;
    case 'line':
      data = {...seriesEncoding(component,field(component,'x'),field(component,'y'),y.aggregate,color),
        temporalX:x.type === 'temporal'};
      break;
    case 'scatter':
      data = {measures:[field(component,'x'),field(component,'y')], dimension:labelField ?? (x.type==='temporal' ? x.field : y.type==='temporal' ? y.field : undefined),
        series:color ? field(component,'color') : undefined, temporalX:x.type === 'temporal', temporalY:y.type === 'temporal'};
      break;
    case 'histogram': {
      const bins = x?.bin?.count ?? 10;
      if (!Number.isInteger(bins) || bins < 1 || (y?.aggregate !== undefined && y.aggregate !== 'count')) {
        throw new TypeError('Histogram needs positive bins and a count on y for '+component.id);
      }
      data = {measures:[field(component,'x')], bins};
      break;
    }
    case 'pie': {
      const category = field(component,'color');
      const value = field(component,'angle');
      if (component.transform === undefined) {
        data = {dimension:category, measures:[value], aggregate:angle.aggregate};
      } else {
        data = seriesEncoding(component,undefined,value,angle.aggregate,color);
      }
      data.dimensionTitle = color.title ?? category;
      data.measureTitle = angle.title;
      break;
    }
    case 'map':
      data = {dimension:field(component,'region'), measures:[field(component,'color')], aggregate:color.aggregate,
        dimensionTitle:region.title, measureTitle:color.title, map};
      break;
    default:
      throw new TypeError('Unknown chart type for '+component.id+': '+chartType);
  }
  return {type:chartType, ...presentation, ...data};
}
