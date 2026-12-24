const layoutProperties = ['startRow','startCol','columns','rows'];
const componentProperties = ['id','type','title','params',...layoutProperties];
const barAxis = ['field','title','type','aggregate'];
const labelChannel = ['field','title'];
const valueChannel = ['field','title','aggregate'];
const seriesChannel = ['field','order','palette'];

const chartSchemas = {
  bar: {
    channels:{x:barAxis,y:barAxis,color:seriesChannel},
    options:['arrangement','transform','sort','topN']
  },
  line: {
    channels:{x:['field','title','type'],y:valueChannel,color:seriesChannel},
    options:['transform','sort','topN']
  },
  scatter: {
    channels:{x:['field','title','type'],y:['field','title','type'],color:['field']},
    options:['labelField','sort']
  },
  pie: {
    channels:{color:labelChannel,angle:valueChannel},
    options:['transform','sort','topN']
  },
  histogram: {
    channels:{x:['field','title','bin'],y:['title','aggregate']},
    options:[]
  },
  map: {
    channels:{region:labelChannel,color:valueChannel},
    options:['map','sort','topN']
  }
};

function checkObject(value, path) {
  if (!value || typeof value!=='object' || Array.isArray(value)) {
    throw new TypeError('Expected an object at '+path);
  }
}

function checkProperties(object, allowed, path) {
  checkObject(object,path);
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) throw new TypeError('Unknown property '+path+'.'+key);
  }
}

function optionalString(value, path) {
  if (value!==undefined && (typeof value!=='string' || !value.trim())) {
    throw new TypeError('Expected a nonempty string at '+path);
  }
}

function checkChannel(channel, allowed, chartType, path) {
  checkProperties(channel,allowed,path);
  if (channel.title!==undefined && typeof channel.title!=='string') throw new TypeError('Expected a string at '+path+'.title');
  if (channel.type!==undefined) {
    const types = chartType==='bar' ? ['quantitative','nominal'] :
      chartType==='line' ? ['nominal','temporal'] : ['quantitative','temporal'];
    if (!types.includes(channel.type)) {
      throw new TypeError('Expected '+types.join(' or ')+' at '+path+'.type');
    }
    if (channel.type==='nominal' && channel.aggregate!==undefined) {
      throw new TypeError('A nominal channel cannot aggregate values at '+path);
    }
  }
  if (channel.bin!==undefined) checkProperties(channel.bin,['count'],path+'.bin');
  if (channel.order!==undefined && (!Array.isArray(channel.order) ||
      channel.order.some(value=>typeof value!=='string' || !value.trim()) ||
      new Set(channel.order).size!==channel.order.length)) {
    throw new TypeError('Expected an array of unique series names at '+path+'.order');
  }
  if (channel.palette!==undefined) {
    checkObject(channel.palette,path+'.palette');
    for (const [name,color] of Object.entries(channel.palette)) optionalString(color,path+'.palette.'+name);
  }
}

function validateChart(params, path) {
  checkObject(params,path);
  if (!Object.hasOwn(chartSchemas,params.chartType)) {
    throw new TypeError('Unknown chart type at '+path+'.chartType: '+params.chartType);
  }
  const {channels,options} = chartSchemas[params.chartType];
  checkProperties(params,['chartType',...Object.keys(channels),...options],path);
  for (const [name,allowed] of Object.entries(channels)) {
    if (params[name]!==undefined) checkChannel(params[name],allowed,params.chartType,path+'.'+name);
  }
  optionalString(params.labelField,path+'.labelField');
  optionalString(params.map,path+'.map');
  if (params.transform!==undefined) {
    if (!Array.isArray(params.transform)) throw new TypeError('Expected an array at '+path+'.transform');
    params.transform.forEach((transform,index)=>checkProperties(transform,['fold','as'],path+'.transform['+index+']'));
  }
}

function validateComponent(component, path) {
  checkObject(component,path);
  const {type,params} = component;
  if (!['chart','KPI','widget','text'].includes(type)) {
    throw new TypeError('Unsupported component type at '+path+'.type: '+type);
  }
  if (type==='widget') {
    const placement = layoutProperties.find(key=>Object.hasOwn(component,key));
    if (placement) throw new TypeError('Filter widgets sit above the canvas and cannot use '+path+'.'+placement+' ('+component.id+')');
    checkProperties(component,['id','type','params'],path);
    checkProperties(params,['field','fields','widgetType'],path+'.params');
    if (params.widgetType!==undefined && !['singleSelect','multiSelect'].includes(params.widgetType)) {
      throw new TypeError('Expected singleSelect or multiSelect at '+path+'.params.widgetType');
    }
    return;
  }
  checkProperties(component,componentProperties,path);
  if (typeof component.title!=='string' || !component.title.trim()) throw new TypeError('Expected a title at '+path+'.title');
  if (type==='chart') validateChart(params,path+'.params');
  else if (type==='KPI') {
    checkProperties(params,['value'],path+'.params');
    checkChannel(params.value,['field','aggregate'],type,path+'.params.value');
  } else {
    checkProperties(params,['text'],path+'.params');
    if (typeof params.text!=='string') throw new TypeError('Expected text at '+path+'.params.text');
  }
}

export function validateSpec(spec) {
  checkProperties(spec,['title','components','interactions'],'spec');
  if (typeof spec.title!=='string' || !spec.title.trim() || !Array.isArray(spec.components)) {
    throw new TypeError('Provide a title and a components array.');
  }
  spec.components.forEach((component,index)=>validateComponent(component,'spec.components['+index+']'));
  if (spec.interactions!==undefined && !Array.isArray(spec.interactions)) {
    throw new TypeError('Expected an array at spec.interactions');
  }
  for (const [index,interaction] of (spec.interactions??[]).entries()) {
    checkProperties(interaction,['source','targets','field','fields'],'spec.interactions['+index+']');
  }
}
