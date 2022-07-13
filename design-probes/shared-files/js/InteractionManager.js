(function (){
    interactionManager = {};

    // interactionManager.dashboardObj = dashboard;

    interactionManager.propagateSelection = function (sourceBlockId, newFilter){
        console.log(sourceBlockId, newFilter);
        if(sourceBlockId in dashboardSpec['connections']) {
            let targetBlockIds = dashboardSpec['connections'][sourceBlockId];
            console.log("Target blocks:", targetBlockIds);
            for (let targetBlockId of targetBlockIds) {
                if(dashboardSpec['blocks'][targetBlockId]['type'] === 'chart') {
                    let filteredData = utils.getFilteredData(globalVars.data, newFilter);
                    console.log(filteredData);

                    let targetChartType = dashboardSpec['blocks'][targetBlockId]['subType'],
                        targetBlockChartObj = dashboardSpec['blocks'][targetBlockId]['params']['chartObj'],
                        targetBlockChartOptions = dashboardSpec['blocks'][targetBlockId]['params'];

                    // console.log("============ ORG ============");
                    // console.log(targetBlockChartObj);
                    // let updatedChartObj = visRenderer.updateChart(targetChartType, filteredData, targetBlockChartObj, targetBlockChartOptions)
                    let updatedChartObj = visRenderer.renderChart(targetChartType, targetBlockId, targetBlockChartOptions, filteredData); // NOTE: moving to a redraw logic instead of update because highcharts was creating issues for some cases like scatterplot where updating the data series alone does not update other (Also see this official example: https://www.highcharts.com/demo/live-data for further reference)
                    targetBlockChartObj = updatedChartObj;
                }
                //         let chartType = interactionManager.dashboardObj['nodes'][divId]['params']['type'],
                //             chartObj = interactionManager.dashboardObj['nodes'][divId]['chartObj'];
                //
                //         let newData = utils.getFilteredData(globalVars.data, newFilter);
                //         console.log(newData);
                //
                //         let divergingBarData = dataShaper.getReshapedData(newData, 'bar_diverging',{'primaryDimension':'State','measures':['Female Diabetic Patients','Male Diabetic Patients']});
                //         console.log(divergingBarData)
                //         // visRenderer.updateChart(chartType, chartObj, divergingBarData);
                //         visRenderer.renderChart(chartType, divId, divergingBarData)
                //     }
                // }
            }
        }
    };

    interactionManager.clearFilters = function (){

    };
})();