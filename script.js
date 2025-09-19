// Task class for managing individual tasks
class Task {
    constructor(id, text, completed = false, createdAt = new Date(), priority = 'medium', description = '', dueDate = null) {
        this.id = id;
        this.text = text;
        this.completed = completed;
        this.createdAt = createdAt;
        this.priority = priority;
        this.description = description;
        this.dueDate = dueDate;
    }

    toggle() {
        this.completed = !this.completed;
    }

    updateText(newText) {
        this.text = newText.trim();
    }

    updatePriority(newPriority) {
        this.priority = newPriority;
    }

    updateDescription(newDescription) {
        this.description = newDescription.trim();
    }

    updateDueDate(newDueDate) {
        this.dueDate = newDueDate;
    }

    isOverdue() {
        if (!this.dueDate || this.completed) return false;
        const today = new Date();
        const due = new Date(this.dueDate);
        today.setHours(0, 0, 0, 0);
        due.setHours(0, 0, 0, 0);
        return due < today;
    }

    getDaysUntilDue() {
        if (!this.dueDate) return null;
        const today = new Date();
        const due = new Date(this.dueDate);
        const diffTime = due - today;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays;
    }
}

// TodoList class for managing the entire application
class TodoList {
    constructor() {
        this.tasks = [];
        this.nextId = 1;
        this.selectedTasks = new Set();
        this.filters = {
            priority: 'all',
            status: 'all',
            sortBy: 'created'
        };
        this.initializeElements();
        this.loadFromStorage();
        this.attachEventListeners();
        this.render();
    }

    initializeElements() {
        // Input elements
        this.taskInput = document.getElementById('taskInput');
        this.addBtn = document.getElementById('addBtn');
        
        // Task details elements
        this.taskDetailsSection = document.getElementById('taskDetailsSection');
        this.taskPriority = document.getElementById('taskPriority');
        this.taskDueDate = document.getElementById('taskDueDate');
        this.taskDescription = document.getElementById('taskDescription');
        
        // Filter elements
        this.priorityFilter = document.getElementById('priorityFilter');
        this.statusFilter = document.getElementById('statusFilter');
        this.sortBy = document.getElementById('sortBy');
        
        // Bulk operations elements
        this.bulkOperations = document.getElementById('bulkOperations');
        this.selectedCount = document.getElementById('selectedCount');
        this.selectAllBtn = document.getElementById('selectAllBtn');
        this.markCompleteBtn = document.getElementById('markCompleteBtn');
        this.markPendingBtn = document.getElementById('markPendingBtn');
        this.deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
        
        // Stats elements
        this.taskList = document.getElementById('taskList');
        this.taskCount = document.getElementById('taskCount');
        this.highPriorityCount = document.getElementById('highPriorityCount');
        this.overdueCount = document.getElementById('overdueCount');
        this.clearCompleted = document.getElementById('clearCompleted');
        this.emptyState = document.getElementById('emptyState');
    }

    attachEventListeners() {
        // Add task events
        this.taskInput.addEventListener('input', () => this.handleInputChange());
        this.taskInput.addEventListener('keypress', (e) => this.handleKeyPress(e));
        this.addBtn.addEventListener('click', () => this.addTask());

        // Task details are now always visible

        // Filter events
        this.priorityFilter.addEventListener('change', () => this.handleFilterChange());
        this.statusFilter.addEventListener('change', () => this.handleFilterChange());
        this.sortBy.addEventListener('change', () => this.handleFilterChange());

        // Bulk operations
        this.selectAllBtn.addEventListener('click', () => this.selectAllTasks());
        this.markCompleteBtn.addEventListener('click', () => this.markSelectedComplete());
        this.markPendingBtn.addEventListener('click', () => this.markSelectedPending());
        this.deleteSelectedBtn.addEventListener('click', () => this.deleteSelectedTasks());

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
        const priority = this.taskPriority.value;
        const dueDate = this.taskDueDate.value || null;
        const description = this.taskDescription.value.trim();
        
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
        const task = new Task(this.nextId++, text, false, new Date(), priority, description, dueDate);
        this.tasks.push(task);
        
        // Clear input and update UI
        this.clearTaskInputs();
        this.saveToStorage();
        this.render();
        
        // Focus back to input
        this.taskInput.focus();
    }

