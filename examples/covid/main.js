import azimuth from '../../dist/azimuth.js';
import { readJSON } from '../example-data.js';

try {
  const spec = await readJSON('./dashboard.json');
  await azimuth.init(spec, './data.csv');

  azimuth.generateDescription('#overview');
  azimuth.generateDashboard('#dashboard');
  azimuth.generateChangeDescription('#changes');
  azimuth.generateKeyboardShortcuts('#shortcuts');
} catch (error) {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = error.message;
  document.body.append(message);
  console.error(error);
}
