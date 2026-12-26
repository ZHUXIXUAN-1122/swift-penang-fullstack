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
  const rows = await api('/api/admin/tasks');
  $('workspace').hidden = false;
  const cards = rows.map((row) => {
    const item = document.createElement('div');
    item.className = 'box';
    // textContent never runs HTML, which protects against XSS
    const add = (tag, value) => {
      const el = document.createElement(tag);
      el.textContent = value;
      item.append(el);
    };
    item.dataset.status = row.status;
    add('small', `${row.type} · ${row.briefing}`);
    add('h3', row.title);
    add('p', `${row.assignee || 'Unassigned'} · ${row.due_date ? `due ${row.due_date}` : 'no due date'}`);
    item.append(
      button('Edit', () => {
        openForm('Edit task');
        editing = row.id;
        for (const input of updateForm.elements) if (input.name) input.value = row[input.name];
      }),
      button('Delete', () => {
        if (!confirm(`Delete "${row.title}"?`)) return;
        run(async () => { await api(`/api/admin/tasks/${row.id}`, 'DELETE'); await load(); });
      }));
    return item;
  });
  $('list').replaceChildren(...['To Do', 'In Progress', 'Done'].map((status) => {
    const column = document.createElement('div');
    const heading = document.createElement('h2');
    heading.textContent = status;
    column.append(heading, ...cards.filter((card) => card.dataset.status === status));
    return column;
  }));
  const briefings = await api('/api/admin/briefings');
  updateForm.elements.briefing_id.replaceChildren(...briefings.map((b) => new Option(b.title, b.id)));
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
  for (const item of $('list').querySelectorAll('.box')) {
    item.hidden = ![...item.querySelectorAll('small, h3, p')].map((el) => el.textContent).join(' ').toLowerCase().includes(term);
  }
}

$('search').oninput = filter;
$('addButton').onclick = () => openForm('Add task');
$('cancelButton').onclick = () => closeForm();

updateForm.onsubmit = async (e) => {
  e.preventDefault();
  $('formError').textContent = '';
  try {
    const url = '/api/admin/tasks' + (editing ? `/${editing}` : '');
    await api(url, editing ? 'PUT' : 'POST', Object.fromEntries(new FormData(updateForm)));
    closeForm();
    await load();
  } catch (error) {
    $('formError').textContent = error.message;
  }
};

run(load);
