
const API = "/api/tasks";

// HTML elements
const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const message = document.getElementById("message");

// GET: Load all tasks
async function getTasks() {
    try {
        const response = await fetch(API);

        if (!response.ok) {
            throw new Error("Unable to fetch tasks");
        }

        const tasks = await response.json();

        displayTasks(tasks);

    } catch (error) {
        message.innerText = "Something went wrong!";
    }
}

// DISPLAY: Show tasks on page
function displayTasks(tasks) {
    taskList.innerHTML = "";

    if (tasks.length === 0) {
        taskList.innerHTML = `
            <li class="empty-message">No tasks added yet.</li>
        `;
        return;
    }

    tasks.forEach(task => {
        const li = document.createElement("li");
        li.className = "task-item";

        const left = document.createElement("div");
        left.className = "task-left";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        const title = document.createElement("span");
        title.className = "task-title";

        if (task.completed) {
            title.classList.add("done");
        }

        title.innerText = task.title;

        checkbox.addEventListener("change", () => {
            toggleTask(task.id);
        });

        const deleteBtn = document.createElement("button");
        deleteBtn.innerText = "Delete";
        deleteBtn.className = "delete-btn";

        deleteBtn.addEventListener("click", () => {
            deleteTask(task.id);
        });

        left.appendChild(checkbox);
        left.appendChild(title);

        li.appendChild(left);
        li.appendChild(deleteBtn);

        taskList.appendChild(li);
    });
}

// POST: Add a task
async function addTask() {
    const title = taskInput.value;

    try {
        const response = await fetch(API, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ title: title })
        });

        const data = await response.json();

        message.innerText = data.message;

        if (!response.ok) {
            return;
        }

        message.style.color = "green";
        taskInput.value = "";

        getTasks();

    } catch (error) {
        message.innerText = "Unable to add task";
        message.style.color = "red";
    }
}

// PATCH: Mark task as done or undone
async function toggleTask(id) {
    try {
        const response = await fetch(`${API}/${id}`, {
            method: "PATCH"
        });

        if (!response.ok) {
            throw new Error("Unable to update task");
        }

        getTasks();

    } catch (error) {
        message.innerText = "Unable to update task";
        message.style.color = "red";
    }
}

// DELETE: Remove task
async function deleteTask(id) {
    try {
        const response = await fetch(`${API}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete task");
        }

        message.innerText = "Task deleted successfully";
        message.style.color = "green";

        getTasks();

    } catch (error) {
        message.innerText = "Unable to delete task";
        message.style.color = "red";
    }
}

// Add button click
addBtn.addEventListener("click", addTask);

// Press Enter to add task
taskInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        addTask();
    }
});

// Load tasks when page opens
getTasks();
