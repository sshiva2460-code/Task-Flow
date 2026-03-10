
const STORAGE_KEY = 'taskflow_v3';
let tasks      = [];
let filter     = 'all';
let search     = '';
let toastTimer = null;
//dom vala part
const taskInput = document.getElementById('task-input');
const priorityPick = document.getElementById('priority-pick');
const dueDate      = document.getElementById('due-date');
const addBtn       = document.getElementById('add-btn');
const taskList     = document.getElementById('task-list');
const emptyState   = document.getElementById('empty-state');
const progressFill = document.getElementById('progress-fill');
const statTotal    = document.getElementById('stat-total');
const statDone     = document.getElementById('stat-done');
const statLeft     = document.getElementById('stat-left');
const searchBox    = document.getElementById('search-box');
const clearDoneBtn = document.getElementById('clear-done-btn');
const filterBtns   = document.querySelectorAll('.filter-btn');
const toastEl      = document.getElementById('toast');
const toastDot     = document.getElementById('toast-dot');
const toastMsg     = document.getElementById('toast-msg');

//Storage
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function load() {
  try {
    tasks = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    tasks = [];
  }
}

// add task
function addTask() {
  const text = taskInput.value.trim();

  // Shake input if empty
  if (!text) {
    taskInput.classList.add('shake');
    taskInput.addEventListener('animationend', () => {
      taskInput.classList.remove('shake');
    }, { once: true });
    taskInput.focus();
    return;
  }

  const task = {
    id:       Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
    text:     text,
    priority: priorityPick.value,
    due:      dueDate.value || null,
    done:     false,
    created:  Date.now()
  };

  tasks.unshift(task);
  save();

  // Reset inputs
  taskInput.value = '';
  dueDate.value   = '';
  taskInput.focus();

  render();
  toast('Task added', '#6c63ff');
}

// toggle 
function toggleTask(id) {
  const t = tasks.find(t => t.id === id);
  if(!t)return;

  t.done = !t.done;
  save();
  render();
  toast(t.done?'Marked done ✓':'Marked pending',t.done ? '#00e5a0' : '#ffcf5c');
}

// deletion
function deleteTask(id) {
  const el = taskList.querySelector(`[data-id="${id}"]`);
  if (!el) return;

  el.classList.add('removing');
  el.addEventListener('animationend', () => {
    tasks = tasks.filter(t=>t.id !== id);
    save();
    render();
  }, { once:true });

  toast('Task deleted', '#ff5c72');
}

// cear
function clearDone() {
  const n = tasks.filter(t => t.done).length;
  if (!n) {
    toast('No completed tasks', '#ffcf5c');
    return;
  }
  tasks = tasks.filter(t => !t.done);
  save();
  render();
  toast(`Cleared ${n} task${n>1? 's':''}`,'#ff5c72');
}

// pending data
function dueMeta(due) {
  if (!due) return null;
  const today = new Date();
  today.setHours(0,0,0,0);
  const d    = new Date(due +'T00:00:00');
  const diff = Math.round((d - today) / 86400000);

  if (diff < 0)   return { label: `Overdue by ${-diff}d`, cls: 'overdue' };
  if (diff === 0) return { label: 'Due today',             cls: 'today'   };
  if (diff === 1) return { label: 'Due tomorrow',          cls: ''        };
  return               { label: `Due in ${diff}d`,         cls: ''        };
}

// help vala part
function getVisible() {
  let list = tasks;
  if (filter==='pending')list = list.filter(t => !t.done);
  if (filter==='done')list = list.filter(t =>  t.done);
  if (search) {
    const q=search.toLowerCase();
    list=list.filter(t => t.text.toLowerCase().includes(q));
  }
  return list;
}

// rendering part
function render() {
  const visible = getVisible();
  taskList.innerHTML = '';

  if (visible.length===0) {
    emptyState.classList.add('show');
  } else {
    emptyState.classList.remove('show');

    visible.forEach((t, i) => {
      const el = document.createElement('div');
      el.className          = 'task-item' + (t.done ? ' done' : '');
      el.dataset.id         = t.id;
      el.dataset.p          = t.priority;
      el.style.animationDelay = `${i * 0.035}s`;

      const due = dueMeta(t.due);

      el.innerHTML = `
        <div class="cb">${t.done ? '✓' : ''}</div>
        <div class="task-body">
          <div class="task-text">${escHtml(t.text)}</div>
          <div class="task-meta">
            <span class="p-tag ${t.priority}">${t.priority}</span>
            ${due ? `<span class="due-tag ${due.cls}">📅 ${due.label}</span>` : ''}
          </div>
        </div>
        <button class="del-btn" title="Delete task">×</button>
      `;

      // Events
      el.querySelector('.cb').addEventListener('click', () => toggleTask(t.id));
      el.querySelector('.task-text').addEventListener('click', () => toggleTask(t.id));
      el.querySelector('.del-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(t.id);
      });

      taskList.appendChild(el);
    });
  }

  // Update stats,progress bar
  const total = tasks.length;
  const done  = tasks.filter(t => t.done).length;
  const left  = total - done;
  const pct   = total ? Math.round((done / total) * 100) : 0;

  statTotal.textContent= total;
  statDone.textContent= done;
  statLeft.textContent= left;
  progressFill.style.width=pct+'%';
}

//toast
function toast(msg, color = '#6c63ff') {
  clearTimeout(toastTimer);
  toastMsg.textContent      = msg;
  toastDot.style.background = color;
  toastEl.classList.add('show');
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}


function escHtml(s) {
  return s
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;');
}

//event listeners
addBtn.addEventListener('click', addTask);

taskInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

searchBox.addEventListener('input', (e) => {
  search = e.target.value.trim();
  render();
});

clearDoneBtn.addEventListener('click', clearDone);

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filter = btn.dataset.filter;
    render();
  });
});

// initialization
load();

// Seed sample tasks on first ever visit
if (tasks.length === 0) {
  tasks = [
    {
      id:'s1',
      text:'Hello this is TaskFlow! Click on tasks to mark done, or the × button to delete. You can also add new tasks using the input above. This task is an example of a high priority task with a due date.',
      priority: 'high',
      due:new Date(Date.now() + 86400000).toISOString().split('T')[0],
      done:false,
      created:Date.now() - 3000
    },
    {
      id: 's2',
      text: 'Write your own tasks and manage them efficiently! This is a medium priority task due in 3 days.',
      priority: 'medium',
      due:new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
      done:false,
      created:Date.now() - 2000
    },
    {
      id:'s3',
      text:'This is a low priority task with no due date.It is markes as done to see how the stats and progress bar update!',
      priority:'low',
      due:null,
      done:true,
      created:Date.now()-1000
    }
  ];
  save();
}
render();
