const STORAGE_KEY = 'todo-app-tasks';

const todayLabelEl = document.getElementById('today-label');
const todayListEl = document.getElementById('today-list');
const allListEl = document.getElementById('all-list');
const todayCountEl = document.getElementById('today-count');
const allCountEl = document.getElementById('all-count');
const todayEmptyEl = document.getElementById('today-empty');
const allEmptyEl = document.getElementById('all-empty');

const modalOverlay = document.getElementById('modal-overlay');
const detailModalOverlay = document.getElementById('detail-modal-overlay');
const openModalBtn = document.getElementById('open-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const closeDetailModalBtn = document.getElementById('close-detail-modal-btn');
const detailCloseBtn = document.getElementById('detail-close-btn');
const cancelBtn = document.getElementById('cancel-btn');
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskDetailInput = document.getElementById('task-detail');
const taskDateInput = document.getElementById('task-date');
const detailTitleInput = document.getElementById('detail-task-title');
const detailDetailInput = document.getElementById('detail-task-detail');
const detailDateInput = document.getElementById('detail-task-date');
const detailEditBtn = document.getElementById('detail-edit-btn');
const detailToggleDoneBtn = document.getElementById('detail-toggle-done-btn');

let tasks = loadTasks();
let currentDetailTaskId = null;
let isDetailEditMode = false;

function loadTasks() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function getTodayString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateStr) {
  const date = new Date(dateStr + 'T00:00:00');
  const today = getTodayString();
  const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' };
  const formatted = date.toLocaleDateString('ko-KR', options);

  if (dateStr === today) return `오늘 · ${formatted}`;
  return formatted;
}

function getDateClass(dateStr) {
  const today = getTodayString();
  if (dateStr === today) return 'is-today';
  if (dateStr < today) return 'is-past';
  return '';
}

function sortTasks(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.done !== b.done) return a.done ? 1 : -1;
    return b.createdAt - a.createdAt;
  });
}

function createTaskElement(task, { highlightToday = false } = {}) {
  const li = document.createElement('li');
  li.className = 'task-item';
  if (task.done) li.classList.add('done');
  if (highlightToday) li.classList.add('today-highlight');
  li.dataset.id = task.id;

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'task-checkbox';
  checkbox.checked = task.done;
  checkbox.addEventListener('click', (e) => e.stopPropagation());
  checkbox.addEventListener('change', () => toggleDone(task.id));

  const body = document.createElement('div');
  body.className = 'task-body';
  body.addEventListener('click', () => openDetailModal(task.id));

  const title = document.createElement('div');
  title.className = 'task-title';
  title.textContent = task.title;

  body.appendChild(title);

  if (task.detail) {
    const detail = document.createElement('div');
    detail.className = 'task-detail';
    detail.textContent = task.detail;
    body.appendChild(detail);
  }

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const dateSpan = document.createElement('span');
  dateSpan.className = `task-date ${getDateClass(task.date)}`;
  dateSpan.textContent = formatDisplayDate(task.date);
  meta.appendChild(dateSpan);

  body.appendChild(meta);

  const actions = document.createElement('div');
  actions.className = 'task-actions';

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn btn-danger';
  deleteBtn.textContent = '삭제';
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    deleteTask(task.id);
  });
  actions.appendChild(deleteBtn);

  li.appendChild(checkbox);
  li.appendChild(body);
  li.appendChild(actions);

  return li;
}

function render() {
  const today = getTodayString();
  const todayTasks = sortTasks(tasks.filter((t) => t.date === today));
  const allTasks = sortTasks(tasks);

  todayListEl.innerHTML = '';
  allListEl.innerHTML = '';

  todayCountEl.textContent = todayTasks.length;
  allCountEl.textContent = allTasks.length;

  if (todayTasks.length === 0) {
    todayListEl.classList.add('hidden');
    todayEmptyEl.classList.remove('hidden');
  } else {
    todayListEl.classList.remove('hidden');
    todayEmptyEl.classList.add('hidden');
    todayTasks.forEach((task) => {
      todayListEl.appendChild(createTaskElement(task, { highlightToday: true }));
    });
  }

  if (allTasks.length === 0) {
    allListEl.classList.add('hidden');
    allEmptyEl.classList.remove('hidden');
  } else {
    allListEl.classList.remove('hidden');
    allEmptyEl.classList.add('hidden');
    allTasks.forEach((task) => {
      allListEl.appendChild(createTaskElement(task));
    });
  }
}

