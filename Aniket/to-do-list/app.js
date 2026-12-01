
const express = require("express");

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.static("public"));

// Temporary backend storage
let tasks = [];
let nextId = 1;

// GET: Fetch all tasks
app.get("/api/tasks", (req, res) => {
    res.json(tasks);
});

// POST: Add a new task
app.post("/api/tasks", (req, res) => {
    const { title } = req.body;

    // Check empty task
    if (!title || !title.trim()) {
        return res.status(400).json({
            message: "Task cannot be empty"
        });
    }

    // Normalize task for duplicate checking
    const normalizedTitle = title.trim().replace(/\s+/g, " ").toLowerCase();

    const existingTask = tasks.find(task =>
        task.title.trim().replace(/\s+/g, " ").toLowerCase() === normalizedTitle
    );

    // Check duplicate task
    if (existingTask) {
        return res.status(409).json({
            message: "Task already exists"
        });
    }

    // Create task
    const newTask = {
        id: nextId++,
        title: title.trim().replace(/\s+/g, " "),
        completed: false
    };

    tasks.push(newTask);

    res.status(201).json({
        message: "Task added successfully",
        task: newTask
    });
});

// PATCH: Mark task as done or undone
app.patch("/api/tasks/:id", (req, res) => {
    const id = Number(req.params.id);

    const task = tasks.find(task => task.id === id);

    if (!task) {
        return res.status(404).json({
            message: "Task not found"
        });
    }

    task.completed = !task.completed;

    res.json({
        message: "Task updated successfully",
        task: task
    });
});

// DELETE: Delete a task
app.delete("/api/tasks/:id", (req, res) => {
    const id = Number(req.params.id);

    const taskIndex = tasks.findIndex(task => task.id === id);

    if (taskIndex === -1) {
        return res.status(404).json({
            message: "Task not found"
        });
    }

    tasks.splice(taskIndex, 1);

    res.json({
        message: "Task deleted successfully"
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
