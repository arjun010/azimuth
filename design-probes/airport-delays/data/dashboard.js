var dashboardSpec = {
    'blocks' : {
        'delays_airlines':{
            'id' : 'delays_airlines',
            'type' : 'chart',
            'subType' : 'column',
            'sRow' : 0,
            'sCol' : 0,
            'rows' : 5,
            'cols' : 12,
            'params' : {
                'title': 'Departure delays by Airline',
                'primaryDimension':'Airline',
                'aggregation':'sum',
                'sort' : true,
                'measures':['Departure Delay']
            },
            'navMap' : {
                'w' : '',
                'a' : '',
                's' : 'delays_weather',
                'd' : ''
            }
        },
        'delays_weather':{
            'id' : 'delays_weather',
            'type' : 'chart',
            'subType' : 'column',
            'sRow' : 1,
            'sCol' : 0,
            'rows' : 5,
            'cols' : 12,
            'params' : {
                'title': 'Weather Delays by Airline',
                'primaryDimension':'Airline',
                'aggregation':'sum',
                'measures':['Weather Delay'],
                'sort' : true,
            },
            'navMap' : {
                'w' : 'delays_airlines',
                'a' : '',
                's' : '',
                'd' : 'delays_month'
            }
        },
        'delays_month':{
            'id' : 'delays_month',
            'type' : 'chart',
            'subType' : 'line',
            'sRow' : 2,
            'sCol' : 0,
            'rows' : 5,
            'cols' : 12,
            'params' : {
                'title': 'Weather delays by month',
                'primaryDimension':'Month',
                'aggregation':'sum',
                'measures':['Weather Delay']
            },
            'navMap' : {
                'w' : 'delays_weather',
                'a' : '',
                's' : '',
                'd' : ''
            }
        },
    },
    'connections' : {
    }
};