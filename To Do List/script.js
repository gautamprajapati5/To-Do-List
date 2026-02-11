// Full-featured task manager using LocalStorage

const STORAGE_KEY = "tasks";

let tasks = [];
let currentFilter = "all"; // all | completed | pending
let searchQuery = "";
let sortMode = "date-desc"; // date-desc | date-asc | priority-high | priority-low

// ---------- Storage helpers ----------

function loadTasks() {
  let stored = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

  // Normalize old data (without id / status / priority)
  stored = stored.map((t, index) => ({
    id: t.id != null ? t.id : Date.now() + index,
    text: t.text || "",
    status: t.status === "completed" ? "completed" : "pending",
    priority: t.priority || "medium",
    createdAt: t.createdAt || new Date().toISOString()
  }));

  localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  return stored;
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// ---------- Utility helpers ----------

function isMainPage() {
  return document.getElementById("taskListMain") !== null;
}

function isViewPage() {
  return document.getElementById("taskList") !== null;
}

function getFilteredAndSortedTasks() {
  let list = [...tasks];

  // Search by title
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    list = list.filter(t => t.text.toLowerCase().includes(q));
  }

  // Filter by status
  if (currentFilter === "completed") {
    list = list.filter(t => t.status === "completed");
  } else if (currentFilter === "pending") {
    list = list.filter(t => t.status === "pending");
  }

  // Sort
  list.sort((a, b) => {
    if (sortMode === "date-asc") {
      return new Date(a.createdAt) - new Date(b.createdAt);
    }
    if (sortMode === "date-desc") {
      return new Date(b.createdAt) - new Date(a.createdAt);
    }

    const priorityRank = { high: 3, medium: 2, low: 1 };

    if (sortMode === "priority-high") {
      return priorityRank[b.priority] - priorityRank[a.priority];
    }
    if (sortMode === "priority-low") {
      return priorityRank[a.priority] - priorityRank[b.priority];
    }

    return 0;
  });

  return list;
}

// ---------- Rendering ----------

function renderMainList() {
  const container = document.getElementById("taskListMain");
  if (!container) return;

  const list = getFilteredAndSortedTasks();

  container.innerHTML = "";

  if (list.length === 0) {
    container.innerHTML = "<p>No tasks found.</p>";
    return;
  }

  list.forEach(task => {
    const div = document.createElement("div");
    div.className = "task-card" + (task.status === "completed" ? " completed" : "");

    div.innerHTML = `
      <div class="task-main-row">
        <input type="checkbox" class="task-toggle" ${task.status === "completed" ? "checked" : ""}>
        <span class="task-title">${task.text}</span>
      </div>
      <div class="task-meta-row">
        <span class="task-priority">Priority: ${task.priority}</span>
        <small class="task-date">${new Date(task.createdAt).toLocaleString()}</small>
      </div>
      <div class="task-actions-row">
        <button class="edit-btn">Edit</button>
        <button class="delete-btn">Delete</button>
      </div>
    `;

    // Toggle complete / pending
    div.querySelector(".task-toggle").addEventListener("change", () => {
      toggleTaskStatus(task.id);
    });

    // Edit
    div.querySelector(".edit-btn").addEventListener("click", () => {
      editTask(task.id);
    });

    // Delete with confirmation
    div.querySelector(".delete-btn").addEventListener("click", () => {
      deleteTask(task.id);
    });

    container.appendChild(div);
  });
}

function renderViewList() {
  const container = document.getElementById("taskList");
  if (!container) return;

  const list = [...tasks];

  container.innerHTML = "";

  if (list.length === 0) {
    container.innerHTML = "<p>No tasks added yet.</p>";
    return;
  }

  list
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .forEach(task => {
      const div = document.createElement("div");
      div.className = "task-card" + (task.status === "completed" ? " completed" : "");
      div.innerHTML = `
        <strong>${task.text}</strong><br>
        <small>Priority: ${task.priority} | ${new Date(task.createdAt).toLocaleString()}</small>
      `;
      container.appendChild(div);
    });
}

// ---------- Core actions ----------

function addTask() {
  const input = document.getElementById("taskInput");
  const message = document.getElementById("message");
  if (!input || !message) return;

  const taskText = input.value.trim();
  const prioritySelect = document.getElementById("taskPriority");
  const priority = prioritySelect ? prioritySelect.value : "medium";

  if (taskText === "") {
    message.style.color = "red";
    message.innerText = "Please enter a task.";
    return;
  }

  const newTask = {
    id: Date.now(),
    text: taskText,
    status: "pending",
    priority,
    createdAt: new Date().toISOString()
  };

  tasks.push(newTask);
  saveTasks();

  input.value = "";
  input.focus();

  message.style.color = "green";
  message.innerText = "Task added successfully!";

  renderMainList();
}

function toggleTaskStatus(id) {
  tasks = tasks.map(t =>
    t.id === id ? { ...t, status: t.status === "completed" ? "pending" : "completed" } : t
  );
  saveTasks();
  renderMainList();
  renderViewList();
}

function editTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const updatedText = window.prompt("Edit task title", task.text);
  if (!updatedText) return;

  const trimmed = updatedText.trim();
  if (!trimmed) return;

  task.text = trimmed;
  saveTasks();
  renderMainList();
  renderViewList();
}

function deleteTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const ok = window.confirm(`Delete task: "${task.text}"?`);
  if (!ok) return;

  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderMainList();
  renderViewList();
}

function clearCompletedTasks() {
  const hasCompleted = tasks.some(t => t.status === "completed");
  if (!hasCompleted) return;

  const ok = window.confirm("Clear all completed tasks?");
  if (!ok) return;

  tasks = tasks.filter(t => t.status !== "completed");
  saveTasks();
  renderMainList();
  renderViewList();
}

// ---------- Initialization & events ----------

function initMainPageControls() {
  const searchInput = document.getElementById("searchInput");
  const filterSelect = document.getElementById("filterSelect");
  const sortSelect = document.getElementById("sortSelect");
  const clearCompletedBtn = document.getElementById("clearCompletedBtn");

  if (searchInput) {
    searchInput.addEventListener("input", e => {
      searchQuery = e.target.value || "";
      renderMainList();
    });
  }

  if (filterSelect) {
    filterSelect.addEventListener("change", e => {
      currentFilter = e.target.value;
      renderMainList();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", e => {
      sortMode = e.target.value;
      renderMainList();
    });
  }

  if (clearCompletedBtn) {
    clearCompletedBtn.addEventListener("click", () => {
      clearCompletedTasks();
    });
  }
}

function init() {
  tasks = loadTasks();

  if (isMainPage()) {
    initMainPageControls();
    renderMainList();
  }

  if (isViewPage()) {
    renderViewList();
  }
}

// Run initialization after script loads
init();
