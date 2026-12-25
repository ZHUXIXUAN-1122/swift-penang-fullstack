const $ = (id) => document.getElementById(id);
const when = (value) => new Date(value).toLocaleString('en-MY', { timeZone: 'Asia/Kuala_Lumpur' });

// textContent prevents XSS from database text
function add(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.appendChild(element);
  return element;
}

function card(parent, item) {
  const box = add(parent, 'article', '');
  box.className = 'update-card';
  add(box, 'h2', item.title);
  add(box, 'p', `${when(item.starts_at)} | ${item.venue}`);
  return box;
}

async function loadSessions() {
  const result = await (await fetch('/api/briefings')).json();
  const list = $('sessionList');
  list.textContent = '';
  if (!result.success) return add(list, 'p', result.error);
  result.data.forEach((item) => {
    const box = card(list, item);
    add(box, 'p', item.description);
    add(box, 'p', `Places left: ${item.places_left}`);
    const button = add(box, 'button', 'Register');
    button.className = 'btn feedback-submit';
    button.type = 'button';
    button.disabled = item.places_left < 1;
    button.addEventListener('click', () => register(item.id));
  });
}

async function loadPasses() {
  const result = await (await fetch('/api/registrations/me')).json();
  const list = $('passList');
  list.textContent = '';
  if (!result.success) return add(list, 'p', result.error);
  if (!result.data.length) return add(list, 'p', 'No registrations yet');
  result.data.forEach((item) => {
    const box = card(list, item);
    const image = add(box, 'img', '');
    image.src = item.qr_image;
    image.alt = 'QR e-pass';
    add(box, 'p', `Pass code: ${item.qr_code}`);
    add(box, 'p', item.checked_in_at ? 'Checked in' : 'Not checked in');
  });
}

async function register(id) {
  $('message').textContent = '';
  const response = await fetch(`/api/briefings/${id}/register`, { method: 'POST' });
  const result = await response.json();
  if (!result.success) $('message').textContent = result.error;
  await Promise.all([loadSessions(), loadPasses()]);
}

loadSessions();
loadPasses();
