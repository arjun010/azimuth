(function (){
    utils = {};

    /*
    * Returns a subset of the original data array based on values passed in the filerMap
    * Input:
    *   filterMap: {
    *       attr: [val1, val2] // values to keep
    *   }
    *
    * NOTE: only implementing to support categorical filters for now
    * */
    utils.getFilteredData = function (originalData, filterMap){
        console.log(originalData,filterMap)
        let orgData = utils.clone(originalData), filteredData = [];
        for(let dataObj of orgData){
            let meetsFilteringCriteria = true;
            for(let attr in filterMap){
                let filterVals = filterMap[attr];
                let dataObjVal = dataObj[attr];
                // if(attr==='State'){
                //     let additionalFilterVals = [];
                    // for(let geoVal of filterVals){
                        // geoVal = utils.getUSStateNameFromCode(geoVal);
                        // if(geoVal.length===2){ // if it's a state code
                        //     let stateName = utils.getUSStateNameFromCode(geoVal);
                        //     if(filterVals.indexOf(stateName)===-1){
                        //         filterVals.push(stateName);
                        //     }
                        // }
                    // }
                // }
                // console.log(filterVals, dataObjVal);
                if(filterVals.indexOf(dataObjVal)===-1){
                    meetsFilteringCriteria = false;
                    break;
                }
            }
            if(meetsFilteringCriteria){
                filteredData.push(dataObj);
            }
        }

        return filteredData;
    };

    utils.clone = function (obj) {
        // Handle the 3 simple types, and null or undefined
        if (null == obj || "object" != typeof obj) return obj;

        // Handle Date
        if (obj instanceof Date) {
            let copy = new Date();
            copy.setTime(obj.getTime());
            return copy;
        }

        // Handle Array
        if (obj instanceof Array) {
            let copy = [];
            for (let i = 0, len = obj.length; i < len; i++) {
                copy[i] = utils.clone(obj[i]);
            }
            return copy;
        }

        // Handle Object
        if (obj instanceof Object) {
            let copy = {};
            for (let attr in obj) {
                if (obj.hasOwnProperty(attr)) copy[attr] = utils.clone(obj[attr]);
            }
            return copy;
        }

        throw new Error("Unable to copy obj! Its type isn't supported.");
    };

    utils.getUSStateNameFromCode = function (stateCode){
        let stateCodeMap = {
            "AL": "Alabama",
            "AK": "Alaska",
            "AZ": "Arizona",
            "AR": "Arkansas",
            "CA": "California",
            "CO": "Colorado",
            "CT": "Connecticut",
            "DE": "Delaware",
            "FL": "Florida",
            "GA": "Georgia",
            "HI": "Hawaii",
            "ID": "Idaho",
            "IL": "Illinois",
            "IN": "Indiana",
            "IA": "Iowa",
            "KS": "Kansas",
            "KY": "Kentucky",
            "LA": "Louisiana",
            "ME": "Maine",
            "MD": "Maryland",
            "MA": "Massachusetts",
            "MI": "Michigan",
            "MN": "Minnesota",
            "MS": "Mississippi",
            "MO": "Missouri",
            "MT": "Montana",
            "NE": "Nebraska",
            "NV": "Nevada",
            "NH": "New Hampshire",
            "NJ": "New Jersey",
            "NM": "New Mexico",
            "NY": "New York",
            "NC": "North Carolina",
            "ND": "North Dakota",
            "OH": "Ohio",
            "OK": "Oklahoma",
            "OR": "Oregon",
            "PA": "Pennsylvania",
            "RI": "Rhode Island",
            "SC": "South Carolina",
            "SD": "South Dakota",
            "TN": "Tennessee",
            "TX": "Texas",
            "UT": "Utah",
            "VT": "Vermont",
            "VA": "Virginia",
            "WA": "Washington",
            "WV": "West Virginia",
            "WI": "Wisconsin",
            "WY": "Wyoming"
        };

        if(stateCode in stateCodeMap){
            return stateCodeMap[stateCode];
        }else {
            return 'missing';
        }
    }

    utils.getUSStateCodeFromName = function (stateName){
        let stateCodeMap = {
            "AL": "Alabama",
            "AK": "Alaska",
            "AZ": "Arizona",
            "AR": "Arkansas",
            "CA": "California",
            "CO": "Colorado",
            "CT": "Connecticut",
            "DE": "Delaware",
            "FL": "Florida",
            "GA": "Georgia",
            "HI": "Hawaii",
            "ID": "Idaho",
            "IL": "Illinois",
            "IN": "Indiana",
            "IA": "Iowa",
            "KS": "Kansas",
            "KY": "Kentucky",
            "LA": "Louisiana",
            "ME": "Maine",
            "MD": "Maryland",
            "MA": "Massachusetts",
            "MI": "Michigan",
            "MN": "Minnesota",
            "MS": "Mississippi",
            "MO": "Missouri",
            "MT": "Montana",
            "NE": "Nebraska",
            "NV": "Nevada",
            "NH": "New Hampshire",
            "NJ": "New Jersey",
            "NM": "New Mexico",
            "NY": "New York",
            "NC": "North Carolina",
            "ND": "North Dakota",
            "OH": "Ohio",
            "OK": "Oklahoma",
            "OR": "Oregon",
            "PA": "Pennsylvania",
            "RI": "Rhode Island",
            "SC": "South Carolina",
            "SD": "South Dakota",
            "TN": "Tennessee",
            "TX": "Texas",
            "UT": "Utah",
            "VT": "Vermont",
            "VA": "Virginia",
            "WA": "Washington",
            "WV": "West Virginia",
            "WI": "Wisconsin",
            "WY": "Wyoming"
        };

        for(let code in stateCodeMap){
            let state = stateCodeMap[code].toLowerCase();
            if(stateName.toLowerCase() === state){
                return code;
            }
        }

        return 'missing';
    }


    utils.sortObj = function(list, key,order) {
        order = typeof order !== 'undefined' ? order : 'a';
        if(order==="ASCENDING"){
            order = 'a';
        }
        if(order==="DESCENDING"){
            order = 'd';
        }
        function compare(a, b) {
            a = a[key];
            b = b[key];
            var type = (typeof(a) === 'string' || typeof(b) === 'string') ? 'string' : 'number';
            var result;
            if (type === 'string'){
                if(key=='startDate' || key=='endDate'){
                    a = new Date(a).getTime();
                    b = new Date(b).getTime();
                    if(order=='a'){
                        result = a - b;
                    }else if(order=='d'){
                        result = b - a;
                    }
                    //if(order=='a'){
                    //    result = a < b;
                    //}else if(order=='d'){
                    //    result = a > b;
                    //}
                }else{
                    if(order=='a'){
                        result = a.localeCompare(b);
                    }else if(order=='d'){
                        result = b.localeCompare(a);
                    }
                }
            } else {
                a = isNaN(a) ? 0 : a;
                b = isNaN(b) ? 0 : b;
                if(order==='a'){
                    result = a - b;
                }else if(order==='d'){
                    result = b - a;
                }
            }
            return result;
        }
        return list.sort(compare);
    };

    utils.updateBlockStats = function (blockId, activeStatsMap){
        let blockObj = dashboardSpec['blocks'][blockId];
        if(!('activeStatsMap' in blockObj)){
            blockObj['activeStatsMap'] = null;
        }
        if(blockObj['activeStatsMap']===null){
            blockObj['activeStatsMap'] = activeStatsMap;
            blockObj['previousStatsMap'] = null;
        }else {
            blockObj['previousStatsMap'] = utils.clone(blockObj['activeStatsMap']);
            blockObj['activeStatsMap'] = activeStatsMap;
        }
        blockObj['diffMap'] = {};
        populateDiffMap(blockObj);
    };

    function populateDiffMap(blockObj){
        let chartType = blockObj['subType'],
            activeStatsMap = blockObj['activeStatsMap'],
            previousStatsMap = blockObj['previousStatsMap'],
            diffMap = blockObj['diffMap'];
        if(blockObj['activeStatsMap']!==null && blockObj['previousStatsMap']!==null){
            if(['bar','pie','map_choropleth'].indexOf(chartType)!==-1){
                diffMap['countDiff'] = activeStatsMap['count'] - previousStatsMap['count'];
                diffMap['meanDiff'] = activeStatsMap['mean'] - previousStatsMap['mean'];
                diffMap['cvDiff'] = activeStatsMap['cv'] - previousStatsMap['cv'];
                diffMap['minLabelChanged'] = false;
                diffMap['maxLabelChanged'] = false;
                if(activeStatsMap['maxLabel']!==previousStatsMap['maxLabel']){
                    diffMap['maxLabelChanged'] = true;
                }
                if(activeStatsMap['minLabel']!==previousStatsMap['minLabel']){
                    diffMap['minLabelChanged'] = true;
                }
            }else if(chartType==='scatter'){
                diffMap['countDiff'] = activeStatsMap['count'] - previousStatsMap['count'];
                diffMap['correlationDiff'] = activeStatsMap['correlation'] - previousStatsMap['correlation'];
            }
        }else {
            diffMap = null;
        }
    }
})();