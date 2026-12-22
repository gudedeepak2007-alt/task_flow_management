
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskDate = document.getElementById("taskDate");
const taskList = document.getElementById("taskList");
const submitButton = document.getElementById("submitButton");
const cancelButton = document.getElementById("cancelButton");
const formHeading = document.getElementById("formHeading");
const searchInput = document.getElementById("searchInput");

let tasks = [];
let editingId = null;
let currentFilter = "all";
let searchQuery = "";

async function apiRequest(url, method = "GET", data = null) {
    const options = {
        method,
        headers: {
            "Content-Type": "application/json"
        }
    };

    if (data !== null) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Something went wrong");
    }

    return result;
}

async function loadTasks() {
    try {
        tasks = await apiRequest("/api/tasks");
        displayTasks();
    } catch (error) {
        console.error(error);
        taskList.textContent = "Unable to load tasks. Please refresh.";
    }
}

function updateSummary() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => Boolean(task.completed)
    ).length;

    const pending = total - completed;

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("completedTasks").textContent = completed;

    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("progressPercentage").textContent =
        percentage + "%";

    document.getElementById("progressBar").style.width =
        percentage + "%";
}

function displayTasks() {
    taskList.innerHTML = "";

    const filteredTasks = tasks.filter(task => {
        const matchesFilter =
            currentFilter === "all" ||
            (currentFilter === "pending" && !Boolean(task.completed)) ||
            (currentFilter === "completed" && Boolean(task.completed));

        const matchesSearch =
            task.title.toLowerCase().includes(searchQuery) ||
            (task.description || "").toLowerCase().includes(searchQuery);

        return matchesFilter && matchesSearch;
    });

    if (filteredTasks.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "No matching tasks found!";
        taskList.appendChild(empty);
    }

    filteredTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "task-card";

        if (task.completed) {
            card.classList.add("completed");
        }

        const heading = document.createElement("h3");
        heading.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            task.description || "No description provided";

        const date = document.createElement("p");
        date.textContent =
            "Due date: " + (task.due_date || "Not set");

        const status = document.createElement("p");
        status.textContent =
            "Status: " + (task.completed ? "Completed" : "Pending");

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const completeButton = document.createElement("button");
        completeButton.className = "complete-btn";
        completeButton.textContent =
            task.completed ? "Mark Pending" : "Complete";

        completeButton.addEventListener("click", async () => {
            try {
                await apiRequest(`/api/tasks/${task.id}`, "PUT", {
                    title: task.title,
                    description: task.description,
                    date: task.due_date,
                    completed: !Boolean(task.completed)
                });

                await loadTasks();
            } catch (error) {
                alert(error.message);
            }
        });

        const editButton = document.createElement("button");
        editButton.className = "edit-btn";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            taskTitle.value = task.title;
            taskDescription.value = task.description || "";
            taskDate.value = task.due_date || "";

            editingId = task.id;

            submitButton.textContent = "Update Task";
            formHeading.textContent = "Edit Task";
            cancelButton.hidden = false;

            taskTitle.focus();

            taskForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        });

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", async () => {
            if (!confirm("Are you sure you want to delete this task?")) {
                return;
            }

            try {
                await apiRequest(`/api/tasks/${task.id}`, "DELETE");
                await loadTasks();
            } catch (error) {
                alert(error.message);
            }
        });

        actions.append(
            completeButton,
            editButton,
            deleteButton
        );

        card.append(
            heading,
            description,
            date,
            status,
            actions
        );

        taskList.appendChild(card);
    });

    updateSummary();
}

taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = taskTitle.value.trim();

    if (!title) {
        alert("Please enter a task title!");
        return;
    }

    const data = {
        title,
        description: taskDescription.value.trim(),
        date: taskDate.value
    };

    try {
        if (editingId !== null) {
            const oldTask = tasks.find(
                task => task.id === editingId
            );

            if (!oldTask) {
                throw new Error("Task not found.");
            }

            await apiRequest(`/api/tasks/${editingId}`, "PUT", {
                ...data,
                completed: Boolean(oldTask.completed)
            });

            resetForm();
        } else {
            await apiRequest("/api/tasks", "POST", data);
        }

        taskForm.reset();
        await loadTasks();
    } catch (error) {
        alert(error.message);
    }
});

cancelButton.addEventListener("click", () => {
    taskForm.reset();
    resetForm();
});

function resetForm() {
    editingId = null;
    submitButton.textContent = "+ Add Task";
    formHeading.textContent = "Add New Task";
    cancelButton.hidden = true;
}

document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        document.querySelectorAll(".filter-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        displayTasks();
    });
});

searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    displayTasks();
});

loadTasks();
