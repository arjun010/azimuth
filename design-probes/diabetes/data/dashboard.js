var dashboardSpec = {
    'blocks' : {
        'block_1':{
            'id' : 'block_1',
            'type' : 'text',
            'subType' : 'dash_title',
            'sRow' : 0,
            'sCol' : 0,
            'rows' : 1,
            'cols' : 12,
            'params' : {
                'html' : "<h1>Diabetes Rates in the US - 2018</h1>"
            },
            'navMap' : {
                'w' : '',
                'a' : '',
                's' : 'block_2',
                'd' : ''
            }
        },
        'block_2':{
            'id' : 'block_2',
            'type' : 'chart',
            'subType' : 'data_summary',
            'sRow' : 1,
            'sCol' : 0,
            'rows' : 2,
            'cols' : 4,
            'params' : {
                'measures': ['Population']
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : '',
                's' : '',
                'd' : 'block_3'
            }
        },
        'block_3':{
            'id' : 'block_3',
            'type' : 'chart',
            'subType' : 'data_summary',
            'sRow' : 1,
            'sCol' : 4,
            'rows' : 2,
            'cols' : 4,
            'params' : {
                'measures': ['Total Number of Diabetic Patients']
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : 'block_2',
                's' : 'block_5',
                'd' : 'block_4'
            }
        },
        'block_4':{
            'id' : 'block_4',
            'type' : 'chart',
            'subType' : 'data_summary',
            'sRow' : 1,
            'sCol' : 8,
            'rows' : 2,
            'cols' : 4,
            'params' : {
                'measures': ['Percentage of Diabetic Patients']
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : 'block_3',
                's' : 'block_5',
                'd' : ''
            }
        },
        'block_5':{
            'id' : 'block_5',
            'type' : 'chart',
            'subType' : 'map_choropleth',
            'sRow' : 3,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 12,
            'params' : {
                'title': '',
                'primaryDimension': 'State',
                'measures': ['Total Number of Diabetic Patients'],
                'mapType':'us'
            },
            'navMap' : {
                'w' : 'block_4',
                'a' : '',
                's' : 'block_6',
                'd' : ''
            }
        },
        'block_6':{
            'id' : 'block_6',
            'type' : 'chart',
            'subType' : 'bar',
            'sRow' : 4,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 12,
            'params' : {
                'title': 'Rates by Gender in each State',
                'primaryDimension':'State',
                'measures':['Female Diabetic Patients','Male Diabetic Patients']
            },
            'navMap' : {
                'w' : 'block_5',
                'a' : '',
                's' : '',
                'd' : ''
            }
        }
    },
    'connections' : {
        'block_5' : ['block_2','block_3','block_4','block_6'],
        'block_6' : ['block_2','block_3','block_4','block_5']
    }
};