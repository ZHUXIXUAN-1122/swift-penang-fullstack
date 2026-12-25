// Replace the sample arrays from main.js with database records.
// Markup characters are neutralised because the pages render with innerHTML (XSS protection).
const clean = (value) => String(value).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”').replace(/'/g, '’');

async function replaceData(url, target) {
  const result = await (await fetch(url)).json();
  if (!result.success) return;
  const rows = result.data.map((row) =>
    Object.fromEntries(Object.entries(row).map(([key, value]) => [key, clean(value)])));
  target.splice(0, target.length, ...rows);
}

Promise.all([
  replaceData('/api/updates', updates),
  replaceData('/api/disruptions', disruptions),
  replaceData('/api/guides', guides)
]).then(() => {
  renderUpdates();
  renderDisruptions();
  renderGuides();
  renderAlerts();
  renderAreaUpdates();
}).catch((err) => console.error('Could not load data', err));
