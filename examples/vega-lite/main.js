import azimuth from "../../dist/azimuth.js";
import { readJSON } from "../example-data.js";

try {
  const [response, vegaSpec, azimuthSpec] = await Promise.all([
    fetch("./data.csv"),
    readJSON("./vega-lite.json"),
    readJSON("./dashboard.json"),
  ]);
  if (!response.ok) throw new Error("Could not load the case data.");

  const cases = vega.read(await response.text(), {
    type: "csv",
    parse: { "New Cases": "number" },
  });

  // Vega-Lite owns the chart, the brush, and the linked bar chart.
  await vegaEmbed(
    "#vega-view",
    { ...vegaSpec, datasets: { cases } },
    { renderer: "svg", actions: false },
  );

  // Azimuth reads the same rows and a separate description spec.
  await azimuth.init(azimuthSpec, cases, { shortcuts: false });
  azimuth.generateDescription("#overview", false);
} catch (error) {
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  message.textContent = error.message;
  document.body.append(message);
  console.error(error);
}
