const $ = (id) => document.getElementById(id);
const form = $('statusForm');
let selected = null;
let tab = 'All';

function close() {
  $('panel').hidden = true;
  $('workspace').classList.remove('open');
}

async function api(url, method = 'GET', body) {
  const headers = {};
  if (method !== 'GET') {
    const token = await (await fetch('/api/csrf-token')).json();
    headers['X-CSRF-Token'] = token.data.csrfToken;
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  if (response.status === 401) location.href = 'admin-updates.html'; // log in there first
  const result = await response.json();
  if (!result.success) throw new Error(result.error);
  return result.data;
}

function filter() {
  const term = $('search').value.trim().toLowerCase();
  for (const item of $('list').children) item.hidden = !item.dataset.text.includes(term) || (tab !== 'All' && item.dataset.status !== tab);
}

async function load() {
  const rows = await api('/api/admin/feedback');
  $('list').replaceChildren(...rows.map((row) => {
    const item = document.createElement('div');
    item.className = 'box';
    // textContent never runs HTML, which protects against XSS
    const add = (tag, value) => {
      const el = document.createElement(tag);
      el.textContent = value;
      item.append(el);
      return el;
    };
    add('span', row.status).className = `badge ${row.status.replace(' ', '')}`;
    add('small', `${row.ref} · ${row.created} · ${row.area}`);
    item.dataset.status = row.status;
    add('h3', `${row.category}: ${row.location}`);
    add('p', row.description);
    add('p', `${row.name} · ${row.email} · ${row.phone || 'no phone'}`).className = 'contact';
    item.dataset.text = item.textContent.toLowerCase();
    const button = add('button', 'Update status');
    button.type = 'button';
    button.className = 'filter-btn';
    button.onclick = () => {
      form.reset();
      selected = row.id;
      form.elements.status.value = row.status;
      $('formTitle').textContent = row.ref;
      $('panel').hidden = false;
      $('workspace').classList.add('open');
    };
    return item;
  }));
  $('tabs').replaceChildren(...['All', 'Submitted', 'In Progress', 'Resolved'].map((name) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${name} (${name === 'All' ? rows.length : rows.filter((r) => r.status === name).length})`;
    b.setAttribute('aria-pressed', name === tab);
    b.onclick = () => {
      tab = name;
      for (const other of $('tabs').children) other.setAttribute('aria-pressed', other === b);
      filter();
    };
    return b;
  }));
  if (!rows.length) $('message').textContent = 'No feedback yet';
  filter();
}

form.onsubmit = async (e) => {
  e.preventDefault();
  $('message').textContent = '';
  try {
    await api(`/api/admin/feedback/${selected}`, 'PATCH', Object.fromEntries(new FormData(form)));
    close();
    await load();
  } catch (error) {
    $('message').textContent = error.message;
  }
};

$('search').oninput = filter;
$('cancelButton').onclick = close;
load().catch((e) => { $('message').textContent = e.message; });
