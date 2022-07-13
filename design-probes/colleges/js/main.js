(function (){
    main = {};
    // globalVars = {};

    d3.csv("data/college_admissions-2013_14.csv")
        .then(function(flatData) {
            for(let dataObj of flatData){
                for(let attr in dataObj){
                    if(attr==='State'){
                        let val = dataObj[attr];
                        if(val.length===2){
                            dataObj['State'] = utils.getUSStateNameFromCode(dataObj['State']);
                        }
                    }
                }
            }

            globalVars.orgData = flatData;
            globalVars.data = flatData;

            console.log("raw:", flatData);

            let regionToStateMap = {};
            for(let dataObj of globalVars.data){
                let region = dataObj['Region'],
                    state = dataObj['State'];

                if(!(region in regionToStateMap)){
                    regionToStateMap[region] = [];
                }
                if(regionToStateMap[region].indexOf(state)===-1){
                    regionToStateMap[region].push(state);
                }
            }
            console.log(regionToStateMap);

            console.log(dashboardSpec);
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

            $("#Region_widget").on("change",function (evt){
                let region = $(this).val()[0];
                // console.log(region);
                if(region.toLowerCase()==="south"){
                    $("#changeStatus").html("3 charts updated. The map shows 11 states. Sub-Category Bookcases has highest Profit.")
                }else if(region.toLowerCase()==="west"){
                    $("#changeStatus").html("3 charts updated. The map shows 11 states. Sub-Category Labels has highest Profit. Segment Corporate has highest Sales.")
                }else if(region.toLowerCase()==="central"){
                    $("#changeStatus").html("3 charts updated. The map shows 13 states. Sub-Category Appliances has highest Profit. Segment Home Office has highest Sales.")
                }else if(region.toLowerCase()==="east"){
                    $("#changeStatus").html("3 charts updated. The map shows 14 states. Sub-Category Chairs has highest Profit. Segment Consumer has highest Sales.")
                }else {
                    $("#changeStatus").html("");
                }
            });
        });
})();