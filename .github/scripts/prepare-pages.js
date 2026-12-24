import { cp, copyFile, mkdir, readFile, readdir } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('../../', import.meta.url));
const destination = process.argv[2];
if (!destination) throw new Error('Provide a destination directory for the Pages artifact.');
const output = resolve(destination);
await mkdir(output);

for (const path of ['index.html', 'examples', 'dist', 'assets', 'LICENSE']) {
  await cp(join(project, path), join(output, path), { recursive: true });
}

// Keep the existing example URLs intact. Copy the browser scripts they reference
// from the installed versions of Highcharts and Vega into the deployment.
const dependencies = new Set();
const packages = new Set();
const examples = await readdir(join(project, 'examples'), { withFileTypes: true });
for (const example of examples.filter(entry => entry.isDirectory())) {
  const index = join(project, 'examples', example.name, 'index.html');
  const html = await readFile(index, 'utf8');

  for (const match of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/g)) {
    const url = match[1];
    if (!url.startsWith('../../node_modules/')) continue;
    const path = relative(project, resolve(dirname(index), url));
    if (!path.startsWith('node_modules' + sep)) {
      throw new Error('Unexpected browser dependency path: ' + url);
    }
    dependencies.add(path);
    packages.add(path.split(sep)[1]);
  }
}

for (const path of dependencies) {
  await mkdir(dirname(join(output, path)), { recursive: true });
  await copyFile(join(project, path), join(output, path));
}

for (const name of packages) {
  const path = join('node_modules', name);
  for (const file of await readdir(join(project, path))) {
    if (/^licen[cs]e(\..+)?$/i.test(file)) {
      await copyFile(join(project, path, file), join(output, path, file));
    }
  }
}

console.log('Prepared Pages artifact with ' + dependencies.size + ' browser scripts at ' + output);
