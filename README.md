# Azimuth

Azimuth turns a dashboard spec and data into a Highcharts dashboard, an overview, and a description of what changes when users filter the data. It can also generate the overview for charts rendered by another library.

![Azimuth generates the Colleges dashboard and accessible descriptions from a spec with components and interactions. Selecting Public after Private updates the dashboard and generates a comparison of the changes.](assets/azimuth-colleges.png)

[Explore the live dashboard examples](https://arjun010.github.io/azimuth/examples/).

## Run it locally

```sh
npm ci
npm run build
python3 -m http.server 8000
```

Open the [examples index](http://localhost:8000/examples/). The [examples guide](examples/README.md) walks through chart-driven filters, explicit filter widgets, and two versions of a COVID-19 dashboard using Azimuth and Vega-Lite rendering.

## Use Azimuth on your own page

Copy `dist/azimuth.js` and `dist/azimuth.css` into your site or host them at a URL your page can load. For rendering dashboards with Azimuth, load Highcharts and its accessibility module. Map dashboards can use Highcharts Maps in place of Highcharts Core or load the map module after Core.

```html
<link rel="stylesheet" href="./dist/azimuth.css" />
<section id="overview"></section>
<section id="dashboard"></section>
<section id="changes"></section>

<script src="https://cdn.jsdelivr.net/npm/highcharts@13.1.1/highcharts.js"></script>
<!-- For dashboards with maps, replace the Highcharts script above with:
<script src="https://cdn.jsdelivr.net/npm/highcharts@13.1.1/highmaps.js"></script>
-->
<script src="https://cdn.jsdelivr.net/npm/highcharts@13.1.1/modules/accessibility.js"></script>
<script type="module">
  import azimuth from "./dist/azimuth.js";

  const spec = {
    title: "Sales overview",
    components: [
      {
        id: "regional-sales",
        type: "chart",
        title: "Regional sales",
        columns: 6,
        params: {
          chartType: "bar",
          x: { field: "Sales", aggregate: "sum" },
          y: { field: "Region" },
          sort: "descending"
        },
      },
      {
        id: "category-sales",
        type: "chart",
        title: "Sales by category",
        columns: 6,
        params: {
          chartType: "pie",
          color: { field: "Category" },
          angle: { field: "Sales", aggregate: "sum" }
        },
      },
    ],
    // Selecting a region filters category sales, and vice versa.
    interactions: [
      { source: "regional-sales", targets: ["category-sales"] },
      { source: "category-sales", targets: ["regional-sales"] },
    ],
  };
  await azimuth.init(spec, [
    { Region: "West", Category: "Technology", Sales: 120 },
    { Region: "West", Category: "Furniture", Sales: 80 },
    { Region: "West", Category: "Office Supplies", Sales: 40 },
    { Region: "East", Category: "Technology", Sales: 95 },
    { Region: "East", Category: "Furniture", Sales: 65 },
    { Region: "Central", Category: "Technology", Sales: 70 },
    { Region: "Central", Category: "Office Supplies", Sales: 45 },
    { Region: "South", Category: "Furniture", Sales: 90 },
    { Region: "South", Category: "Office Supplies", Sales: 50 },
    { Region: "South", Category: "Technology", Sales: 75 },
  ]);
  azimuth.generateDescription("#overview");
  azimuth.generateDashboard("#dashboard");
  azimuth.generateChangeDescription("#changes");
</script>
```

Serve the page over HTTP or HTTPS. `data` can also be a CSV or JSON URL or a browser File. Call `generateDescription("#overview", false)` when another library renders your charts. That path works without Highcharts. Azimuth generates the overview from the spec and data, including the layout and block widths. Azimuth has one controller per page. Calling `init` again clears the previous mounts and filter state.

## Dashboard spec

A spec has a `title` and a `components` array. Azimuth rejects unknown spec properties and reports their location. Each chart, KPI, widget, or text block has a unique `id` and type-specific `params`. On the 12-column grid, explicit `startRow` and `startCol` coordinates determine a block’s position. Blocks without coordinates are auto-placed in array order. Explicit filter widgets also follow their relative array order above the canvas. Chart channels such as `x`, `y`, and `color` name the data fields to display. A bar chart uses the quantitative channel on `x` for horizontal bars or on `y` for vertical bars. An explicit widget names its data column in `params.field` or a combination of columns in `params.fields`. The optional `interactions` array connects a chart or widget to the IDs it filters. Chart interactions infer all categorical fields represented by a selected mark, with `fields` available to override the selection. Selecting multiple marks filters to their exact combinations of values. Azimuth generates a matching filter widget when needed. See the [spec reference and annotated example](examples/README.md#dashboard-spec-reference).

Set `params.sort` to `"ascending"` or `"descending"` to rank categories by their aggregated values. Set `params.topN` to a positive integer to keep the first N categories after sorting. For example, `sort: "descending", topN: 10` keeps the ten highest categories. Ascending order selects the lowest-value data fact, and descending order selects the highest.

## Tests

Run `npm test` for data and description checks. After building, open the [browser checks](http://localhost:8000/test/browser.html) with the server running to exercise the distribution build.

## Citation

If you use Azimuth in your research, please cite the original ASSETS 2023 paper. [Paper PDF](https://arjun010.github.io/assets/papers/azimuth-assets23.pdf) · [DOI 10.1145/3597638.3608405](https://doi.org/10.1145/3597638.3608405)

```bibtex
@inproceedings{srinivasan2023azimuth,
  title={Azimuth: Designing accessible dashboards for screen reader users},
  author={Srinivasan, Arjun and Harshbarger, Tim and Hilliker, Darrell and Mankoff, Jennifer},
  booktitle={Proceedings of the 25th International ACM SIGACCESS Conference on Computers and Accessibility},
  pages={1--16},
  year={2023}
}
```

## License

The Azimuth source code is licensed under the [MIT License](LICENSE). Third-party libraries and example data retain their respective license terms.
