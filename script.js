const $ = (id) => document.getElementById(id);
const fields = ['description', 'amount', 'type', 'category', 'date'];

// Read saved data; fall back to an empty list if storage is blocked or damaged
const load = () => {
  try { return JSON.parse(localStorage.getItem('transactions')) ?? []; }
  catch { return []; }
};

let transactions = load();
let editingId = null;

const money = (n) => n.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
const save = () => localStorage.setItem('transactions', JSON.stringify(transactions));
const total = (type) => transactions
  .filter((t) => t.type === type)
  .reduce((sum, t) => sum + Math.round(t.amount * 100), 0) / 100; // add in paise to avoid decimal errors

// Create an element with text (textContent keeps user input from running as HTML)
const make = (tag, text = '', className = '') =>
  Object.assign(document.createElement(tag), { textContent: text, className });

const createRow = ({ id, description, amount, type, category, date }) => {
  const li = make('li', '', type);
  const info = make('div');
  info.append(make('strong', description), make('div', `${category}, ${date}`));
  const sign = type === 'income' ? '+' : '-';
  const edit = make('button', 'Edit');
  const del = make('button', 'Delete');
  edit.addEventListener('click', () => startEdit(id));
  del.addEventListener('click', () => removeTransaction(id));
  li.append(info, make('span', `${sign}${money(amount)}`, type), edit, del);
  return li;
};

const renderChart = () => {
  const totals = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, { category, amount }) => ({ ...acc, [category]: (acc[category] ?? 0) + amount }), {});
  const spent = total('expense');
  $('chart').replaceChildren(...Object.entries(totals).map(([name, value]) => {
    const label = make('label', `${name}: ${money(value)}`);
    label.append(Object.assign(document.createElement('meter'), { max: spent, value }));
    return label;
  }));
  if (!spent) $('chart').textContent = 'No expenses yet.';
};

const render = () => {
  const income = total('income');
  const expense = total('expense');
  $('income').textContent = money(income);
  $('expense').textContent = money(expense);
  $('balance').textContent = money(income - expense);

  const filter = $('filter').value;
  const visible = transactions.filter((t) => filter === 'all' || t.type === filter);
  $('list').replaceChildren(...visible.map(createRow));
  $('empty').textContent = visible.length ? '' : 'Nothing here yet. Add a transaction to get started.';
  renderChart();
};

const resetForm = () => {
  editingId = null;
  $('form').reset();
  $('error').textContent = '';
  $('formTitle').textContent = $('submitBtn').textContent = 'Add transaction';
  $('cancelBtn').hidden = true;
};

const validate = ({ description, amount, category, date }) => {
  if (!description) return 'Enter a description.';
  if (!(Number(amount) >= 0.01)) return 'Enter an amount of at least 0.01.';
  if (!category) return 'Choose a category.';
  if (!date) return 'Pick a date.';
  return '';
};

const startEdit = (id) => {
  const item = transactions.find((t) => t.id === id);
  fields.forEach((f) => { $(f).value = item[f]; });
  editingId = id;
  $('formTitle').textContent = $('submitBtn').textContent = 'Save changes';
  $('cancelBtn').hidden = false;
  $('description').focus();
};
const removeTransaction = (id) => {
  transactions = transactions.filter((t) => t.id !== id);
  if (editingId === id) resetForm();
  save();
  render();
};
$('form').addEventListener('submit', (event) => {
  event.preventDefault(); // stop the page from reloading
  const data = Object.fromEntries(fields.map((f) => [f, $(f).value.trim()]));
  const message = validate(data);
  if (message) { $('error').textContent = message; return; }
  const item = { ...data, amount: Number(data.amount), id: editingId ?? Date.now() };
  transactions = editingId
    ? transactions.map((t) => (t.id === editingId ? item : t))
    : [item, ...transactions];
  save();
  resetForm();
  render();
});
$('cancelBtn').addEventListener('click', resetForm);
$('filter').addEventListener('change', render);
$('themeBtn').addEventListener('click', () => {
  const dark = document.body.classList.toggle('dark');
  localStorage.setItem('theme', dark ? 'dark' : 'light');
});
$('exportBtn').addEventListener('click', () => {
  const cell = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const rows = [fields, ...transactions.map((t) => fields.map((f) => t[f]))];
  const csv = rows.map((r) => r.map(cell).join(',')).join('\n');
  const link = make('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = 'transactions.csv';
  link.click();
  URL.revokeObjectURL(link.href);
});
document.body.classList.toggle('dark', localStorage.getItem('theme') === 'dark');
render();