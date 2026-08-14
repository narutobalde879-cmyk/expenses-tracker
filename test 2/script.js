const STORAGE_KEY = 'expense-tracker-transactions';

let transactions = [];

let editingId = null;

function loadTransactions() {
  const saved = localStorage.getItem(STORAGE_KEY);
  transactions = saved ? JSON.parse(saved) : [];
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatMoney(amount) {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  });
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatDate(dateString) {
  return new Date(dateString + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function seedDemoData() {
  const toISODate = (offsetDays) => {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };

  transactions = [
    { id: uid(), name: 'Monthly Salary', amount: 3500, type: 'income', category: 'salary', date: toISODate(0) },
    { id: uid(), name: 'Groceries at Walmart', amount: 120.5, type: 'expense', category: 'groceries', date: toISODate(-1) },
    { id: uid(), name: 'Electricity Bill', amount: 85, type: 'expense', category: 'utilities', date: toISODate(-3) },
    { id: uid(), name: 'Freelance Logo Design', amount: 400, type: 'income', category: 'freelance', date: toISODate(-5) },
    { id: uid(), name: 'Dinner with Friends', amount: 64.2, type: 'expense', category: 'dining', date: toISODate(-6) },
  ];
  saveTransactions();
}

const filters = {
  type: 'all',
  category: 'all',
};

function getFilteredTransactions() {
  return transactions.filter((tx) => {
    const matchesType = filters.type === 'all' || tx.type === filters.type;
    const matchesCategory = filters.category === 'all' || tx.category === filters.category;
    return matchesType && matchesCategory;
  });
}

function populateCategoryFilter() {
  const select = document.getElementById('filter-category');
  const current = select.value;

  const categories = [...new Set(transactions.map((tx) => tx.category))];

  select.innerHTML = '<option value="all">All Categories</option>';

  categories.forEach((cat) => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = capitalize(cat);
    select.appendChild(option);
  });

  select.value = current === 'all' || categories.includes(current) ? current : 'all';
}

function renderTransactions() {
  const list = document.getElementById('transaction-list');
  list.innerHTML = '';

  const filtered = getFilteredTransactions();

  const emptyMessage = document.getElementById('empty-message');
  if (filtered.length === 0) {
    emptyMessage.style.display = 'block';
    emptyMessage.textContent =
      transactions.length === 0
        ? 'No transactions yet. Add your first one above!'
        : 'No transactions match your filters.';
  } else {
    emptyMessage.style.display = 'none';
  }

  populateCategoryFilter();

  filtered.forEach((tx) => {
    const li = document.createElement('li');
    li.className = 'transaction-item';

    const info = document.createElement('div');
    info.className = 'tx-info';

    const name = document.createElement('span');
    name.className = 'tx-name';
    name.textContent = tx.name;

    const meta = document.createElement('span');
    meta.className = 'tx-meta';
    meta.textContent = capitalize(tx.category) + ' \u2022 ' + formatDate(tx.date);

    info.appendChild(name);
    info.appendChild(meta);

    const amount = document.createElement('span');
    amount.className = 'tx-amount ' + tx.type;
    amount.textContent = (tx.type === 'income' ? '+' : '-') + formatMoney(tx.amount);

    const editBtn = document.createElement('button');
    editBtn.className = 'btn-edit';
    editBtn.textContent = 'Edit';
    editBtn.type = 'button';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'btn-delete';
    deleteBtn.textContent = 'Delete';
    deleteBtn.type = 'button';

    li.appendChild(info);
    li.appendChild(amount);
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);
    li.dataset.id = tx.id;

    if (tx.id === editingId) {
      li.classList.add('editing');
    }

    list.appendChild(li);
  });

  updateDashboard();
}

function updateDashboard() {
  const income = transactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const expenses = transactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const balance = income - expenses;

  const incomeEl = document.getElementById('income');
  incomeEl.textContent = formatMoney(income);
  incomeEl.className = 'stat-value positive';

  const expensesEl = document.getElementById('expenses');
  expensesEl.textContent = formatMoney(expenses);
  expensesEl.className = 'stat-value negative';

  const balanceEl = document.getElementById('balance');
  balanceEl.textContent = formatMoney(balance);
  balanceEl.className = 'stat-value ' + (balance >= 0 ? 'positive' : 'negative');
}

function todayISODate() {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

function handleFormSubmit(event) {
  event.preventDefault();

  const name = document.getElementById('tx-name').value.trim();
  const amount = parseFloat(document.getElementById('tx-amount').value);
  const type = document.getElementById('tx-type').value;
  const category = document.getElementById('tx-category').value;
  const date = document.getElementById('tx-date').value;

  if (!name || !amount || amount <= 0 || !date) {
    return;
  }

  if (editingId) {
    const tx = transactions.find((t) => t.id === editingId);
    tx.name = name;
    tx.amount = amount;
    tx.type = type;
    tx.category = category;
    tx.date = date;
  } else {
    transactions.push({
      id: uid(),
      name,
      amount,
      type,
      category,
      date,
    });
  }

  saveTransactions();
  renderTransactions();
  cancelEdit();
}

function startEdit(id) {
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return;

  editingId = id;

  document.getElementById('tx-name').value = tx.name;
  document.getElementById('tx-amount').value = tx.amount;
  document.getElementById('tx-type').value = tx.type;
  document.getElementById('tx-category').value = tx.category;
  document.getElementById('tx-date').value = tx.date;

  document.getElementById('submit-btn').textContent = 'Update Transaction';
  document.getElementById('add-section-title').textContent = 'Edit Transaction';
  document.getElementById('cancel-edit').classList.remove('hidden');

  document.getElementById('transaction-form').scrollIntoView({ behavior: 'smooth' });
  renderTransactions();
}

function cancelEdit() {
  editingId = null;

  document.getElementById('transaction-form').reset();
  document.getElementById('tx-date').value = todayISODate();
  document.getElementById('submit-btn').textContent = 'Add Transaction';
  document.getElementById('add-section-title').textContent = 'Add Transaction';
  document.getElementById('cancel-edit').classList.add('hidden');

  renderTransactions();
}

document.getElementById('tx-date').value = todayISODate();

document.getElementById('transaction-form').addEventListener('submit', handleFormSubmit);

function handleListClick(event) {
  const editBtn = event.target.closest('.btn-edit');
  if (editBtn) {
    startEdit(editBtn.closest('.transaction-item').dataset.id);
    return;
  }

  const deleteBtn = event.target.closest('.btn-delete');
  if (!deleteBtn) return;

  const li = deleteBtn.closest('.transaction-item');
  const id = li.dataset.id;

  transactions = transactions.filter((tx) => tx.id !== id);
  saveTransactions();
  renderTransactions();
}

document.getElementById('transaction-list').addEventListener('click', handleListClick);

document.getElementById('cancel-edit').addEventListener('click', cancelEdit);

document.getElementById('filter-type').addEventListener('change', (event) => {
  filters.type = event.target.value;
  renderTransactions();
});

document.getElementById('filter-category').addEventListener('change', (event) => {
  filters.category = event.target.value;
  renderTransactions();
});