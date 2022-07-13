var dashboardSpec = {
    'blocks' : {
        'block_2':{
            'id' : 'block_2',
            'type' : 'chart',
            'subType' : 'data_summary',
            'sRow' : 1,
            'sCol' : 0,
            'rows' : 2,
            'cols' : 4,
            'params' : {
                'measures': ['Tuition Cost']
            },
            'navMap' : {
                'w' : '',
                'a' : '',
                's' : 'block_1',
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
                'measures': ['Total price for out-of-state students']
            },
            'navMap' : {
                'w' : '',
                'a' : 'block_2',
                's' : 'block_1',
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
                'measures': ['Undergraduate Enrollment']
            },
            'navMap' : {
                'w' : '',
                'a' : 'block_3',
                's' : 'block_1',
                'd' : ''
            }
        },
        'block_1':{
            'id' : 'block_1',
            'type' : 'chart',
            'subType' : 'map_choropleth',
            'sRow' : 4,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 12,
            'params' : {
                'primaryDimension':'State',
                'measures': ['Count'],
                'mapType':'us',
                'aggregation':'sum'
            },
            'navMap' : {
                'w' : '',
                'a' : '',
                's' : '',
                'd' : ''
            }
        },
        'block_5':{
            'id' : 'block_5',
            'type' : 'chart',
            'subType' : 'bar',
            'sRow' : 0,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 6,
            'params' : {
                'primaryDimension':'School',
                'measures': ['Percent enrolled vs admitted'],
                'topN': 10
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : '',
                's' : '',
                'd' : 'block_6'
            }
        },
        'block_6':{
            'id' : 'block_6',
            'type' : 'chart',
            'subType' : 'bar_grouped',
            'sRow' : 0,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 6,
            'params' : {
                'primaryDimension':'College Type',
                'measures': ['Total Student Enrollment'],
                'secondaryDimension':'Type of Institution'
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : 'block_5',
                's' : '',
                'd' : ''
            }
        }
    },
    'connections' : {
        'block_1': ['block_2','block_3','block_4','block_5','block_6'],
        'block_5': ['block_2','block_3','block_4','block_1','block_6'],
        'block_6': ['block_2','block_3','block_4','block_1','block_5']
    }
};