(function (){
    main = {};
    globalVars = {};

    d3.csv("data/airlines.csv")
        .then(function(flatData) {
            console.log(flatData)
            for(let dataObj of flatData){
                for(let attr in dataObj){
                    if (attr==='Month'){
                        let val = +dataObj[attr];
                        dataObj['Month'] = val;
                    } else if (attr==='Weather Delay') {
                        let val = +dataObj[attr];
                        dataObj['Weather Delay'] = val;
                    } else if (attr==='Departure Delay') {
                        let val = +dataObj[attr];
                        dataObj['Departure Delay'] = val;
                    }
                }
            }
            globalVars.orgData = flatData;
            globalVars.data = flatData;

            // console.log("raw:", flatData);
            // console.log(dashboardSpec);

            canvasRenderer.renderDashboard(dashboardSpec, "dashboardCanvas");
            // let mapData = dataShaper.getReshapedData(flatData,'map_choropleth',{'dimension':'State','measure':'Total Number of Diabetic Patients'})
            // console.log("transformed:", mapData);
            // dashboard['nodes']['block_1']['chartObj'] = visRenderer.renderChart('map_choropleth','block_1',mapData,{'mapType':'us'});
            //
            // // let divergingBarData = dataShaper.getReshapedData(flatData, 'bar_diverging',{'primaryDimension':'State','measures':['Female Diabetic Patients','Male Diabetic Patients']});
            // // dashboard['nodes']['block_2']['chartObj'] = visRenderer.renderChart('bar_diverging','block_2',divergingBarData);
            // let barData = dataShaper.getReshapedData(flatData, 'bar',{'primaryDimension':'State','measures':['Total Number of Diabetic Patients']});
            // console.log(barData);
            // dashboard['nodes']['block_2']['chartObj'] = visRenderer.renderChart('bar','block_2',barData);
        });
})();