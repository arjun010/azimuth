/*
* Utility functions that take as input a given a list of objects and return data in a format that can be used to render visualizations with highcharts.
* */
(function (){
    dataShaper = {};

    dataShaper.getReshapedData = function (orgDataList, chartType, options){
        if(chartType==="bar"){
            return getDataForBarChart(orgDataList, options);
        }else if(chartType==="bar_diverging"){
            return getDataForDivergingBarChart(orgDataList, options);
        }else if(chartType==="bar_stacked"){
            return getDataForStackedBarChart(orgDataList, options);
        }else if(chartType==="map_choropleth"){
            return getDataForChoroplethMap(orgDataList, options);
        }else if(chartType==="scatter"){
            return getDataForScatterplot(orgDataList, options);
        }else if(chartType==="pie"){
            return getDataForPieChart(orgDataList, options);
        }else if(chartType==='bar_grouped'){
            return getDataForGroupedBarChart(orgDataList, options);
        }else if(chartType==='column'){
            return getDataForColumnChart(orgDataList, options);
        }else if(chartType==='line'){
            return getDataForColumnChart(orgDataList, options);
        }else if(chartType==='data_summary'){
            return getDataForSummaryView(orgDataList, options);
        }else if(chartType==="data_image"){
            return getDataForImageView(orgDataList, options);
        }else if(chartType==="data_list"){
            return getDataForListView(orgDataList, options);
        }
    };

    let getDataForScatterplot = function (orgDataList, options){
        let outputData = [], seriesAttr = '', series = [], labelAttr = null;
        if(options['labelAttr']!=='' && options['labelAttr']!==undefined){
            labelAttr = options['labelAttr'];
        }
        if(options['primaryDimension']!=='' && options['primaryDimension']!==undefined){
            seriesAttr = options['primaryDimension'];
        }

        let tempSeriesMap = {};
        for(let dataObj of orgDataList){
            let category = 'points',
                xAttr = options['measures'][0],
                yAttr = options['measures'][1];
            if(seriesAttr!==''){
                category = dataObj[seriesAttr];
            }

            if(category in tempSeriesMap){
                tempSeriesMap[category]['data'].push({
                    'x': parseInt(+dataObj[xAttr]),
                    'y': parseInt(+dataObj[yAttr]),
                    'label': dataObj[labelAttr]
                });
            }else {
                tempSeriesMap[category] = {}
                tempSeriesMap[category]['data'] = [{
                    'x': parseInt(+dataObj[xAttr]),
                    'y': parseInt(+dataObj[yAttr]),
                    'label': dataObj[labelAttr]
                }];
            }
        }

        for(let category in tempSeriesMap){
            outputData.push({
                'name': category,
                'data': tempSeriesMap[category]['data']
            })
        }

        return outputData;
    };

    /*
    * --------------------------
    * Input options:
    *   dimension: geographic field to be used (for now restrict this field to have values in the form of two letter state or country codes)
    *   measures: a numerical field that will be used for the values
    *   aggregation (optional): mean or sum, defaults to mean
    * --------------------------
    * Output format:
    * [
    *   {
    *       key: us state or world country code,
    *       value: value
    *   },
    *   ...
    * ]
    * */
    let getDataForChoroplethMap = function (orgDataList, options){
        // console.log(">>>>>", orgDataList, options)
        let dimension = options['primaryDimension'], measure = options['measures'][0];
        let tempValueMap = {};
        for(let dataObj of orgDataList){
            let geoCode = dataObj[dimension];
            if(!(geoCode in tempValueMap)){
                tempValueMap[geoCode] = {};
                tempValueMap[geoCode]['data'] = [+dataObj[measure]];
                tempValueMap[geoCode]['sum'] = +dataObj[measure];
            }else{
                tempValueMap[geoCode]['data'].push([+dataObj[measure]]);
                tempValueMap[geoCode]['sum'] += parseInt(+dataObj[measure]);
            }
            tempValueMap[geoCode]['mean'] = parseInt(tempValueMap[geoCode]['sum']/tempValueMap[geoCode]['data'].length);
        }

        let outputData = [];
        let aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'];
        for(let key in tempValueMap){
            let geoCode;
            if(key.length>2 && options.mapType==='us'){
                geoCode = utils.getUSStateCodeFromName(key);
            }else {
                geoCode = key;
            }
            // console.log(key, geoCode)
            outputData.push({
                'key' : geoCode,
                'value' : tempValueMap[key][aggregation],
                'keyAttr' : dimension
            });
        }
        return outputData;
    };

    /*
    * --------------------------
    * Input options:
    *   primaryDimension: categorical field to be used for the bars
    *   measures: one or more numerical fields that will be used for the values
    *   aggregation (optional): mean or sum, defaults to mean
    * --------------------------
    * Output format:
    * categories: [list of data categories]
    * series: [
    *   {
    *       name: seriesName,
    *       data: [list of values corresponding to each category]
    *   }
    * ]
    *
    * */
    let getDataForBarChart = function (orgDataList, options){
        let primaryCategories = [], finalDataSeries = [];
        let dimension = options['primaryDimension'],
            measures = options['measures'];

        let tempValueMap = {};

        for(let dataObj of orgDataList){
            let primaryCategory = dataObj[dimension];
            if(primaryCategories.indexOf(primaryCategory)===-1){
                primaryCategories.push(primaryCategory);
            }
            for(let measure of measures) {
                if(!(measure in tempValueMap)){
                    tempValueMap[measure] = {};
                }
                if(!(primaryCategory in tempValueMap[measure])){
                    tempValueMap[measure][primaryCategory] = {};
                    tempValueMap[measure][primaryCategory]['data'] = [+dataObj[measure]];
                    tempValueMap[measure][primaryCategory]['sum'] = parseInt(+dataObj[measure]);
                }else {
                    tempValueMap[measure][primaryCategory]['data'].push(+dataObj[measure]);
                    tempValueMap[measure][primaryCategory]['sum'] += parseInt(+dataObj[measure]);
                }
                tempValueMap[measure][primaryCategory]['mean'] =  parseInt(tempValueMap[measure][primaryCategory]['sum']/tempValueMap[measure][primaryCategory]['data'].length);
            }
        }

        for(let series in tempValueMap) {
            let seriesDataObj = {
                'name': series,
                'data': []
            };
            if(measures.length===1){
                seriesDataObj['dataSorting'] = {
                    'enabled': true,
                    'sortKey': 'y'
                };
            }
            let aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'];
            for (let category of primaryCategories) {
                let val = tempValueMap[series][category][aggregation];
                seriesDataObj['data'].push(val);
            }
            finalDataSeries.push(seriesDataObj);
        }
        console.log(primaryCategories)
        console.log(finalDataSeries)
        return {
            "categories" : primaryCategories,
            "series": finalDataSeries
        };
    };

    let getDataForGroupedBarChart = function (orgDataList, options){
        let primaryCategories = [], secondaryCategories = [], outputDataSeries = [];
        let primaryDimension = options['primaryDimension'],
            secondaryDimension = options['secondaryDimension'],
            measure = options['measures'][0];

        let tempValueMap = {};
        
        for(let dataObj of orgDataList){
            let primaryCategory = dataObj[primaryDimension],
                secondaryCategory = dataObj[secondaryDimension],
                measureVal = +dataObj[measure];

            if(primaryCategories.indexOf(primaryCategory)===-1){
                primaryCategories.push(primaryCategory);
            }
            if(secondaryCategories.indexOf(secondaryCategory)===-1){
                secondaryCategories.push(secondaryCategory);
            }

            if(!(primaryCategory in tempValueMap)){
                tempValueMap[primaryCategory] = {};
                tempValueMap[primaryCategory][secondaryCategory] = {
                    'data' : [],
                    'sum' : 0,
                    'mean' : 0
                };
            }
            if(!(secondaryCategory in tempValueMap[primaryCategory])){
                tempValueMap[primaryCategory][secondaryCategory] = {
                    'data' : [],
                    'sum' : 0,
                    'mean' : 0
                };
            }
            tempValueMap[primaryCategory][secondaryCategory]['data'].push(measureVal);
            tempValueMap[primaryCategory][secondaryCategory]['sum'] += parseInt(measureVal);
            tempValueMap[primaryCategory][secondaryCategory]['mean'] = parseInt(tempValueMap[primaryCategory][secondaryCategory]['sum']/tempValueMap[primaryCategory][secondaryCategory]['data'].length);
        }

        console.log(primaryCategories, secondaryCategories);
        for(let secondaryCategory of secondaryCategories){
            let seriesObj = {
                'name' : secondaryCategory,
                'data' : []
            };
            let aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'];
            for(let primaryCategory of primaryCategories){
                let val = tempValueMap[primaryCategory][secondaryCategory][aggregation];
                seriesObj['data'].push(val);
            }
            outputDataSeries.push(seriesObj);
        }

        //console.log("grouped data")
        //console.log(primaryCategories)
        //console.log(outputDataSeries)
        return {
            'categories' : primaryCategories,
            'series' : outputDataSeries
        };
    }

    let getDataForColumnChart = function (orgDataList, options){
        let primaryCategories = [], secondaryCategories = [], outputDataSeries = [];
        let primaryDimension = options['primaryDimension'],
            measure = options['measures'][0];
            sort = options['sort'];

        let tempValueMap = {};
        
        for(let dataObj of orgDataList){
            let primaryCategory = dataObj[primaryDimension],
                measureVal = +dataObj[measure];

            if(primaryCategories.indexOf(primaryCategory)===-1){
                primaryCategories.push(primaryCategory);
            }
            if(!(primaryCategory in tempValueMap)){
                tempValueMap[primaryCategory] = {
                    'data' : [],
                    'sum' : 0,
                    'mean' : 0
                };
            }
            tempValueMap[primaryCategory]['data'].push(measureVal);
            tempValueMap[primaryCategory]['sum'] += parseInt(measureVal);
            tempValueMap[primaryCategory]['mean'] = parseInt(tempValueMap[primaryCategory]['sum']/tempValueMap[primaryCategory]['data'].length);
        }

        console.log(primaryCategories);
       
        let seriesObj = {
                'name' : measure,
                'data' : []
        };
        let aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'];
        for(let primaryCategory of primaryCategories){
             let val = tempValueMap[primaryCategory][aggregation];
                seriesObj['data'].push(val);
        }
        
        if (sort) {
            //1) combine the arrays:
            var list = [];
            for (var j = 0; j < primaryCategories.length; j++) 
            list.push({'category': primaryCategories[j], 'data': seriesObj['data'][j]});
            list.sort(function(a, b) {
                return ((a.data > b.data) ? -1 : ((a.data == b.data) ? 0 : 1));
                //Sort could be modified to, for example, sort on the age 
                // if the name is the same.
            });
            for (var k = 0; k < list.length; k++) {
                primaryCategories[k] = list[k].category;
                seriesObj['data'][k] = list[k].data;
            }
        }
        outputDataSeries.push(seriesObj);

        //console.log("grouped data")
        //console.log(primaryCategories)
        //console.log(outputDataSeries)
        return {
            'categories' : primaryCategories,
            'series' : outputDataSeries
        };
    }

    
    let getDataForStackedBarChart = function (orgDataList, options){
        let measures = options['measures'];
        let primaryDimension = options['primaryDimension']
        let categories = []
        let series = [];
        for(let dataObj of orgDataList){
            categories.push(dataObj[primaryDimension])
        }
        for (let measure of measures) {
            //console.log(measure)
            let resultMap = {'name': measure}
            data = []
            for(let dataObj of orgDataList){
                data.push(+dataObj[measure])
            }
            console.log(data)
            resultMap['data'] = data
            //console.log(data)
            series.push(resultMap)
        }

        //console.log("Stacked and grouped data")
        //console.log(series)
        return {
            'categories' : categories,
            'series' : series
        };
    }

    let getDataForPieChart = function (orgDataList, options){
        let categories = [], finalDataSeries = [];
        let dimension = options['primaryDimension'],
            measure = options['measures'][0];

        let tempValueMap = {};

        for(let dataObj of orgDataList){
            let category = dataObj[dimension];
            if(category in tempValueMap){
                tempValueMap[category]['data'].push(+dataObj[measure]);
                tempValueMap[category]['sum'] += parseInt(+dataObj[measure]);
            }else {
                tempValueMap[category] = {};
                tempValueMap[category]['data'] = [+dataObj[measure]];
                tempValueMap[category]['sum'] = parseInt(+dataObj[measure]);
            }
            tempValueMap[category]['mean'] = parseInt(tempValueMap[category]['sum']/tempValueMap[category]['data'].length);
        }

        let outputData = [{
            'series': dimension,
            'data': []
        }]

        for(let category in tempValueMap) {
            let aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'];
            outputData[0]['data'].push({
                name: category,
                y: tempValueMap[category][aggregation]
            });
            categories.push(category);
        }

        return {
            'categories': categories,
            'series': outputData
        };
    };

    let getDataForSummaryView = function (orgDataList, options){
        let measure = options['measures'][0],
            aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'],
            dimension = options['primaryDimension'],
            category = options['category'] ;

        let summaryMap = {
            'data': [],
            'sum': 0,
            'mean': 0
        };

        //console.log(measure, aggregation, dimension, category);

        if(dimension===undefined){
            for(let dataObj of orgDataList){
                summaryMap['data'].push(+dataObj[measure]);
                summaryMap['sum'] += parseInt(+dataObj[measure]);
                summaryMap['mean'] = parseInt(summaryMap['sum']/summaryMap['data'].length);
            }
            category = 'all';
        }else {
            for(let dataObj of orgDataList){
                if(dataObj[dimension]===category){
                    summaryMap['data'].push(+dataObj[measure]);
                    summaryMap['sum'] += parseInt(+dataObj[measure]);
                    summaryMap['mean'] = parseInt(summaryMap['sum']/summaryMap['data'].length);
                }
            }
        }

        return {
            'category': category,
            'summaryVal': summaryMap[aggregation]
        };

    };



    let getDataForImageView = function (orgDataList, options){
        let measure = options['measures'][0],
            dimension = options['primaryDimension'],
            category = options['category'] ;

        let summaryMap = {
            'data': [],
        };
        if (category===undefined) category = orgDataList[0][dimension]
        //console.log("looking for" + category)

        if(dimension===undefined){
            for(let dataObj of orgDataList){
                summaryMap['data'].push(dataObj[measure]);
            }
        }else {
            for(let dataObj of orgDataList){
                if (dataObj[dimension]===category) {
                    //console.log("found")
                    summaryMap['data'].push(dataObj[measure]);
                }
            }
        }
        // console.log("data for" + dimension + ":"+category)
        // console.log(summaryMap)
        return {
            'category': category,
            'summaryVal': summaryMap['data'][0]
        };

    };


    let getDataForListView = function (orgDataList, options){
        let dimension = options['primaryDimension'],
            category = options['category'] ;

        let summaryMap = {
            'data': [],
        };

        if (category===undefined) category = orgDataList[0][dimension]
        //console.log("looking for" + category)

        //console.log(options)
        if(dimension===undefined){
            for(let dataObj of orgDataList){
                measures = {}
                for(let id in options['measures']){
                    measure = options['measures'][id]
                    measures[measure]=dataObj[measure];
                }
                summaryMap['data'].push(measures);
            }
        }else {
            for(let dataObj of orgDataList){
                if (dataObj[dimension]===category) {
                    //console.log("found")
                    measures = {}
                    for(let id in options['measures']){
                        measure = options['measures'][id]
                        measures[measure]=dataObj[measure];
                    }
                    summaryMap['data'].push(measures);
                }
            }
        }
        //console.log("data for" + dimension + ":"+category)
        //console.log(summaryMap)
        return {
            'category': category,
            'summaryVal': summaryMap['data'][0]
        };

    };

    /*
    * --------------------------
    * Input options:
    *   primaryDimension: categorical field to be used for the bars
    *   measures: one or two numerical fields that will be used for the values
    *   secondaryDimension (optional): for cases when a single measure needs to broken down by a second dimension
    *   aggregation (optional): mean or sum, defaults to mean
    * --------------------------
    * Output format:
    * categories: [list of data categories]
    * series: [
    *   {
    *       name: seriesName,
    *       data: [list of values corresponding to each category]
    *   }
    * ]
    * NOTE: the value of the first series is returned as a negative array to enable stacking. This needs to be fixed in the descriptions/tooltips.
    * */
    let getDataForDivergingBarChart = function (orgDataList, options){
        let primaryCategories = [], finalDataSeries = [];
        let dimension = options['primaryDimension'],
            measures = options['measures'];

        let tempValueMap = {};

        if(options['secondaryDimension']===undefined){
            for(let dataObj of orgDataList){
                let primaryCategory = dataObj[dimension];
                if(primaryCategories.indexOf(primaryCategory)===-1){
                    primaryCategories.push(primaryCategory);
                }
                for(let measure of measures) {
                    if(!(measure in tempValueMap)){
                        tempValueMap[measure] = {};
                    }
                    if(!(primaryCategory in tempValueMap[measure])){
                        tempValueMap[measure][primaryCategory] = {};
                        tempValueMap[measure][primaryCategory]['data'] = [+dataObj[measure]];
                        tempValueMap[measure][primaryCategory]['sum'] = parseInt(+dataObj[measure]);
                    }else {
                        tempValueMap[measure][primaryCategory]['data'].push(+dataObj[measure]);
                        tempValueMap[measure][primaryCategory]['sum'] += parseInt(+dataObj[measure]);
                    }
                    tempValueMap[measure][primaryCategory]['mean'] =  parseInt(tempValueMap[measure][primaryCategory]['sum']/tempValueMap[measure][primaryCategory]['data'].length);
                }
            }
        }else {
            let secondaryCategories = [];
            for(let dataObj of orgDataList){
                let secondaryCategory = dataObj[options['secondaryDimension']];
                if(secondaryCategories.indexOf(secondaryCategory)===-1){
                    secondaryCategories.push(secondaryCategory);
                }
            }
        }

        let seriesIdx = 0;
        for(let series in tempValueMap) {
            let seriesDataObj = {
                'name': series,
                'data': []
            };
            let aggregation = options['aggregation'] === undefined ? 'mean' : options['aggregation'];
            for (let category of primaryCategories) {
                let val = tempValueMap[series][category][aggregation];
                if(seriesIdx===0){
                    val *= -1; // highcharts requirement to have negative values for diverging behavior
                }
                seriesDataObj['data'].push(val);
            }
            finalDataSeries.push(seriesDataObj);
            seriesIdx += 1;
        }

        return {
            "categories" : primaryCategories,
            "series": finalDataSeries
        };
    };
})();