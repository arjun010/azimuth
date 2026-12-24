import { timestamp } from './model.js';
import { encodeFilterValue } from './filters.js';

export function element(tag, text, parent) {
  const node = (parent?.ownerDocument ?? document).createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}

const typeNames = {map:'map',pie:'pie',bar:'bar','stacked-bar':'column','grouped-bar':'column',
  column:'column',line:'line',histogram:'histogram',scatter:'scatter'};
const sum = group => group.values.reduce((total,point)=>total+point.value,0);

function seriesOptions(block, view) {
  const {groups} = view;
  if (block.type==='pie') {
    const points = groups.map(group=>({name:group.label,y:sum(group)}));
    return [{name:block.measureTitle ?? block.measures[0],data:points}];
  }
  if (block.type==='histogram') {
    return [{type:'histogram',name:'Count',baseSeries:'observations',binsNumber:block.bins ?? 10},
      {id:'observations',type:'scatter',data:view.observations,visible:false,showInLegend:false,enableMouseTracking:false}];
  }
  if (block.type==='scatter') {
    const points = new Map();
    for (const group of groups) {
      const name = group.series ?? block.title;
      if (!points.has(name)) points.set(name,[]);
      points.get(name).push({name:group.label,x:group.values[0].value,y:group.values[1].value});
    }
    return [...points].map(([name,data])=>({name,data}));
  }
  const observed = new Set(groups.flatMap(group=>group.values.map(point=>point.name)));
  const names = [...new Set([...(block.seriesOrder ?? []), ...observed])].filter(name=>observed.has(name));
  return names.map(name=>({
    name,color:block.seriesColors?.[name],data:groups.map(group=>{
      const point = group.values.find(value=>value.name===name);
      return {name:group.label,
        ...(block.type==='line' && block.temporalX ? {x:timestamp(group.label)} : {}),
        y:point?.value ?? (block.type==='stacked-bar' ? 0 : null),
        ...(block.filterFields?.length>1 && !point ? {custom:{missingCombination:true}} : {})};
    })
  }));
}

export function pointFilterValue(block, point) {
  if (point.options?.custom?.missingCombination) return undefined;
  const values = block.filterFields.map(field=>field===block.series ? point.series.name : point.name ?? point.category);
  if (values.some(value=>value===undefined || value===null)) return undefined;
  return encodeFilterValue(values);
}

export function drawChart(parent, block, view, geography, onSelect) {
  if (block.type==='text') { element('p',block.text ?? '',parent); return; }
  if (!view.groups.length) { element('p','No matching data.',parent); return; }
  if (block.type==='metric') {
    const value = view.groups[0].values[0].value;
    element('p',value.toFixed(2),parent).className='az-metric';
    return;
  }
  const highcharts = parent.ownerDocument.defaultView.Highcharts;
  if (!highcharts) throw new Error('Load Highcharts and its accessibility module before rendering the dashboard.');
  const isMap = block.type === 'map' && geography;
  const type = isMap ? 'map' : block.type==='map' || block.horizontal ? 'bar' : typeNames[block.type];
  const categorical = !block.temporalX && !['map','pie','scatter','histogram'].includes(type);
  const pointEvents = onSelect ? {
    click(event) { if (!this.isNull) onSelect(pointFilterValue(block,this), event.ctrlKey || event.metaKey || event.shiftKey); }
  } : undefined;
  // Azimuth already provides the component heading. Keep the rest of Highcharts' accessibility text.
  const beforeChartFormat = highcharts.getOptions().accessibility?.screenReaderSection?.beforeChartFormat;
  const options = {
    chart:{type,animation:false,reflow:true},
    colors:['#2caffe','#544fc5','#00e272','#fe6a35','#6b8abc','#d568fb','#2ee0ca'],
    title:{text:block.title,style:{fontFamily: "Arial, sans-serif",fontWeight:"bold"}},
    subtitle:{text:onSelect?'Select items to filter dashboard.':undefined},
    credits:{enabled:true},
    accessibility:{
      enabled:true,
      screenReaderSection:{
        beforeChartFormat:beforeChartFormat?.replace('<{headingTagName}>{chartTitle}</{headingTagName}>','')
      },
      description:onSelect?
        'Select a data point to filter the dashboard. The same filter is available in the Filters section.':undefined
    },
    xAxis:{type:block.temporalX?'datetime':undefined,categories:categorical?view.groups.map(group=>group.label):undefined,
      title:{text:['scatter','histogram'].includes(block.type)?block.xAxis ?? block.measures[0]:type==='bar' ? block.yAxis ?? block.dimension : block.xAxis ?? block.dimension}},
    yAxis:{type:block.temporalY?'datetime':undefined,title:{text:block.type==='histogram'?block.yAxis ?? 'Count':(type==='bar' ? block.xAxis : block.yAxis) ?? block.measures[block.type==='scatter'?1:0]}},
    legend:{enabled:isMap || ['bar','stacked-bar','grouped-bar'].includes(block.type) || Boolean(block.series),reversed:block.type==='stacked-bar'},
    plotOptions:{
      series:{animation:false,...(pointEvents ? {point:{events:pointEvents}} : {}),cursor:onSelect?'pointer':undefined,
        stacking:block.type==='stacked-bar'?'normal':undefined},
      pie:{dataLabels:{enabled:true,format:'<b>{point.name}</b>: {point.percentage:.1f} %'}}
    },
    exporting:{enabled:true},
    series:seriesOptions(block,view)
  };
  if (isMap) {
    options.chart.map = geography;
    options.mapNavigation = {enabled:true,enableMouseWheelZoom:false};
    options.colorAxis = {minColor:'#eeeeff',maxColor:'#000022'};
    options.series = [{name:block.measureTitle ?? block.measures[0],nullColor:'#f3f3f3',
      dataLabels:{enabled:true,format:'{point.code}',color:'#fff'},joinBy:['postal-code','code'],
      data:view.groups.map(group=>({code:block.stateCodes?.get(group.label) ?? group.label,
        name:group.label,value:sum(group)}))}];
  }
  if (onSelect) {
    // Selection uses the outline so the fill still matches the legend.
    for (const series of options.series) {
      series.states = {select:{color:null,borderColor:'#a65300',borderWidth:2}};
    }
  }
  const chart = isMap ? highcharts.mapChart(parent,options) : highcharts.chart(parent,options);
  return chart;
}
