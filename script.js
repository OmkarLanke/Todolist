// Task class for managing individual tasks
class Task {
    constructor(id, text, completed = false, createdAt = new Date()) {
        this.id = id;
        this.text = text;
        this.completed = completed;
        this.createdAt = createdAt;
    }

    toggle() {
        this.completed = !this.completed;
    }

    updateText(newText) {
        this.text = newText.trim();
    }
}

// TodoList class for managing the entire application
class TodoList {
    constructor() {
        this.tasks = [];
        this.nextId = 1;
        this.initializeElements();
        this.loadFromStorage();
        this.attachEventListeners();
        this.render();
    }

    initializeElements() {
        // Input elements
        this.taskInput = document.getElementById('taskInput');
        this.addBtn = document.getElementById('addBtn');
        
        // Stats elements
        this.taskList = document.getElementById('taskList');
        this.taskCount = document.getElementById('taskCount');
        this.clearCompleted = document.getElementById('clearCompleted');
        this.emptyState = document.getElementById('emptyState');
    }

    attachEventListeners() {
        // Add task events
        this.taskInput.addEventListener('input', () => this.handleInputChange());
        this.taskInput.addEventListener('keypress', (e) => this.handleKeyPress(e));
        this.addBtn.addEventListener('click', () => this.addTask());

        // Clear completed tasks
        this.clearCompleted.addEventListener('click', () => this.clearCompletedTasks());
    }

    handleInputChange() {
        const hasText = this.taskInput.value.trim().length > 0;
        this.addBtn.disabled = !hasText;
    }

    handleKeyPress(e) {
        if (e.key === 'Enter' && !this.addBtn.disabled) {
            this.addTask();
        }
    }

    addTask() {
        const text = this.taskInput.value.trim();
        
        // Validate input
        if (!text) {
            this.showError('Please enter a task');
            return;
        }

        // Check for duplicates
        if (this.tasks.some(task => task.text.toLowerCase() === text.toLowerCase())) {
            this.showError('This task already exists');
            return;
        }

        // Create new task
        const task = new Task(this.nextId++, text);
        this.tasks.push(task);
        
        // Clear input and update UI
        this.taskInput.value = '';
        this.addBtn.disabled = true;
        this.saveToStorage();
        this.render();
        
        // Focus back to input
        this.taskInput.focus();
    }

    toggleTask(id) {
        const task = this.tasks.find(task => task.id === id);
        if (task) {
            task.toggle();
            this.saveToStorage();
            this.render();
        }
    }

    deleteTask(id) {
        const taskElement = document.querySelector(`[data-task-id="${id}"]`);
        if (taskElement) {
            taskElement.classList.add('removing');
            setTimeout(() => {
                this.tasks = this.tasks.filter(task => task.id !== id);
                this.saveToStorage();
                this.render();
            }, 300);
        }
    }

    clearCompletedTasks() {
        const completedCount = this.tasks.filter(task => task.completed).length;
        if (completedCount === 0) return;

        // Animate removal of completed tasks
        const completedElements = document.querySelectorAll('.task-item.completed');
        completedElements.forEach((element, index) => {
            setTimeout(() => {
                element.classList.add('removing');
            }, index * 100);
        });

        setTimeout(() => {
            this.tasks = this.tasks.filter(task => !task.completed);
            this.saveToStorage();
            this.render();
        }, completedElements.length * 100 + 300);
    }

    render() {
        this.renderTaskList();
        this.renderStats();
        this.renderEmptyState();
    }

    renderTaskList() {
        this.taskList.innerHTML = '';
        
        this.tasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            this.taskList.appendChild(taskElement);
        });
    }

    createTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.setAttribute('data-task-id', task.id);

        li.innerHTML = `
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="todoList.toggleTask(${task.id})"
            >
            <span class="task-text ${task.completed ? 'completed' : ''}">${this.escapeHtml(task.text)}</span>
            <button 
                class="delete-btn" 
                onclick="todoList.deleteTask(${task.id})"
                title="Delete task"
            >
                ×
            </button>
        `;

        return li;
    }

    renderStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const remainingTasks = totalTasks - completedTasks;

        this.taskCount.textContent = `${remainingTasks} task${remainingTasks !== 1 ? 's' : ''} remaining`;
        this.clearCompleted.disabled = completedTasks === 0;
    }

    renderEmptyState() {
        const hasTasks = this.tasks.length > 0;
        this.emptyState.style.display = hasTasks ? 'none' : 'block';
        this.taskList.style.display = hasTasks ? 'block' : 'none';
    }

    saveToStorage() {
        try {
            localStorage.setItem('todoList', JSON.stringify({
                tasks: this.tasks,
                nextId: this.nextId
            }));
        } catch (error) {
            console.error('Failed to save to localStorage:', error);
        }
    }

    loadFromStorage() {
        try {
            const stored = localStorage.getItem('todoList');
            if (stored) {
                const data = JSON.parse(stored);
                this.tasks = data.tasks.map(taskData => 
                    new Task(taskData.id, taskData.text, taskData.completed, new Date(taskData.createdAt))
                );
                this.nextId = data.nextId || this.tasks.length + 1;
            }
        } catch (error) {
            console.error('Failed to load from localStorage:', error);
            this.tasks = [];
            this.nextId = 1;
        }
    }

    showError(message) {
        // Simple error feedback
        this.taskInput.style.borderColor = 'var(--danger-color)';
        this.taskInput.placeholder = message;
        this.taskInput.value = '';
        
        setTimeout(() => {
            this.taskInput.style.borderColor = 'var(--border-color)';
            this.taskInput.placeholder = 'What needs to be done?';
        }, 3000);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the application
let todoList;
document.addEventListener('DOMContentLoaded', () => {
    todoList = new TodoList();
});