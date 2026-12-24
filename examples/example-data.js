export async function readJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not load '+url);
  return response.json();
}

export async function readUSMap(url) {
  const {us} = await readJSON(url);
  const geometries = Object.values(us.objects).flatMap(object=>object.geometries ?? []);
  const stateNames = new Map(geometries.map(({properties})=>[properties['postal-code'],properties.name]));
  return {maps:{us},mapRow:row=>({...row,State:stateNames.get(row.State) ?? row.State})};
}
