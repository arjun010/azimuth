(function (){
    statsUtils = {};

    statsUtils.getChartStatsMap = function (chartData, chartType){
        if(chartType==='bar'){
            return getStatsForBarChart(chartData);
        }else if(chartType==='pie'){
            return getStatsForPieChart(chartData);
        }else if(chartType==='map_choropleth'){
            return getStatsForMap(chartData);
        }else if(chartType==='scatter'){
            return getStatsForScatter(chartData);
        }
    };

    let getStatsForBarChart = function (chartData){
        let transformedData = getStatsDataForSingleBarChart(chartData),
            statsMap = {};
        console.log("Data for stats computation:", transformedData);

        statsMap['minVal'] = transformedData['data'][0]['val'];
        statsMap['maxVal'] = transformedData['data'].at(-1)['val'];
        statsMap['minLabel'] = transformedData['data'][0]['label'];
        statsMap['maxLabel'] = transformedData['data'].at(-1)['label'];
        statsMap['count'] = transformedData['labels'].length;
        statsMap['sum'] = statsUtils.getSum(transformedData['values']);
        statsMap['mean'] = statsUtils.getMean(transformedData['values']);
        statsMap['stdDev'] = statsUtils.getStdDev(transformedData['values']);
        statsMap['cv'] = statsUtils.getCV(transformedData['values']);

        console.log("statsMap", statsMap);
        return statsMap;
    };

    let getStatsForPieChart = function (chartData){
        let transformedData = getStatsDataForPieChart(chartData),
            statsMap = {};

        statsMap['minVal'] = transformedData['data'][0]['val'];
        statsMap['maxVal'] = transformedData['data'].at(-1)['val'];
        statsMap['minLabel'] = transformedData['data'][0]['label'];
        statsMap['maxLabel'] = transformedData['data'].at(-1)['label'];
        statsMap['count'] = transformedData['labels'].length;
        statsMap['sum'] = statsUtils.getSum(transformedData['values']);
        statsMap['mean'] = statsUtils.getMean(transformedData['values']);
        statsMap['stdDev'] = statsUtils.getStdDev(transformedData['values']);
        statsMap['cv'] = statsUtils.getCV(transformedData['values']);

        console.log("statsMap", statsMap);
        return statsMap;
    };

    let getStatsForMap = function (chartData) {
        let transformedData = getStatsDataForMap(chartData),
            statsMap = {};
        console.log("Data for stats computation:", transformedData);

        statsMap['minVal'] = transformedData['data'][0]['val'];
        statsMap['maxVal'] = transformedData['data'].at(-1)['val'];
        statsMap['minLabel'] = transformedData['data'][0]['label'];
        statsMap['maxLabel'] = transformedData['data'].at(-1)['label'];
        statsMap['count'] = transformedData['labels'].length;
        statsMap['sum'] = statsUtils.getSum(transformedData['values']);
        statsMap['mean'] = statsUtils.getMean(transformedData['values']);
        statsMap['stdDev'] = statsUtils.getStdDev(transformedData['values']);
        statsMap['cv'] = statsUtils.getCV(transformedData['values']);

        console.log("statsMap", statsMap);
        return statsMap;
    };

    let getStatsForScatter = function (chartData){
        let transformedData = getStatsDataForScatter(chartData),
            statsMap = {};

        console.log("Data for stats computation:", transformedData);
        statsMap['count'] = transformedData['labels'].length;

        let xVals = [], yVals = [];
        for(let valObj of transformedData['data']){
            xVals.push(valObj['x']);
            yVals.push(valObj['y']);
        }
        console.log(xVals, yVals);
        statsMap['correlation'] = statsUtils.getPearsonsCoefficient(xVals,yVals);

        console.log("statsMap", statsMap);
        return statsMap;
    };

    let getStatsDataForPieChart = function (chartData){
        let transformedData = {
            'labels': [],
            'values': [],
            'data': []
        };

        transformedData['labels'] = chartData['categories'];
        for(let valObj of chartData['series'][0]['data']){
            transformedData.values.push(valObj['y']);
            transformedData.data.push({'label': valObj['name'], 'val': valObj['y']});
        }
        // console.log(transformedData['data']);
        utils.sortObj(transformedData['data'],'val','a');

        return transformedData;
    };

    let getStatsDataForSingleBarChart = function (chartData){
        let transformedData = {
            'labels': [],
            'values': [],
            'data': []
        };

        if(chartData['series'].length===1){ // to double check that the data is being extracted for a single bar chart
            transformedData['labels'] = chartData['categories'];
            for(let valObj of chartData['series'][0]['data']){
                transformedData.values.push(valObj['y']);
                let categoryIdx = valObj['x'], category = chartData['categories'][categoryIdx];
                transformedData.data.push({'label': category, 'val': valObj['y']});
            }
            // console.log(transformedData['data']);
            // transformedData['data'].sort((a, b) => (a.val > b.val) ? 1 : -1) // sort in ascending order
            utils.sortObj(transformedData['data'],'val','a');
        }

        return transformedData;
    };

    let getStatsDataForMap = function (chartData){
        let transformedData = {
            'labels': [],
            'values': [],
            'data': []
        };

        for(let valObj of chartData){
            let state = utils.getUSStateNameFromCode(valObj['key']);
            transformedData['labels'].push(state);

            transformedData['values'].push(valObj['value']);
            transformedData['data'].push({'label':state, 'val':valObj['value']});
        }
        utils.sortObj(transformedData['data'],'val','a');

        return transformedData;
    }

    let getStatsDataForScatter = function (chartData){
        let transformedData = {
            'labels': [],
            'values': [],
            'data': []
        };

        if(chartData.length===1) { // to double check that the data is being extracted for a single series scatterplot
            for(let valObj of chartData[0]['data']){
                transformedData['labels'].push(valObj['label']);
                transformedData['values'].push([valObj['x'],valObj['y']]);
                transformedData['data'].push(valObj);
            }
        }

        return transformedData;
    };

    statsUtils.getSum = function (a) {
        return a.reduce((acc, val) => acc + val);
    };

    statsUtils.getMean = function (a) {
        return statsUtils.getSum(a) / a.length;
    };

    statsUtils.getStdDev = function (arr) {
        const arr_mean = statsUtils.getMean(arr);
        const r = function (acc, val) {
            return acc + (val - arr_mean) * (val - arr_mean);
        };
        return Math.sqrt(arr.reduce(r, 0.0) / arr.length);
    };

    statsUtils.getCV = function (arr){
        return statsUtils.getStdDev(arr)/statsUtils.getMean(arr);
    };

    statsUtils.getNormalizedScore = function (arr){
        return (statsUtils.getCV(arr) - statsUtils.getMean(arr))/statsUtils.getStdDev(arr);
    };

    statsUtils.getPearsonsCoefficient = function(x, y){
        let sumX = 0,
            sumY = 0,
            sumXY = 0,
            sumX2 = 0,
            sumY2 = 0;
        const minLength = x.length = y.length = Math.min(x.length, y.length),
            reduce = (xi, idx) => {
                const yi = y[idx];
                sumX += xi;
                sumY += yi;
                sumXY += xi * yi;
                sumX2 += xi * xi;
                sumY2 += yi * yi;
            };
        x.forEach(reduce);
        return (minLength * sumXY - sumX * sumY) / Math.sqrt((minLength * sumX2 - sumX * sumX) * (minLength * sumY2 - sumY * sumY));
    };
})();