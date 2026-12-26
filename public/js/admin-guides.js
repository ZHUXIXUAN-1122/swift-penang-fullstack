const $ = (id) => document.getElementById(id);
const updateForm = $('updateForm');
let editing = null;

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

const run = (task) => { $('message').textContent = ''; task().catch((e) => { $('message').textContent = e.message; }); };

function button(text, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'filter-btn';
  b.textContent = text;
  b.onclick = onClick;
  return b;
}

async function load() {
  const rows = await api('/api/admin/guides');
  $('workspace').hidden = false;
  $('list').replaceChildren(...rows.map((row) => {
    const item = document.createElement('div');
    item.className = 'box';
    // textContent never runs HTML, which protects against XSS
    const add = (tag, value) => {
      const el = document.createElement(tag);
      el.textContent = value;
      item.append(el);
    };
    add('small', `${row.type} · ${row.area}`);
    add('h3', row.title);
    add('p', row.summary);
    item.append(
      button('Edit', () => {
        openForm('Edit guide');
        editing = row.id;
        for (const input of updateForm.elements) if (input.name) input.value = row[input.name];
      }),
      button('Delete', () => {
        if (!confirm(`Delete "${row.title}"?`)) return;
        run(async () => { await api(`/api/admin/guides/${row.id}`, 'DELETE'); await load(); });
      }));
    return item;
  }));
  filter();
}

function openForm(title) {
  updateForm.reset();
  editing = null;
  $('formTitle').textContent = title;
  $('formError').textContent = '';
  $('panel').hidden = false;
  $('workspace').classList.add('open');
}

function closeForm() {
  $('panel').hidden = true;
  $('workspace').classList.remove('open');
  editing = null;
}

function filter() {
  const term = $('search').value.trim().toLowerCase();
  for (const item of $('list').children) {
    item.hidden = ![...item.querySelectorAll('small, h3, p')].map((el) => el.textContent).join(' ').toLowerCase().includes(term);
  }
}

$('search').oninput = filter;
$('addButton').onclick = () => openForm('Add guide');
$('cancelButton').onclick = () => closeForm();

updateForm.onsubmit = async (e) => {
  e.preventDefault();
  $('formError').textContent = '';
  try {
    const url = '/api/admin/guides' + (editing ? `/${editing}` : '');
    await api(url, editing ? 'PUT' : 'POST', Object.fromEntries(new FormData(updateForm)));
    closeForm();
    await load();
  } catch (error) {
    $('formError').textContent = error.message;
  }
};

run(load);