    clearTaskInputs() {
        this.taskInput.value = '';
        this.taskPriority.value = 'medium';
        this.taskDueDate.value = '';
        this.taskDescription.value = '';
        this.addBtn.disabled = true;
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
            this.selectedTasks.clear();
            this.saveToStorage();
            this.render();
        }, completedElements.length * 100 + 300);
    }

    // Filter and sort methods
    handleFilterChange() {
        this.filters.priority = this.priorityFilter.value;
        this.filters.status = this.statusFilter.value;
        this.filters.sortBy = this.sortBy.value;
        this.render();
    }

    getFilteredTasks() {
        let filtered = [...this.tasks];

        // Filter by priority
        if (this.filters.priority !== 'all') {
            filtered = filtered.filter(task => task.priority === this.filters.priority);
        }

        // Filter by status
        if (this.filters.status !== 'all') {
            if (this.filters.status === 'pending') {
                filtered = filtered.filter(task => !task.completed);
            } else if (this.filters.status === 'completed') {
                filtered = filtered.filter(task => task.completed);
            } else if (this.filters.status === 'overdue') {
                filtered = filtered.filter(task => task.isOverdue());
            }
        }

        // Sort tasks
        filtered.sort((a, b) => {
            switch (this.filters.sortBy) {
                case 'due':
                    if (!a.dueDate && !b.dueDate) return 0;
                    if (!a.dueDate) return 1;
                    if (!b.dueDate) return -1;
                    return new Date(a.dueDate) - new Date(b.dueDate);
                case 'priority':
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return priorityOrder[b.priority] - priorityOrder[a.priority];
                case 'alphabetical':
                    return a.text.localeCompare(b.text);
                case 'created':
                default:
                    return b.createdAt - a.createdAt;
            }
        });

        return filtered;
    }

    // Bulk operations
    toggleTaskSelection(id) {
        if (this.selectedTasks.has(id)) {
            this.selectedTasks.delete(id);
        } else {
            this.selectedTasks.add(id);
        }
        this.updateBulkOperations();
    }

    selectAllTasks() {
        const visibleTasks = this.getFilteredTasks();
        if (this.selectedTasks.size === visibleTasks.length) {
            this.selectedTasks.clear();
        } else {
            this.selectedTasks.clear();
            visibleTasks.forEach(task => this.selectedTasks.add(task.id));
        }
        this.updateBulkOperations();
        this.render();
    }

    markSelectedComplete() {
        this.selectedTasks.forEach(id => {
            const task = this.tasks.find(task => task.id === id);
            if (task && !task.completed) {
                task.toggle();
            }
        });
        this.selectedTasks.clear();
        this.saveToStorage();
        this.render();
    }

    markSelectedPending() {
        this.selectedTasks.forEach(id => {
            const task = this.tasks.find(task => task.id === id);
            if (task && task.completed) {
                task.toggle();
            }
        });
        this.selectedTasks.clear();
        this.saveToStorage();
        this.render();
    }

    deleteSelectedTasks() {
        if (this.selectedTasks.size === 0) return;

        // Animate removal of selected tasks
        const selectedElements = Array.from(this.selectedTasks).map(id => 
            document.querySelector(`[data-task-id="${id}"]`)
        ).filter(el => el);

        selectedElements.forEach((element, index) => {
            setTimeout(() => {
                element.classList.add('removing');
            }, index * 100);
        });

        setTimeout(() => {
            this.tasks = this.tasks.filter(task => !this.selectedTasks.has(task.id));
            this.selectedTasks.clear();
            this.saveToStorage();
            this.render();
        }, selectedElements.length * 100 + 300);
    }

    updateBulkOperations() {
        const selectedCount = this.selectedTasks.size;
        this.selectedCount.textContent = `${selectedCount} task${selectedCount !== 1 ? 's' : ''} selected`;
        this.bulkOperations.style.display = selectedCount > 0 ? 'flex' : 'none';
    }

    render() {
        this.renderTaskList();
        this.renderStats();
        this.renderEmptyState();
    }

    renderTaskList() {
        this.taskList.innerHTML = '';
        
        const filteredTasks = this.getFilteredTasks();
        filteredTasks.forEach(task => {
            const taskElement = this.createTaskElement(task);
            this.taskList.appendChild(taskElement);
        });
    }

    createTaskElement(task) {
        const li = document.createElement('li');
        const isSelected = this.selectedTasks.has(task.id);
        const isOverdue = task.isOverdue();
        const daysUntilDue = task.getDaysUntilDue();
        
        li.className = `task-item ${task.completed ? 'completed' : ''} ${isSelected ? 'selected' : ''} ${task.priority}-priority ${isOverdue ? 'overdue' : ''}`;
        li.setAttribute('data-task-id', task.id);

        const dueDateText = task.dueDate ? this.formatDueDate(task.dueDate, daysUntilDue, isOverdue) : '';
        const descriptionHtml = task.description ? `
            <div class="task-description ${isSelected ? 'expanded' : ''}">
                ${this.escapeHtml(task.description)}
            </div>
            <button class="task-description-toggle" onclick="todoList.toggleDescription(${task.id})">
                ${isSelected ? 'Show less' : 'Show more'}
            </button>
        ` : '';

        li.innerHTML = `
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="todoList.toggleTask(${task.id})"
            >
            <div class="task-content">
                <div class="task-header">
                    <span class="task-text ${task.completed ? 'completed' : ''}">${this.escapeHtml(task.text)}</span>
                    <span class="task-priority ${task.priority}">${task.priority}</span>
                </div>
                ${dueDateText ? `<div class="task-due-date ${isOverdue ? 'overdue' : ''}">📅 ${dueDateText}</div>` : ''}
                ${descriptionHtml}
            </div>
            <div class="task-actions">
                <input 
                    type="checkbox" 
                    class="task-select-checkbox" 
                    ${isSelected ? 'checked' : ''}
                    onchange="todoList.toggleTaskSelection(${task.id})"
                    title="Select task"
                >
                <button 
                    class="delete-btn" 
                    onclick="todoList.deleteTask(${task.id})"
                    title="Delete task"
                >
                    ×
                </button>
            </div>
        `;

        return li;
    }

    formatDueDate(dueDate, daysUntilDue, isOverdue) {
        const date = new Date(dueDate);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        if (isOverdue) {
            return `Overdue (${date.toLocaleDateString()})`;
        } else if (daysUntilDue === 0) {
            return 'Due today';
        } else if (daysUntilDue === 1) {
            return 'Due tomorrow';
        } else if (daysUntilDue <= 7) {
            return `Due in ${daysUntilDue} days`;
        } else {
            return `Due ${date.toLocaleDateString()}`;
        }
    }

    toggleDescription(id) {
        const taskElement = document.querySelector(`[data-task-id="${id}"]`);
        const description = taskElement.querySelector('.task-description');
        const toggle = taskElement.querySelector('.task-description-toggle');
        
        if (description && toggle) {
            description.classList.toggle('expanded');
            toggle.textContent = description.classList.contains('expanded') ? 'Show less' : 'Show more';
        }
    }

    renderStats() {
        const totalTasks = this.tasks.length;
        const completedTasks = this.tasks.filter(task => task.completed).length;
        const remainingTasks = totalTasks - completedTasks;
        const highPriorityTasks = this.tasks.filter(task => task.priority === 'high' && !task.completed).length;
        const overdueTasks = this.tasks.filter(task => task.isOverdue()).length;

        this.taskCount.textContent = `${remainingTasks} task${remainingTasks !== 1 ? 's' : ''} remaining`;
        this.highPriorityCount.textContent = `${highPriorityTasks} high priority`;
        this.overdueCount.textContent = `${overdueTasks} overdue`;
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
                    new Task(
                        taskData.id, 
                        taskData.text, 
                        taskData.completed, 
                        new Date(taskData.createdAt),
                        taskData.priority || 'medium',
                        taskData.description || '',
                        taskData.dueDate || null
                    )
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
        // Simple error feedback - could be enhanced with a toast notification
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
