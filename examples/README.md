# Azimuth examples

Each example has an `index.html` with the mount elements and a `main.js` with the API calls. The `dashboard.json` describes the components and interactions. The `data.csv` contains the input rows. Examples with maps also include `maps.json`.

From the project root, run `npm ci`, `npm run build`, and `python3 -m http.server 8000`, then choose an example from the [local index](http://localhost:8000/examples/). The examples load the same files in `dist/` that you can use on your own site.

## Start with these examples

| Example | What to look at |
| --- | --- |
| [Flight Delays](flight-delays/main.js) | The smallest starting point for a full dashboard. The spec explicitly declares Month, Cancellation Reason, and Origin Airport widgets. Their interactions filter the charts and KPI. |
| [Colleges](colleges/main.js) | Chart selections and generated filter widgets. Select **Private**, replace it with **Public**, then switch to **Comparison** to hear or read the change from the previous selection. The overview links jump to the named charts and KPIs. |
| [COVID-19](covid/main.js) and [Vega-Lite](vega-lite/main.js) | Two versions of the same dashboard. The first uses Azimuth to render the scatterplot, linked bars, and date filter. The second lets Vega-Lite render the charts and brush while Azimuth generates their description. |

The other dashboards illustrate a state map and demographic breakdowns ([American Community Survey](acs/main.js)), stacked series and histograms ([Olympic Medal Winners](olympics/main.js)), or different combinations of regional filters, maps, and metrics ([504 data](504/main.js), [Diabetes](diabetes/main.js), [Regional Sales](sales-geo-analysis/main.js), and [Sales Summary](superstore/main.js)). Figures 1 and 3 of the paper are the visual references for ACS, Colleges, and Flight Delays.

## Dashboard spec reference

The following spec expects two data fields, `Region` and `Sales`. The KPI and bar chart share one row. The KPI starts in column 1 and takes four columns. The bar chart starts in column 5 and takes the remaining eight. The bar chart shows up to five regions with the highest total sales. Clicking a bar filters the KPI. Azimuth also creates a Region widget. The widget can filter both the KPI and the source chart.

```json
{
  "title": "Regional Sales",
  "components": [
    {
      "id": "total-sales",
      "type": "KPI",
      "title": "Total Sales",
      "startRow": 1,
      "startCol": 1,
      "columns": 4,
      "params": { "value": { "field": "Sales", "aggregate": "sum" } }
    },
    {
      "id": "sales-by-region",
      "type": "chart",
      "title": "Sales by Region",
      "startRow": 1,
      "startCol": 5,
      "columns": 8,
      "params": {
        "chartType": "bar",
        "x": { "field": "Sales", "aggregate": "sum" },
        "y": { "field": "Region" },
        "sort": "descending",
        "topN": 5
      }
    }
  ],
  "interactions": [
    { "source": "sales-by-region", "fields": ["Region"], "targets": ["total-sales"] }
  ]
}
```

Azimuth validates the public spec, including component properties, channel settings, transforms, and interactions. Unexpected properties cause an error identifying their location in the spec.

### Components and layout

Each chart, KPI, or text block has a `title` and can span `columns` out of a 12-column grid. The default is 12. `rows` gives the vertical span in 80-pixel units, with a default of four. Explicit filter widgets appear together above the canvas in their relative array order. Their specs use `id`, `type`, and `params`.

- **Explicit placement.** Set both `startRow` and `startCol` on the component. Both start at 1. Reordering explicitly positioned blocks in the array leaves their grid positions unchanged. A block starting in column 5 with `columns: 8` fills columns 5 through 12. A block that extends past column 12 or shares cells with another explicitly positioned block causes `init` to report an error. Blocks can share an edge.
- **Auto-placement.** Leave both coordinates out. Azimuth processes automatic blocks in array order. If every block is automatic, it fills each row from left to right and starts a new row when the next block will not fit. In a mixed layout, it reserves all explicit positions first, then finds the first space that fits each automatic block, scanning from top to bottom and left to right.
- **Reading order.** The canvas and generated layout summary follow the resolved positions. On narrow screens, the blocks stack in that same order.

| `type` | Fields in `params` |
| --- | --- |
| `chart` | `chartType` and the channels for that chart type. |
| `KPI` | `value` with a `field` and an optional `aggregate`. |
| `widget` | `field` or `fields`, and `widgetType`. Use `singleSelect` for one choice or `multiSelect` (the default) for multiple choices. |
| `text` | `text` for the body. |

### Chart channels

Each channel identifies a data column with `field`. Set `x.title` or `y.title` to label an axis.

| `chartType` | Channels and options |
| --- | --- |
| `bar` | Use `x` and `y`. Mark the numeric channel with `aggregate` or `type: "quantitative"`. Put it on `x` for horizontal bars or `y` for vertical bars. With `color` for series, use `arrangement: "stacked"` or the default `"grouped"`. |
| `line` | Use `x` for categories or dates and `y` for values. Add `color` for multiple lines. Use `x.type: "temporal"` for dates. |
| `scatter` | Use `x` and `y` for the two coordinates. Each row is one point. Add `color` to split points into series or `labelField` to name points. Use `type: "temporal"` on a date channel. Azimuth uses the date as the point label unless `labelField` is specified. |
| `histogram` | Use `x` for observations and optionally `x.bin.count` for the number of bins. Set `y.title` to label the count axis. |
| `pie` | Use `color` for slice categories and `angle` for slice values. |
| `map` | Use `region` for geographic IDs and `color` for numeric values. `map` selects a geography supplied to `init` and defaults to `"us"`. |

Numeric channels that aggregate rows accept `aggregate: "sum"` (the default) or `"mean"`. Both use the source values at full precision and skip blanks and nonnumeric values. For bar and line charts with series, `color.order` can list the series names in display order and `color.palette` can map series names to colors.

When each series is stored in its own column, use a `fold` transform. For example, the [Diabetes spec](diabetes/dashboard.json) uses `transform: [{ fold: ["Female Diabetic Patients", "Male Diabetic Patients"], as: ["Gender", "Patients by Gender"] }]`. For that chart, `color.field` names `"Gender"` and the quantitative axis names `"Patients by Gender"`. The rest of the dashboard still filters the original rows. The [ACS spec](acs/dashboard.json) uses the same pattern for pie slices, with `angle.field` as the value channel.

### Sorting and limiting categories

Set `sort` and `topN` in the chart's `params`, alongside the channels and chart type.

- `sort: "ascending"` ranks categories from lowest to highest aggregated value. `sort: "descending"` ranks from highest to lowest.
- `topN` is a positive integer that keeps up to N categories after aggregation and sorting. Omit it to retain all categories.
- With no `sort`, categories follow their input order. Line charts default to ordering their x-axis categories or dates.

For bars, the quantitative axis determines the value used for sorting, regardless of orientation. Grouped and stacked bars rank each category by the sum of its aggregated series values. Lines use `y`, pie charts use `angle`, and maps use `color`. Filtering recomputes the rankings from the matching rows.

For example, `sort: "descending", topN: 10` shows at most ten categories with the highest values. `sort: "ascending", topN: 10` shows at most ten with the lowest values, as in the [Colleges admission-rate chart](colleges/dashboard.json). Data Facts and change descriptions use the retained categories. Ascending order reports the lowest value, while descending or unspecified order reports the highest. Grouped-bar facts report an extreme for each series.

Histogram bins and scatter points follow their chart-specific order. Scatterplot facts use the same minimum/maximum convention on the y-value.

### Interactions and generated descriptions

An interaction’s `source` is a chart or widget ID. `targets` is an array of chart or KPI IDs, or `"*"` for every other chart and KPI.

For chart interactions, Azimuth infers the categorical fields represented by a selected mark. For instance, a segment in a stacked bar with `x.field: "Airline"` and `color.field: "Cancellation Reason"` represents a pair of values. To explicitly choose the fields, add `fields: ["Airline", "Cancellation Reason"]` to the interaction. Specify just `fields: ["Airline"]` to filter by airline across all reasons. The single-field shorthand `field: "Airline"` is also supported. A folded series name is a derived label, so filtering uses the categorical fields from the original rows.

With a multi-select control, marks selected with Ctrl, Shift, or Command are combined by their exact tuples. Selecting Delta–Weather and United–Airline/Carrier includes those two pairs. Azimuth generates one filter control for the field combination, with each available pair as an option. Distinct filter controls combine their conditions using AND.

An explicit widget can provide `params.field` for one data column, or `params.fields` for the combination, and an interaction can specify its targets. Azimuth links a widget to the first chart interaction that filters by the same fields, using that chart as context for available options and change descriptions. The [Flight Delays spec](flight-delays/dashboard.json) shows widget sources. The [Colleges spec](colleges/dashboard.json) shows chart sources.

To filter programmatically, call `azimuth.setFilter("Airline", ["Delta"])` for a single-field control. For a combination control, pass an array of field names and an array of tuples, such as `azimuth.setFilter(["Airline", "Cancellation Reason"], [["Delta", "Weather"], ["United", "Airline/Carrier"]])`. Pass an empty array to clear the corresponding filter.

Azimuth generates the Summary, Data Facts, and Layout Summary from the spec and data. The Layout Summary gives widths for rows with up to three blocks. It uses one third, half, and two thirds where exact, and percentages for other widths. For rows with four or more blocks, it lists the blocks from left to right. In full-dashboard mode, links move focus to the filters, canvas, or named block. In description-only mode, those labels are plain text.

## Map data, Vega-Lite, and shortcuts

The [Colleges entry point](colleges/main.js) passes the US map as `maps.us` and uses `mapRow` to normalize state abbreviations before calculating values. The map files come from the original Highsoft map collection and carry its Natural Earth attribution. When you supply map geography, load `highmaps.js` in place of `highcharts.js`, or load `modules/map.js` after `highcharts.js` and before the accessibility module. If the requested geography is missing, Azimuth renders a horizontal bar chart and logs an informational message for that component.

The [COVID-19 entry point](covid/main.js) renders the full dashboard with Azimuth. Select a point in the scatterplot or use the generated Date widget to filter total cases across all six countries. Select multiple dates to aggregate their totals. Its spec explicitly filters by Date so that selecting a colored point retains the other countries. The [Vega-Lite entry point](vega-lite/main.js) uses the same data. Drag across dates to update the linked bars. The Azimuth overview still describes the full dataset while Vega-Lite owns the brush selection. The example recreates Figure 5’s integration with a six-country historical subset of the [Johns Hopkins CSSE data](https://github.com/CSSEGISandData/COVID-19).

Override shortcuts through the third argument to `init`. For example, `{ shortcuts: { toggleDescriptionMode: "Alt+Shift+M", resetFilters: false } }` moves the mode toggle and disables the reset key. Pass `shortcuts: false` to disable all keyboard shortcuts. The buttons and radio controls remain available. Call `generateKeyboardShortcuts("#shortcuts")` to display the configured bindings.

| Action | Default |
| --- | --- |
| `resetFilters` | Alt+X |
| `activeFilters` | Alt+/ |
| `readChangeDescription` | Alt+- |
| `toggleDescriptionMode` | Alt+M |

Bindings use one or more modifiers (`Alt`, `Control`, `Meta`, or `Shift`) and a letter, digit, `/`, or `-`.
