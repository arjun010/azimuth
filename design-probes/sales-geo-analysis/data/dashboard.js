var dashboardSpec = {
    'blocks' : {
        'block_1':{
            'id' : 'block_1',
            'type' : 'chart',
            'subType' : 'bar',
            'sRow' : 0,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 12,
            'params' : {
                'primaryDimension':'Sub-Category',
                'measures': ['Profit']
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
            'subType' : 'map_choropleth',
            'sRow' : 4,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 6,
            'params' : {
                'primaryDimension':'State',
                'measures': ['Profit'],
                'mapType':'us'
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : '',
                's' : 'block_4',
                'd' : 'block_3'
            }
        },
        'block_3':{
            'id' : 'block_3',
            'type' : 'chart',
            'subType' : 'scatter',
            'sRow' : 4,
            'sCol' : 0,
            'rows' : 4,
            'cols' : 6,
            'params' : {
                'labelAttr': 'Order ID',
                'measures': ['Profit','Sales']
            },
            'navMap' : {
                'w' : 'block_1',
                'a' : 'block_2',
                's' : 'block_5',
                'd' : ''
            }
        },
        'block_4':{
            'id' : 'block_4',
            'type' : 'widget',
            'subType' : 'multi_select',
            'sRow' : 8,
            'sCol' : 0,
            'rows' : 2,
            'cols' : 6,
            'params' : {
                'dimension': 'Region'
            },
            'navMap' : {
                'w' : 'block_2',
                'a' : '',
                's' : '',
                'd' : 'block_5'
            }
        },
        'block_5':{
            'id' : 'block_5',
            'type' : 'widget',
            'subType' : 'multi_select',
            'sRow' : 8,
            'sCol' : 0,
            'rows' : 2,
            'cols' : 6,
            'params' : {
                'dimension': 'State'
            },
            'navMap' : {
                'w' : 'block_3',
                'a' : 'block_4',
                's' : '',
                'd' : ''
            }
        }
    },
    'connections' : {
        'block_1' : ['block_2','block_3'],
        'block_2' : ['block_1','block_3'],
        'block_4' : ['block_1','block_2','block_3']
    }
};