function openModal() {
  taskForm.reset();
  taskDateInput.value = getTodayString();
  modalOverlay.classList.remove('hidden');
  modalOverlay.setAttribute('aria-hidden', 'false');
  taskTitleInput.focus();
}

function closeModal() {
  modalOverlay.classList.add('hidden');
  modalOverlay.setAttribute('aria-hidden', 'true');
}

function getCurrentDetailTask() {
  return tasks.find((t) => t.id === currentDetailTaskId);
}

function populateDetailFields(task) {
  detailTitleInput.value = task.title;
  detailDetailInput.value = task.detail || '';
  detailDateInput.value = task.date;
}

function setDetailViewMode() {
  isDetailEditMode = false;
  detailTitleInput.readOnly = true;
  detailDetailInput.readOnly = true;
  detailDateInput.readOnly = true;
  detailEditBtn.textContent = '상세 정보 편집';
}

function setDetailEditMode() {
  isDetailEditMode = true;
  detailTitleInput.readOnly = false;
  detailDetailInput.readOnly = false;
  detailDateInput.readOnly = false;
  detailEditBtn.textContent = '저장';
  detailTitleInput.focus();
}

function updateDetailToggleButton() {
  const task = getCurrentDetailTask();
  if (!task) return;
  detailToggleDoneBtn.textContent = task.done ? '미완료로 만들기' : '완료하기';
}

function openDetailModal(taskId) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;

  currentDetailTaskId = taskId;
  setDetailViewMode();
  populateDetailFields(task);
  updateDetailToggleButton();
  detailModalOverlay.classList.remove('hidden');
  detailModalOverlay.setAttribute('aria-hidden', 'false');
}

function closeDetailModal() {
  currentDetailTaskId = null;
  isDetailEditMode = false;
  setDetailViewMode();
  detailModalOverlay.classList.add('hidden');
  detailModalOverlay.setAttribute('aria-hidden', 'true');
}

function addTask(title, detail, date) {
  const task = {
    id: crypto.randomUUID(),
    title: title.trim(),
    detail: detail.trim(),
    date,
    done: false,
    createdAt: Date.now(),
  };
  tasks.push(task);
  saveTasks();
  render();
}

function updateTask(id, title, detail, date) {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;

  task.title = title.trim();
  task.detail = detail.trim();
  task.date = date;
  saveTasks();
  render();
}

function toggleDone(id) {
  const task = tasks.find((t) => t.id === id);
  if (task) {
    task.done = !task.done;
    saveTasks();
    render();
  }
}

function toggleDoneFromDetail() {
  if (!currentDetailTaskId) return;
  toggleDone(currentDetailTaskId);
  updateDetailToggleButton();
}

function deleteTask(id) {
  if (!confirm('이 할 일을 삭제할까요?')) return;
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
  render();
}

function updateTodayLabel() {
  const now = new Date();
  todayLabelEl.textContent = now.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });
}

openModalBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
closeDetailModalBtn.addEventListener('click', closeDetailModal);
detailCloseBtn.addEventListener('click', closeDetailModal);

detailEditBtn.addEventListener('click', () => {
  if (!currentDetailTaskId) return;

  if (isDetailEditMode) {
    const title = detailTitleInput.value;
    const detail = detailDetailInput.value;
    const date = detailDateInput.value;

    if (!title.trim() || !date) return;

    updateTask(currentDetailTaskId, title, detail, date);
    setDetailViewMode();
  } else {
    setDetailEditMode();
  }
});

detailToggleDoneBtn.addEventListener('click', toggleDoneFromDetail);

cancelBtn.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});

detailModalOverlay.addEventListener('click', (e) => {
  if (e.target === detailModalOverlay) closeDetailModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!detailModalOverlay.classList.contains('hidden')) {
    closeDetailModal();
  } else if (!modalOverlay.classList.contains('hidden')) {
    closeModal();
  }
});

taskForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = taskTitleInput.value;
  const detail = taskDetailInput.value;
  const date = taskDateInput.value;

  if (!title.trim() || !date) return;

  addTask(title, detail, date);
  closeModal();
});

updateTodayLabel();
render();
