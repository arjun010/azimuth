(function (){
    visRenderer = {};

    visRenderer.renderChart = function (chartType, divId, options, rawData){
        console.log(chartType, divId, options)
        rawData = typeof rawData !== 'undefined' ? rawData : utils.clone(globalVars.data);

        // let rawData = utils.clone(globalVars.data);
        let transformedData;
        if(chartType==='bar_diverging'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed diverging:", transformedData);
            return renderDivergingBarChart(divId, transformedData, options);
        }else if(chartType==='bar_stacked'){
                transformedData = dataShaper.getReshapedData(rawData, chartType, options)
                console.log("transformed stacked:", transformedData);
                return renderStackedBarChart(divId, transformedData, options);
        }else if(chartType==='map_choropleth'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed choropleth:", transformedData);
            return renderChoroplethMap(divId, transformedData, options);
        }else if(chartType==='column'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed column:", transformedData);
            return renderColumnChart(divId, transformedData, options);
        }else if(chartType==='line'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed bar:", transformedData);
            return renderLineChart(divId, transformedData, options);
         }else if(chartType==='bar'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed bar:", transformedData);
            return renderBarChart(divId, transformedData, options);
        }else if(chartType==='scatter'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed scatter:", transformedData);
            return renderScatterplot(divId, transformedData, options);
        }else if(chartType==='pie'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed pie:", transformedData);
            return renderPieChart(divId, transformedData, options);
        }else if(chartType==='bar_grouped'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed grouped:", transformedData);
            return renderGroupedBarChart(divId, transformedData, options);
        }else if(chartType==='data_summary'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed summary:", transformedData);
            return renderDataSummaryView(divId, transformedData, options);
        }else if(chartType==='data_image'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed data_image:", transformedData);
            return renderDataImageView(divId, transformedData, options);
        }else if(chartType==='data_list'){
            transformedData = dataShaper.getReshapedData(rawData, chartType, options)
            console.log("transformed list:", transformedData);
            return renderDataListView(divId, transformedData, options);
        }
    };

    visRenderer.updateChart = function (chartType, data, chartObj, options){
        let transformedData;
        if(chartType==='bar_diverging'){
            transformedData = dataShaper.getReshapedData(data, chartType, options)
            return updateDivergingBarChart(chartObj, transformedData);
        }
        if(chartType==='bar_stacked'){
            transformedData = dataShaper.getReshapedData(data, chartType, options)
            return updateStackedBarChart(chartObj, transformedData);
        }
        else if(chartType==='map_choropleth'){
            transformedData = dataShaper.getReshapedData(data, chartType, options)
            console.log("****",transformedData);
            return updateChoroplethMap(chartObj, transformedData);
        }else if(chartType==="scatter"){
            transformedData = dataShaper.getReshapedData(data, chartType, options)
            console.log("****",transformedData);
            return updateScatterplot(chartObj, transformedData);
        } else if(chartType==='bar' || chartType==='bar_grouped'){
            return updateBarChart(chartObj, data);
        } 
    };

    let renderDataSummaryView = function (divId, data, options){
        let htmlStr;
        if(data['category']==='all'){
            htmlStr = "<h3>"+options['measures'][0]+"</h3>";
            htmlStr += "<p class='summaryVal'>"+data['summaryVal'].toFixed(2)+"</p>";
        }else {
            htmlStr = "<h3>"+options['category']+"</h3>";
            htmlStr += "<p class='summaryVal'>"+data['summaryVal'].toFixed(2)+"</p>";
        }
        $("#"+divId).addClass('dataSummary')
        $("#"+divId).html(htmlStr);
    };


    let renderDataImageView = function (divId, data, options){
        let htmlStr;
        console.log("rendering image")
        console.log(data)
        htmlStr = "<image width=\"100\" src=\""+data['summaryVal']+"\">";
        console.log(htmlStr)
        $("#"+divId).addClass('dataImage')
        $("#"+divId).html(htmlStr);
    };


    let renderDataListView = function (divId, data, options){
        let htmlStr;
        //console.log("rendering list")
        //console.log(data)
        htmlStr = "<ul>"
        info = data['summaryVal']
        for(let id in info){
            htmlStr += "<li> <b>" + id + "</b> : " + info[id] + "</li>"
            //+data['summaryVal']+"\">";
        }
        htmlStr+="</ul>"
        //console.log(htmlStr)
        $("#"+divId).addClass('dataImage')
        $("#"+divId).html(htmlStr);
    };

    let renderScatterplot = function (divId, data){
        let blockObj = dashboardSpec['blocks'][divId];
        let xAttr = blockObj['params']['measures'][0],
            yAttr = blockObj['params']['measures'][1];

        let chartObj = Highcharts.chart(divId, {
            chart: {
                type: 'scatter'
            },
            boost: {
                useGPUTranslations: true,
                usePreAllocated: true
            },
            xAxis: {
                gridLineWidth: 1
            },
            yAxis: {
                gridLineWidth: 1
            },
            title: {
                text: ''
            },
            series: data,
            plotOptions:{
                scatter: {
                        marker: {
                            radius: 5,
                            states: {
                                hover: {
                                    enabled: true,
                                    lineColor: 'rgb(100,100,100)'
                                }
                            }
                        },
                        states: {
                            hover: {
                                marker: {
                                    enabled: false
                                }
                            }
                        },
                        tooltip: {
                            headerFormat: '<b>{series.name}</b><br>',
                            pointFormat: '{point.label}, '+xAttr+': {point.x}, '+yAttr+': {point.y}'
                        }
                    },
                series:{
                    turboThreshold: 0,
                }
            },
        });

        let activeStatsMap = statsUtils.getChartStatsMap(data, 'scatter');// calling this after creating object since that's when highcharts does its internal transformation
        utils.updateBlockStats(divId, activeStatsMap);

        return chartObj;
    }

    let renderPieChart = function (divId, data){
        let chartObj = Highcharts.chart(divId, {
            chart: {
                type: 'pie'
            },
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            plotOptions: {
                pie: {
                    allowPointSelect: true,
                    cursor: 'pointer',
                    dataLabels: {
                        enabled: true,
                        format: '<b>{point.name}</b>: {point.percentage:.1f} %'
                    }
                }
            },
            series: data['series']
        });

        let activeStatsMap = statsUtils.getChartStatsMap(data, 'pie');
        utils.updateBlockStats(divId, activeStatsMap);

        return chartObj;
    }

    let renderBarChart = function (divId, data) {
        let chartObj = Highcharts.chart(divId, {
            chart: {
                type: 'bar',
                marginLeft: 150,
            },
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            xAxis: {
                type: 'category',
                categories: data['categories'],
                crosshair: true,
                scrollbar: {
                    enabled: true
                },
                tickLength: 0
            },
            yAxis: {
                min: 0,
                title: {
                    text: ''
                }
            },
            plotOptions: {
                column: {
                    pointPadding: 0.2,
                    borderWidth: 0
                },
                series: {
                    turboThreshold: 0,
                    events: {
                        click: function (event) {
                            setTimeout(function (evt){
                                const selectedObjs = dashboardSpec['blocks'][divId]['params']['chartObj'].getSelectedPoints();
                                let keyAttr =  dashboardSpec['blocks'][divId]['params']['primaryDimension'];
                                let selectedVals = [];
                                for(let obj of selectedObjs){
                                    if(selectedVals.indexOf(obj.category)===-1){
                                        selectedVals.push(obj.category);
                                    }
                                }
                                let filterMap = {};
                                filterMap[keyAttr] = selectedVals;
                                if(selectedVals.length===0){
                                    delete filterMap[keyAttr];
                                }
                                interactionManager.propagateSelection(divId, filterMap);
                            },100);
                        }
                    },
                    allowPointSelect: true,
                    cursor: 'pointer',
                    states: {
                        hover: {
                            borderColor: 'black',
                            borderWidth: 1,
                            dashStyle: 'dot'
                        },
                        select: {
                            color: 'red',
                            borderColor: 'black',
                            borderWidth: 1
                        }
                    }
                }
            },
            series: data['series']
        });

        let activeStatsMap = statsUtils.getChartStatsMap(data, 'bar');// calling this after creating object since that's when highcharts does its internal transformation
        utils.updateBlockStats(divId, activeStatsMap);

        return chartObj;
    };

    let renderGroupedBarChart = function (divId, data) {
        let chartObj = Highcharts.chart(divId, {
            chart: {
                type: 'column'
            },
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            xAxis: {
                categories: data['categories'],
                crosshair: true
            },
            yAxis: {
                min: 0,
                title: {
                    text: ''
                }
            },
            plotOptions: {
                column: {
                    pointPadding: 0.2,
                    borderWidth: 0
                },
                series: {
                    events: {
                        click: function (event) {
                            setTimeout(function (evt){
                                const selectedObjs = dashboardSpec['blocks'][divId]['params']['chartObj'].getSelectedPoints();
                                let keyAttr =  dashboardSpec['blocks'][divId]['params']['primaryDimension'];
                                let selectedVals = [];
                                for(let obj of selectedObjs){
                                    if(selectedVals.indexOf(obj.category)===-1){
                                        selectedVals.push(obj.category);
                                    }
                                }
                                let filterMap = {};
                                filterMap[keyAttr] = selectedVals;
                                if(selectedVals.length===0){
                                    delete filterMap[keyAttr];
                                }
                                interactionManager.propagateSelection(divId, filterMap);
                            },100);
                        }
                    },
                    allowPointSelect: true,
                    cursor: 'pointer',
                    states: {
                        hover: {
                            borderColor: 'black',
                            borderWidth: 1,
                            dashStyle: 'dot'
                        },
                        select: {
                            color: 'red',
                            borderColor: 'black',
                            borderWidth: 1
                        }
                    }
                }
            },
            series: data['series']
        });

        return chartObj;
    };
    let renderColumnChart = function (divId, data) {
        chartOptions = {
            chart: {
                type: 'column'
            },
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            xAxis: {
                categories: data['categories'],
                crosshair: true
            },
            yAxis: {
                min: 0,
                title: {
                    text: ''
                }
            },
            tooltip: {
                headerFormat: '<span style="font-size:10px">{point.key}</span><table>',
                pointFormat: '<tr><td style="color:{series.color};padding:0">{series.name}: </td>' +
                    '<td style="padding:0"><b>{point.y:.1f} mm</b></td></tr>',
                footerFormat: '</table>',
                shared: true,
                useHTML: true
            },
            plotOptions: {
                column: {
                    pointPadding: 0.2,
                    borderWidth: 0
                },
                series: {
                    events: {
                        click: function (event) {
                            setTimeout(function (evt){
                                const selectedObjs = dashboardSpec['blocks'][divId]['params']['chartObj'].getSelectedPoints();
                                let keyAttr =  dashboardSpec['blocks'][divId]['params']['primaryDimension'];
                                let selectedVals = [];
                                for(let obj of selectedObjs){
                                    if(selectedVals.indexOf(obj.category)===-1){
                                        selectedVals.push(obj.category);
                                    }
                                }
                                let filterMap = {};
                                filterMap[keyAttr] = selectedVals;
                                if(selectedVals.length===0){
                                    delete filterMap[keyAttr];
                                }
                                interactionManager.propagateSelection(divId, filterMap);
                            },100);
                        }
                    },
                    allowPointSelect: true,
                    cursor: 'pointer',
                    states: {
                        hover: {
                            borderColor: 'black',
                            borderWidth: 1,
                            dashStyle: 'dot'
                        },
                        select: {
                            color: 'red',
                            borderColor: 'black',
                            borderWidth: 1
                        }
                    }
                }
            },
            series: data['series']
        }

        console.log("chart settings")
        console.log(chartOptions)

        let chartObj = Highcharts.chart(divId, chartOptions);
        return chartObj;
    };

    let renderLineChart = function (divId, data) {
        chartOptions = {
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            xAxis: {
                categories: data['categories'],
                crosshair: true
            },
            yAxis: {
                title: {
                    text: ''
                }
            },
            plotOptions: {
                series: {
                    label: {
                        connectorAllowed: false
                    },
                    events: {
                        click: function (event) {
                            setTimeout(function (evt){
                                const selectedObjs = dashboardSpec['blocks'][divId]['params']['chartObj'].getSelectedPoints();
                                let keyAttr =  dashboardSpec['blocks'][divId]['params']['primaryDimension'];
                                let selectedVals = [];
                                for(let obj of selectedObjs){
                                    if(selectedVals.indexOf(obj.category)===-1){
                                        selectedVals.push(obj.category);
                                    }
                                }
                                let filterMap = {};
                                filterMap[keyAttr] = selectedVals;
                                if(selectedVals.length===0){
                                    delete filterMap[keyAttr];
                                }
                                interactionManager.propagateSelection(divId, filterMap);
                            },100);
                        }
                    },
                    allowPointSelect: true,
                    cursor: 'pointer',
                    states: {
                        hover: {
                            borderColor: 'black',
                            borderWidth: 1,
                            dashStyle: 'dot'
                        },
                        select: {
                            color: 'red',
                            borderColor: 'black',
                            borderWidth: 1
                        }
                    }
                }
            },
            series: data['series']
        }

        console.log("chart settings")
        console.log(chartOptions)

        let chartObj = Highcharts.chart(divId, chartOptions);
        return chartObj;
    };

    let renderChoroplethMap = function (divId, data, options){
        let mapType = options['mapType'];
        let joinKey = "";
        if(mapType==="us"){
            joinKey = "postal-code";
        }else if(mapType==="world"){
            joinKey = "iso-a2";
        }

        let topoJSON = topoFiles[mapType];

        let chartObj = Highcharts.mapChart(divId, {
            chart: {
                map: topoJSON
            },
            title: {
                text: ''
            },
            legend: {
                reversed: true
            },
            mapNavigation: {
                enabled: true
            },
            colorAxis: {
                minColor: '#EEEEFF',
                maxColor: '#000022'
            },
            series: [{
                accessibility: {
                    point: {
                        valueDescriptionFormat: '{xDescription}, {point.value} people per square kilometer.'
                    }
                },
                data: data,
                joinBy: [joinKey, 'key'],
                dataLabels: {
                    enabled: true,
                    color: '#FFFFFF',
                    format: '{point.key}'
                },
                name: '',
                allowPointSelect: true,
                cursor: 'pointer',
                states: {
                    hover: {
                        color: '#a4edba'
                    },
                    select: {
                        color: '#EFFFEF',
                        borderColor: 'black',
                        dashStyle: 'dot'
                    }
                }
            }],
            plotOptions:{
                series:{
                    point:{
                        events:{
                            click: function(event){
                                setTimeout(function (evt) {
                                    const selectedObjs = dashboardSpec['blocks'][divId]['params']['chartObj'].getSelectedPoints();
                                    const keyAttr =  dashboardSpec['blocks'][divId]['params']['primaryDimension'];
                                    console.log(selectedObjs);
                                    let selectedVals = [];
                                    for(let obj of selectedObjs){
                                        if(selectedVals.indexOf(obj.key)===-1){
                                            // selectedVals.push(obj.key);
                                            selectedVals.push(utils.getUSStateNameFromCode(obj.key));
                                        }
                                    }
                                    let filterMap = {};
                                    filterMap[keyAttr] = selectedVals;
                                    if(selectedVals.length===0){
                                        delete filterMap[keyAttr];
                                    }
                                    interactionManager.propagateSelection(divId, filterMap);
                                },100);
                            }
                        }
                    }
                }
            }
        });

        let activeStatsMap = statsUtils.getChartStatsMap(data, 'map_choropleth');// calling this after creating object since that's when highcharts does its internal transformation
        utils.updateBlockStats(divId, activeStatsMap);

        return chartObj;
    };

    let renderDivergingBarChart = function (divId, data){
        let chartObj = Highcharts.chart(divId, {
            chart: {
                type: 'bar'
            },
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            accessibility: {
                point: {
                    valueDescriptionFormat: '{index}. Age {xDescription}, {value}%.'
                }
            },
            xAxis: [{
                categories: data['categories'],
                reversed: false,
                labels: {
                    step: 1
                },
                accessibility: {
                    description: 'Age (male)'
                }
            }, { // mirror axis on right side
                opposite: true,
                reversed: false,
                categories: data['categories'],
                linkedTo: 0,
                labels: {
                    step: 1
                },
                accessibility: {
                    description: 'Age (female)'
                }
            }],
            yAxis: {
                title: {
                    text: null
                },
                labels: {
                    formatter: function () {
                        return d3.format(".2s")(Math.abs(this.value));
                    }
                },
                accessibility: {
                    description: 'Percentage population',
                    rangeDescription: 'Range: 0 to 5%'
                }
            },
            plotOptions: {
                series: {
                    stacking: 'normal'
                }
            },
            series: data['series']
        });

        return chartObj;
    };

    let renderStackedBarChart = function (divId, data){
        console.log("rendering stacked bar chart")
        console.log(data)
        console.log("categories")
        console.log(data['categories'])

        let options = {
            chart: {
                type: 'bar'
            },
           
            title: {
                text: ''
            },
            subtitle: {
                text: ''
            },
            accessibility: {
                point: {
                    valueDescriptionFormat: '{index}. Age {xDescription}, {value}%.'
                }
            },
            xAxis: {
                categories: data['categories'],
                accessibility: {
                    description: 'Age (male)'
                },
                scrollbar: {
                    enabled: true
                },
                min: 0,
                max: 15,
            },
            yAxis: {
                min: 0,
                accessibility: {
                    description: 'Percentage population',
                    rangeDescription: 'Range: 0 to 5%'
                }
            },
            legend: {
                reversed: true
            },
            plotOptions: {
                series: {
                    stacking: 'normal'
                }
            },
            series: data['series']
        }
        console.log(options)
        let chartObj = Highcharts.chart(divId, options);

        return chartObj;
    };

    let updateStackedBarChart = function (chartObj, data){
        chartObj.update({
            series: data['series'],
            xAxis: {
                categories: data['categories'],
            }
        });

        return chartObj;
    };

    let updateDivergingBarChart = function (chartObj, data){
        chartObj.update({
            series: data['series'],
            xAxis: {
                categories: data['categories'],
            }
        });

        return chartObj;
    };
    let updateChoroplethMap = function (chartObj, data){
        chartObj.update({
            series: {
                data: data
            }
        });

        return chartObj;
    };
    let updateBarChart = function (chartObj, data){
        chartObj.update({
            series: data['series'],
            xAxis: {
                categories: data['categories'],
            }
        });

        return chartObj;
    };

    let updateScatterplot = function (chartObj, data){
        chartObj.update({
            series: data
        });
        console.log("============ UPDATED ============");
        console.log(chartObj);
        return chartObj;
    }
})();