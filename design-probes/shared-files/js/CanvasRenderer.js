(function (){
    canvasRenderer = {};
    let colSize = 60, rowSize = 80, canvasBuffer = 25;

    canvasRenderer.renderDashboard = function (dashboardSpec, canvasDivId){
        d3.select("#"+canvasDivId)
            .attr("class","canvas")
            .style("width",function (){
                return ((colSize*12)+canvasBuffer)+"px";
            })

        for(let blockId in dashboardSpec['blocks']){
            let block = dashboardSpec['blocks'][blockId];
            createDiv(block, canvasDivId);
            if(block['type']==='text'){
                populateTextBlock(block, blockId);
            }else if(block['type']==='chart'){
                populateChartBlock(block, blockId);
            }else if(block['type']==='widget'){
                populateWidgetBlock(block, blockId);
            }
        }
    };

    let createDiv = function (block, canvasDivId){
        console.log(block, canvasDivId);
        let canvasDiv = d3.select("#"+canvasDivId);
        let sRow = block['sRow'],
            sCol = block['sCol'],
            rows = block['rows'],
            cols = block['cols'];

        let blockContainer = canvasDiv.append("div")
            .attr("class","block")
            .attr("id",block['id']+"_container")
            .attr("tabindex","0");


        blockContainer
            .append("div")
            .attr("id",block['id'])
            // .style("top",function (){
            //     return sRow*rowSize+"px";
            // })
            // .style("left",function (){
            //     return sCol*colSize+"px";
            // })
            .style("height",function (){
                return rows*rowSize+"px";
            })
            .style("width",function (){
                return cols*colSize+"px";
            })
            .html(function (){
                return block['id'];
            });
    };

    let populateTextBlock = function (block, divId){
        d3.select("#"+divId).html(block['params']['html']);
    };

    let populateChartBlock = function (block, divId){
        let chartObj = visRenderer.renderChart(block['subType'],divId, block['params']);
        block['params']['chartObj'] = chartObj;
    };

    let populateWidgetBlock = function (block, divId){
        let blockDiv = $("#"+divId),
            widgetType = block['subType'];
        if(widgetType==='select' || widgetType==='multi_select'){
            let dimension = block['params']['dimension'],
                categories = [];
            for(let dataObj of globalVars.orgData){
                let category = dataObj[dimension];
                if(categories.indexOf(category)===-1){
                    categories.push(category);
                }
            }
            let widgetDivHTMLStr, widgetId = dimension.replace(/\s/g, '')+"_widget";
            widgetDivHTMLStr = "<label for='"+widgetId+"'>Choose values for the "+dimension+" field</label><br>";

            if(widgetType==="multi_select"){
                widgetDivHTMLStr += "<select multiple id='"+widgetId+"'>";
            }else if(widgetType==="select"){
                widgetDivHTMLStr += "<select id='"+widgetId+"'>";
            }
            for(let category of categories){
                widgetDivHTMLStr += "<option value='"+category+"'>"+category+"</option>";
            }
            widgetDivHTMLStr += "</select>";

            blockDiv.html(widgetDivHTMLStr);

            $("#"+widgetId).on("change",function (evt){
                let selectedVals = [...this.selectedOptions].map(option => option.value);

                let filterMap = {};
                filterMap[dimension] = selectedVals;
                if(selectedVals.length===0){
                    delete filterMap[dimension];
                }
                interactionManager.propagateSelection(divId, filterMap);
            })
        }
    };
})();