// Teacher Dashboard Module

// State
let user = null;
let classes = [];
let students = [];
let selectedClass = null;
let selectedMonth = getCurrentMonthName();
let activeTab = 'dashboard';

// Helper function to get current month name
function getCurrentMonthName() {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[new Date().getMonth()];
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    user = checkAuth('teacher');
    if (!user) return;

    // Load user data
    document.getElementById('user-name').textContent = user.name;

    // Load classes and students from API
    await loadClasses();
    await loadStudents();

    // Initialize UI
    initializeMonthSelector();
    renderClassButtons();
    renderStats();
    renderStudentsTable();
    renderClassesGrid();
    renderManageUsers();

    // Event listeners
    document.getElementById('logout-btn').addEventListener('click', logout);
    document.getElementById('export-report-btn').addEventListener('click', exportReport);
    document.getElementById('add-user-btn').addEventListener('click', () => openModal('add-user-modal'));
    document.getElementById('add-class-btn').addEventListener('click', () => openModal('add-class-modal'));
    document.getElementById('add-task-btn').addEventListener('click', () => openTaskModal());

    // Tab switching
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // Modal close buttons
    document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal');
            if (modal) closeModal(modal.id);
        });
    });

    // Forms
    document.getElementById('add-user-form').addEventListener('submit', handleAddUser);
    document.getElementById('add-class-form').addEventListener('submit', handleAddClass);
    document.getElementById('edit-student-form').addEventListener('submit', handleEditStudent);
    document.getElementById('task-form').addEventListener('submit', handleTaskSubmit);
    document.getElementById('month-select').addEventListener('change', async (e) => {
        selectedMonth = e.target.value;
        await loadStudents(); // Reload students with new month data
        renderStats();
        renderStudentsTable();
    });
});

// Load classes from API
async function loadClasses() {
    try {
        const response = await fetch('/api/teacher/classes', {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            classes = data.classes.map(c => ({ id: c.id, name: c.name, studentCount: c.studentCount }));
            if (classes.length > 0 && !selectedClass) {
                selectedClass = classes[0].name;
            }
        }
    } catch (error) {
        console.error('Error loading classes:', error);
    }
}

// Load students from API
async function loadStudents() {
    try {
        const currentDate = new Date();
        const year = currentDate.getFullYear();
        const monthNumber = getMonthNumber(selectedMonth);
        
        const response = await fetch(`/api/teacher/students?month=${monthNumber}&year=${year}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            students = data.students;
        }
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

// Helper function to convert month name to number
function getMonthNumber(monthName) {
    const months = {
        'January': 1, 'February': 2, 'March': 3, 'April': 4,
        'May': 5, 'June': 6, 'July': 7, 'August': 8,
        'September': 9, 'October': 10, 'November': 11, 'December': 12
    };
    return months[monthName] || new Date().getMonth() + 1;
}

// Initialize month selector with current month
function initializeMonthSelector() {
    const monthSelect = document.getElementById('month-select');
    if (monthSelect) {
        monthSelect.value = selectedMonth;
    }
}

function renderClassButtons() {
    const container = document.getElementById('class-buttons');
    const selectEl = document.getElementById('new-user-class');
    
    container.innerHTML = '';
    selectEl.innerHTML = '';

    classes.forEach(cls => {
        const className = cls.name || cls;
        
        // Filter buttons
        const btn = document.createElement('button');
        btn.className = `class-btn ${className === selectedClass ? 'active' : ''}`;
        btn.textContent = className;
        btn.addEventListener('click', () => {
            selectedClass = className;
            renderClassButtons();
            renderStats();
            renderStudentsTable();
        });
        container.appendChild(btn);

        // Select options
        const option = document.createElement('option');
        option.value = className;
        option.textContent = className;
        selectEl.appendChild(option);
    });
}

function renderStats() {
    const classStudents = students.filter(s => s.class === selectedClass);
    // Use dynamic total tasks from the first student (they should all have the same totalTasks)
    const totalTasks = classStudents.length > 0 ? (classStudents[0].totalTasks || 15) : 15;
    const avgDailyTasks = classStudents.length > 0 
        ? Math.round(classStudents.reduce((sum, s) => sum + (s.dailyChecklistCount || 0), 0) / classStudents.length) 
        : 0;
    const avgPercentage = totalTasks > 0 ? Math.round((avgDailyTasks / totalTasks) * 100) : 0;
    const activeCount = classStudents.filter(s => (s.dailyChecklistCount || 0) > 0).length;

    document.getElementById('total-students').textContent = classStudents.length;
    document.getElementById('stat-class').textContent = selectedClass || 'All';
    document.getElementById('class-average').textContent = `${avgPercentage}%`;
    document.getElementById('active-students').textContent = activeCount;
}

function renderStudentsTable() {
    const tbody = document.getElementById('students-table-body');
    const classStudents = students.filter(s => s.class === selectedClass);
    
    tbody.innerHTML = '';

    if (classStudents.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem;">No students in this class yet.</td></tr>';
        return;
    }

    classStudents.forEach(student => {
        const tr = document.createElement('tr');
        
        const lastActive = new Date(student.lastActive).toLocaleDateString();
        
        // Show daily checklist count instead of monthly progress
        const dailyCount = student.dailyChecklistCount || 0;
        const totalTasks = student.totalTasks || checklistTasks.length || 15; // Dynamic task count
        const dailyPercentage = totalTasks > 0 ? Math.round((dailyCount / totalTasks) * 100) : 0;
        const dailyColor = getProgressColor(dailyPercentage);
        const dailyBarColor = getProgressBarColor(dailyPercentage);

        tr.innerHTML = `
            <td>${student.name}</td>
            <td>${student.email}</td>
            <td>
                <div class="progress-bar-container">
                    <div class="daily-checklist-count">
                        <span class="checklist-count">${dailyCount}/${totalTasks} (${dailyPercentage}%)</span>
                        <span class="checklist-label">Today's Tasks</span>
                    </div>
                </div>
            </td>
            <td>${lastActive}</td>
            <td class="text-right">
                <button class="btn btn-success check-details-btn" data-student-id="${student.id}" data-student-name="${student.name}" data-student-email="${student.email}" data-student-class="${student.class}" style="padding: 0.5rem 1rem; font-size: 0.75rem;">
                    Check Details
                </button>
            </td>
        `;
        
        // Add event listener for check details button
        const checkDetailsBtn = tr.querySelector('.check-details-btn');
        checkDetailsBtn.addEventListener('click', () => {
            openStudentDetailsModal(student.id, student.name, student.email, student.class);
        });
        
        tbody.appendChild(tr);
    });
}

function getProgressColor(progress) {
    if (progress >= 90) return 'green';
    if (progress >= 80) return 'blue';
    if (progress >= 70) return 'yellow';
    return 'red';
}

function getProgressBarColor(progress) {
    if (progress >= 90) return 'green';
    if (progress >= 80) return 'blue';
    if (progress >= 70) return 'yellow';
    return 'red';
}

function renderClassesGrid() {
    const grid = document.getElementById('classes-grid');
    grid.innerHTML = '';

    classes.forEach(cls => {
        const className = cls.name || cls;
        const studentCount = cls.studentCount || 0;
        
        const card = document.createElement('div');
        card.className = 'class-card';
        card.innerHTML = `
            <div class="class-card-header">
                <div>
                    <h3 class="class-card-title">${className}</h3>
                    <p class="class-card-subtitle">Class created</p>
                </div>
                ${classes.length > 1 ? `
                    <button class="class-delete-btn" data-class="${className}" data-id="${cls.id}">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                ` : ''}
            </div>
            <div class="class-stat">
                <p class="class-stat-label">Students</p>
                <p class="class-stat-value">${studentCount}</p>
            </div>
        `;

        const deleteBtn = card.querySelector('.class-delete-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => handleDeleteClass(cls.id, className));
        }

        grid.appendChild(card);
    });
}

function renderManageUsers() {
    const container = document.getElementById('manage-users-content');
    
    if (students.length === 0) {
        container.innerHTML = '<div class="empty-state">No students created yet. Click "Add New Student" to create accounts.</div>';
        return;
    }

    // Group students by class
    const studentsByClass = {};
    students.forEach(student => {
        const className = student.class || 'Unassigned';
        if (!studentsByClass[className]) {
            studentsByClass[className] = [];
        }
        studentsByClass[className].push(student);
    });

    let html = '';
    Object.keys(studentsByClass).sort().forEach(className => {
        const classStudents = studentsByClass[className];
        html += `
            <div class="students-list-section">
                <h4 class="students-list-title">${className} (${classStudents.length} student${classStudents.length !== 1 ? 's' : ''})</h4>
                <div class="students-list">
        `;
        
        classStudents.forEach(student => {
            html += `
                <div class="student-item">
                    <div class="student-info">
                        <div class="student-avatar">${student.name.charAt(0).toUpperCase()}</div>
                        <div>
                            <p class="student-name">${student.name}</p>
                            <p class="student-email">${student.email}</p>
                        </div>
                    </div>
                    <div class="student-meta">
                        <span class="student-class-badge">${student.class}</span>
                        <div class="student-actions">
                            <button class="btn-icon-action edit-student-btn" data-id="${student.id}" data-name="${student.name}" data-email="${student.email}" data-class="${student.class}" title="Edit Student">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                </svg>
                            </button>
                            <button class="btn-icon-action delete-student-btn" data-id="${student.id}" data-name="${student.name}" title="Delete Student">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                    <line x1="10" y1="11" x2="10" y2="17"></line>
                                    <line x1="14" y1="11" x2="14" y2="17"></line>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
    
    // Add event listeners for edit and delete buttons
    document.querySelectorAll('.edit-student-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const button = e.currentTarget;
            const studentId = button.dataset.id;
            const studentName = button.dataset.name;
            const studentEmail = button.dataset.email;
            const studentClass = button.dataset.class;
            openEditStudentModal(studentId, studentName, studentEmail, studentClass);
        });
    });
    
    document.querySelectorAll('.delete-student-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const button = e.currentTarget;
            const studentId = button.dataset.id;
            const studentName = button.dataset.name;
            handleDeleteStudent(studentId, studentName);
        });
    });
}

function switchTab(tabName) {
    activeTab = tabName;

    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
        if (tab.dataset.tab === tabName) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        if (content.id === `${tabName}-tab`) {
            content.classList.add('active');
        } else {
            content.classList.remove('active');
        }
    });

    // Load data for specific tabs
    if (tabName === 'manage-checklist') {
        loadChecklistTasks();
    }
}

function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

async function handleAddUser(e) {
    e.preventDefault();
    
    const name = document.getElementById('new-user-name').value;
    const email = document.getElementById('new-user-email').value;
    const password = document.getElementById('new-user-password').value;
    const userClass = document.getElementById('new-user-class').value;

    if (!name || !email || !password) {
        notify.warning('Please fill in all required fields', 'Missing Information');
        return;
    }

    try {
        const response = await fetch('/api/teacher/students', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                name,
                email,
                password,
                class: userClass
            })
        });

        const data = await response.json();

        if (response.ok) {
            notify.success(`Student "${name}" has been created successfully in ${userClass} class`, 'Student Created');
            
            // Reload students
            await loadStudents();
            await loadClasses();
            renderStats();
            renderStudentsTable();
            renderClassesGrid();
            renderManageUsers();
            
            // Reset form
            e.target.reset();
            closeModal('add-user-modal');
        } else {
            notify.error(data.error || 'Failed to create student', 'Creation Failed');
        }
    } catch (error) {
        console.error('Error creating student:', error);
        notify.error('Failed to create student. Please try again.', 'Error');
    }
}

async function handleAddClass(e) {
    e.preventDefault();
    
    const className = document.getElementById('new-class-name').value.trim();

    if (!className) {
        notify.warning('Please enter a class name', 'Missing Information');
        return;
    }

    try {
        const response = await fetch('/api/teacher/classes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ name: className })
        });

        const data = await response.json();

        if (response.ok) {
            notify.success(`Class "${className}" has been added successfully`, 'Class Created');
            
            // Reload classes
            await loadClasses();
            renderClassButtons();
            renderClassesGrid();
            
            // Reset form
            e.target.reset();
            closeModal('add-class-modal');
        } else {
            notify.error(data.error || 'Failed to create class', 'Creation Failed');
        }
    } catch (error) {
        console.error('Error creating class:', error);
        notify.error('Failed to create class. Please try again.', 'Error');
    }
}

async function handleDeleteClass(classId, className) {
    if (classes.length <= 1) {
        notify.warning('You must have at least one class', 'Cannot Delete');
        return;
    }

    if (!confirm(`Are you sure you want to delete the "${className}" class?`)) {
        return;
    }

    try {
        const response = await fetch(`/api/teacher/classes/${classId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            notify.success(`Class "${className}" has been deleted`, 'Class Deleted');
            
            // Reload classes
            await loadClasses();
            
            if (selectedClass === className) {
                selectedClass = classes.length > 0 ? classes[0].name : null;
            }
            
            renderClassButtons();
            renderClassesGrid();
            renderStats();
            renderStudentsTable();
        } else {
            notify.error(data.error || 'Failed to delete class', 'Deletion Failed');
        }
    } catch (error) {
        console.error('Error deleting class:', error);
        notify.error('Failed to delete class. Please try again.', 'Error');
    }
}

function exportReport() {
    const classStudents = students.filter(s => s.class === selectedClass);
    let csv = 'Name,Email,Class,Monthly Progress (%),Last Active\n';

    classStudents.forEach(student => {
        const lastActive = new Date(student.lastActive).toLocaleDateString();
        csv += `"${student.name}","${student.email}","${student.class}",${student.monthlyProgress},"${lastActive}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${selectedClass}_${selectedMonth}_Report.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Open edit student modal
function openEditStudentModal(studentId, studentName, studentEmail, studentClass) {
    // Populate form fields
    document.getElementById('edit-student-id').value = studentId;
    document.getElementById('edit-student-name').value = studentName;
    document.getElementById('edit-student-email').value = studentEmail;
    document.getElementById('edit-student-password').value = '';
    
    // Populate class dropdown
    const selectEl = document.getElementById('edit-student-class');
    selectEl.innerHTML = '';
    classes.forEach(cls => {
        const option = document.createElement('option');
        option.value = cls.name;
        option.textContent = cls.name;
        if (cls.name === studentClass) {
            option.selected = true;
        }
        selectEl.appendChild(option);
    });
    
    openModal('edit-student-modal');
}

// Handle edit student form submission
async function handleEditStudent(e) {
    e.preventDefault();
    
    const studentId = document.getElementById('edit-student-id').value;
    const name = document.getElementById('edit-student-name').value;
    const email = document.getElementById('edit-student-email').value;
    const password = document.getElementById('edit-student-password').value;
    const userClass = document.getElementById('edit-student-class').value;

    if (!name || !email) {
        notify.warning('Please fill in all required fields', 'Missing Information');
        return;
    }

    try {
        const updateData = {
            name,
            email,
            class: userClass
        };
        
        // Only include password if it's provided
        if (password && password.trim() !== '') {
            updateData.password = password;
        }

        const response = await fetch(`/api/teacher/students/${studentId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(updateData)
        });

        const data = await response.json();

        if (response.ok) {
            notify.success(`Student "${name}" has been updated successfully`, 'Student Updated');
            
            // Reload students
            await loadStudents();
            await loadClasses();
            renderStats();
            renderStudentsTable();
            renderClassesGrid();
            renderManageUsers();
            
            // Reset form and close modal
            e.target.reset();
            closeModal('edit-student-modal');
        } else {
            notify.error(data.error || 'Failed to update student', 'Update Failed');
        }
    } catch (error) {
        console.error('Error updating student:', error);
        notify.error('Failed to update student. Please try again.', 'Error');
    }
}

// Handle delete student
async function handleDeleteStudent(studentId, studentName) {
    if (!confirm(`Are you sure you want to delete student "${studentName}"?\n\nThis action cannot be undone.`)) {
        return;
    }

    try {
        const response = await fetch(`/api/teacher/students/${studentId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });

        const data = await response.json();

        if (response.ok) {
            notify.success(`Student "${studentName}" has been deleted`, 'Student Deleted');
            
            // Reload students
            await loadStudents();
            await loadClasses();
            renderStats();
            renderStudentsTable();
            renderClassesGrid();
            renderManageUsers();
        } else {
            notify.error(data.error || 'Failed to delete student', 'Deletion Failed');
        }
    } catch (error) {
        console.error('Error deleting student:', error);
        notify.error('Failed to delete student. Please try again.', 'Error');
    }
}

// Student Details Modal
let currentStudentDetails = null;
let currentViewMode = 'month';
let currentPeriod = null;

async function openStudentDetailsModal(studentId, studentName, studentEmail, studentClass) {
    currentStudentDetails = { id: studentId, name: studentName, email: studentEmail, class: studentClass };
    
    // Set modal header
    document.getElementById('student-details-name').textContent = studentName;
    document.getElementById('student-details-info').textContent = `${studentEmail} • ${studentClass}`;
    
    // Initialize with current month (use 1-based month for consistency)
    const now = new Date();
    currentPeriod = { year: now.getFullYear(), month: now.getMonth() + 1 };
    currentViewMode = 'month';
    
    // Setup filter buttons
    setupDetailsFilters();
    
    // Load and display checklist data
    await loadStudentChecklistDetails();
    
    openModal('student-details-modal');
}

function setupDetailsFilters() {
    // View mode buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentViewMode = e.target.dataset.view;
            
            // Initialize current period based on view mode
            const now = new Date();
            if (currentViewMode === 'month') {
                currentPeriod = { year: now.getFullYear(), month: now.getMonth() + 1 };
            } else if (currentViewMode === 'week') {
                currentPeriod = { year: now.getFullYear(), week: getWeekNumber(now) };
            } else if (currentViewMode === 'day') {
                currentPeriod = { date: now.toISOString().split('T')[0] };
            }
            
            populatePeriodSelect();
            loadStudentChecklistDetails();
        });
    });
    
    // Period select
    populatePeriodSelect();
    document.getElementById('details-period-select').addEventListener('change', (e) => {
        const value = e.target.value;
        if (currentViewMode === 'month') {
            const [year, month] = value.split('-');
            currentPeriod = { year: parseInt(year), month: parseInt(month) };
        } else if (currentViewMode === 'week') {
            const [year, week] = value.split('-W');
            currentPeriod = { year: parseInt(year), week: parseInt(week) };
        } else if (currentViewMode === 'day') {
            currentPeriod = { date: value };
        }
        loadStudentChecklistDetails();
    });
}

function populatePeriodSelect() {
    const select = document.getElementById('details-period-select');
    select.innerHTML = '';
    
    const now = new Date();
    
    if (currentViewMode === 'month') {
        // Last 12 months
        for (let i = 0; i < 12; i++) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const option = document.createElement('option');
            const monthName = date.toLocaleString('default', { month: 'long', year: 'numeric' });
            option.value = `${date.getFullYear()}-${date.getMonth() + 1}`; // Use 1-based month
            option.textContent = monthName;
            if (i === 0) option.selected = true;
            select.appendChild(option);
        }
    } else if (currentViewMode === 'week') {
        // Last 12 weeks
        for (let i = 0; i < 12; i++) {
            const date = new Date(now.getTime() - (i * 7 * 24 * 60 * 60 * 1000));
            const weekNum = getWeekNumber(date);
            const option = document.createElement('option');
            option.value = `${date.getFullYear()}-W${weekNum}`;
            option.textContent = `Week ${weekNum}, ${date.getFullYear()}`;
            if (i === 0) option.selected = true;
            select.appendChild(option);
        }
    } else if (currentViewMode === 'day') {
        // Last 30 days
        for (let i = 0; i < 30; i++) {
            const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
            const option = document.createElement('option');
            option.value = date.toISOString().split('T')[0];
            option.textContent = date.toLocaleDateString('default', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
            if (i === 0) option.selected = true;
            select.appendChild(option);
        }
    }
}

function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

async function loadStudentChecklistDetails() {
    try {
        let url = '';
        
        if (currentViewMode === 'month') {
            url = `/api/teacher/students/${currentStudentDetails.id}/checklist/${currentPeriod.year}/${currentPeriod.month}`;
        } else if (currentViewMode === 'week') {
            url = `/api/teacher/students/${currentStudentDetails.id}/checklist/week/${currentPeriod.year}/${currentPeriod.week}`;
        } else if (currentViewMode === 'day') {
            url = `/api/teacher/students/${currentStudentDetails.id}/checklist/day/${currentPeriod.date}`;
        }
        
        console.log('Loading student checklist details:');
        console.log('- Student ID:', currentStudentDetails.id);
        console.log('- View Mode:', currentViewMode);
        console.log('- Current Period:', currentPeriod);
        console.log('- API URL:', url);
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        console.log('Response status:', response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log('Response data:', data);
            console.log('Checklist data:', data.checklist);
            console.log('Has data?', !!(data.checklist && data.checklist.data));
            if (data.checklist && data.checklist.data) {
                console.log('Data keys:', Object.keys(data.checklist.data));
            }
            renderChecklistDetails(data);
        } else {
            const errorText = await response.text();
            console.error('API Error:', response.status, errorText);
            document.getElementById('checklist-details-content').innerHTML = '<p class="empty-state">No checklist data available for this period.</p>';
        }
    } catch (error) {
        console.error('Error loading checklist details:', error);
        document.getElementById('checklist-details-content').innerHTML = '<p class="empty-state">Error loading checklist data.</p>';
    }
}

function renderChecklistDetails(data) {
    const container = document.getElementById('checklist-details-content');
    
    if (!data.checklist || !data.checklist.data) {
        container.innerHTML = '<p class="empty-state">No checklist data available for this period.</p>';
        document.getElementById('summary-total-days').textContent = '0';
        document.getElementById('summary-completed').textContent = '0';
        document.getElementById('summary-rate').textContent = '0%';
        return;
    }
    
    const checklistData = data.checklist.data;
    
    // Sort days - handle both date format (YYYY-MM-DD) and day numbers
    const days = Object.keys(checklistData).sort((a, b) => {
        if (a.includes('-') && b.includes('-')) {
            // Both are dates
            return new Date(a) - new Date(b);
        } else if (!a.includes('-') && !b.includes('-')) {
            // Both are day numbers
            return parseInt(a) - parseInt(b);
        } else {
            // Mixed format - dates first
            return a.includes('-') ? -1 : 1;
        }
    });
    
    // Calculate summary
    let totalDays = days.length;
    let completedDays = 0;
    
    days.forEach(day => {
        const dayData = checklistData[day];
        // Only count valid task indices (assuming 15 tasks for now, should be dynamic)
        let completed = 0;
        const totalTasks = 15; // This should be dynamic from ChecklistTemplate
        
        for (let i = 0; i < totalTasks; i++) {
            if (dayData[i] === true) {
                completed++;
            }
        }
        
        if (completed === totalTasks && totalTasks > 0) completedDays++;
    });
    
    const completionRate = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;
    
    // Update summary
    document.getElementById('summary-total-days').textContent = totalDays;
    document.getElementById('summary-completed').textContent = completedDays;
    document.getElementById('summary-rate').textContent = `${completionRate}%`;
    
    // Render checklist grid
    let html = '<div class="checklist-grid">';
    
    days.forEach(day => {
        const dayData = checklistData[day];
        // Only count valid task indices
        let completed = 0;
        const totalTasks = 15; // This should be dynamic from ChecklistTemplate
        
        for (let i = 0; i < totalTasks; i++) {
            if (dayData[i] === true) {
                completed++;
            }
        }
        
        const percentage = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;
        
        const statusClass = percentage === 100 ? 'complete' : percentage > 0 ? 'partial' : 'incomplete';
        
        // Format day display - handle both date format and day numbers
        let dayDisplay;
        if (day.includes('-')) {
            // Date format (YYYY-MM-DD)
            const date = new Date(day);
            dayDisplay = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        } else {
            // Day number - convert to proper date format
            const dayNum = parseInt(day);
            if (dayNum >= 1 && dayNum <= 31) {
                // Use the current period context to create proper date
                const year = currentPeriod.year || new Date().getFullYear();
                const month = currentPeriod.month || (new Date().getMonth() + 1);
                const date = new Date(year, month - 1, dayNum); // month-1 because Date constructor uses 0-based months
                dayDisplay = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
            } else {
                // Fallback for invalid day numbers
                dayDisplay = `Day ${day}`;
            }
        }
        
        html += `
            <div class="checklist-day-card ${statusClass}">
                <div class="day-header">
                    <span class="day-number">${dayDisplay}</span>
                    <span class="day-percentage">${percentage}%</span>
                </div>
                <div class="day-progress">
                    <div class="day-progress-bar" style="width: ${percentage}%"></div>
                </div>
                <div class="day-items">
                    <p class="task-summary">${completed}/${totalTasks} tasks completed</p>
                </div>
        `;
        
        // For now, just show summary. Individual task details can be added later
        // if needed by fetching task descriptions from ChecklistTemplate
        
        html += `
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
}


// Reset Data Functions
document.getElementById('reset-data-btn')?.addEventListener('click', () => {
    openModal('reset-modal');
    document.getElementById('reset-password').value = '';
});

async function confirmReset() {
    const resetType = document.querySelector('input[name="reset-type"]:checked').value;
    const password = document.getElementById('reset-password').value;
    
    if (!password) {
        notify.warning('Please enter your password to confirm', 'Password Required');
        return;
    }
    
    // Double confirmation
    const confirmMessage = resetType === 'all' 
        ? 'This will delete ALL students and checklist data. Are you absolutely sure?'
        : resetType === 'students'
        ? 'This will delete ALL student accounts. Are you sure?'
        : 'This will delete ALL checklist data. Are you sure?';
    
    if (!confirm(confirmMessage)) {
        return;
    }
    
    try {
        const endpoint = resetType === 'all' 
            ? '/api/reset/all-data'
            : resetType === 'students'
            ? '/api/reset/students-only'
            : '/api/reset/checklists-only';
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ confirmPassword: password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            notify.success(data.message, 'Reset Successful');
            closeModal('reset-modal');
            
            // Reload data
            await loadStudents();
            await loadClasses();
            renderStats();
            renderStudentsTable();
            renderClassesGrid();
            renderManageUsers();
            
            // Show summary
            const summary = `Deleted: ${data.deleted.students || 0} students, ${data.deleted.checklists || 0} checklists`;
            notify.info(summary, 'Reset Summary', 5000);
        } else {
            notify.error(data.error || 'Reset failed', 'Error');
        }
    } catch (error) {
        console.error('Error resetting data:', error);
        notify.error('Failed to reset data. Please try again.', 'Error');
    }
}

// Checklist Management Functions
let checklistTasks = [];

// Load checklist tasks
async function loadChecklistTasks() {
    try {
        const token = localStorage.getItem('token');
        
        if (!token) {
            notify.error('Authentication required. Please log in again.', 'Error');
            return;
        }
        
        const response = await fetch('/api/checklist-template/all', {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const data = await response.json();
            checklistTasks = data.tasks || [];
            renderChecklistTasks();
        } else if (response.status === 401) {
            notify.error('Session expired. Please log in again.', 'Authentication Error');
            // Redirect to login
            window.location.href = 'teacher-login.html';
        } else if (response.status === 403) {
            notify.error('Access denied. Teacher permissions required.', 'Permission Error');
        } else {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            notify.error(errorData.error || `Server error: ${response.status}`, 'Error');
        }
    } catch (error) {
        console.error('Error loading checklist tasks:', error);
        notify.error('Failed to connect to server. Please check your connection.', 'Connection Error');
    }
}

// Render checklist tasks
function renderChecklistTasks() {
    const container = document.getElementById('checklist-tasks-content');
    
    if (checklistTasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>No checklist tasks found. Add your first task to get started.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = checklistTasks.map((task, index) => `
        <div class="task-item ${task.status === 'inactive' ? 'task-inactive' : ''}" data-task-id="${task._id}">
            <div class="task-content">
                <div class="task-order">${task.order}</div>
                <div class="task-description">${task.description}</div>
                <div class="task-status">
                    <span class="status-badge ${task.status === 'active' ? 'status-active' : 'status-inactive'}">
                        ${task.status}
                    </span>
                </div>
            </div>
            <div class="task-actions">
                <button class="btn btn-sm btn-outline" onclick="editTask('${task._id}')">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                    </svg>
                    Edit
                </button>
                <button class="btn btn-sm btn-destructive" onclick="deleteTask('${task._id}')">
                    <svg class="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                    Delete
                </button>
            </div>
        </div>
    `).join('');
}

// Open task modal for adding/editing
function openTaskModal(taskId = null) {
    const modal = document.getElementById('task-modal');
    const title = document.getElementById('task-modal-title');
    const submitBtn = document.getElementById('task-submit-btn');
    const form = document.getElementById('task-form');
    
    // Reset form
    form.reset();
    document.getElementById('task-id').value = '';
    
    if (taskId) {
        // Edit mode
        const task = checklistTasks.find(t => t._id === taskId);
        if (task) {
            title.textContent = 'Edit Task';
            submitBtn.textContent = 'Update Task';
            document.getElementById('task-id').value = task._id;
            document.getElementById('task-description').value = task.description;
            document.getElementById('task-order').value = task.order;
            document.getElementById('task-status').value = task.status;
        }
    } else {
        // Add mode
        title.textContent = 'Add New Task';
        submitBtn.textContent = 'Add Task';
        // Set next order number
        const maxOrder = checklistTasks.length > 0 ? Math.max(...checklistTasks.map(t => t.order)) : 0;
        document.getElementById('task-order').value = maxOrder + 1;
    }
    
    openModal('task-modal');
}

// Handle task form submission
async function handleTaskSubmit(e) {
    e.preventDefault();
    
    const taskId = document.getElementById('task-id').value;
    const description = document.getElementById('task-description').value.trim();
    const order = parseInt(document.getElementById('task-order').value);
    const status = document.getElementById('task-status').value;
    
    if (!description) {
        notify.error('Task description is required', 'Validation Error');
        return;
    }
    
    try {
        const url = taskId ? `/api/checklist-template/${taskId}` : '/api/checklist-template';
        const method = taskId ? 'PUT' : 'POST';
        const token = localStorage.getItem('token');
        
        if (!token) {
            notify.error('Authentication required. Please log in again.', 'Error');
            return;
        }
        
        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ description, order, status })
        });
        
        if (response.ok) {
            const data = await response.json();
            notify.success(data.message, taskId ? 'Task Updated' : 'Task Added');
            closeModal('task-modal');
            await loadChecklistTasks();
        } else if (response.status === 401) {
            notify.error('Session expired. Please log in again.', 'Authentication Error');
            window.location.href = 'teacher-login.html';
        } else if (response.status === 403) {
            notify.error('Access denied. Teacher permissions required.', 'Permission Error');
        } else {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            notify.error(errorData.error || `Server error: ${response.status}`, 'Error');
        }
    } catch (error) {
        console.error('Error saving task:', error);
        notify.error('Failed to save task. Please try again.', 'Error');
    }
}

// Edit task
function editTask(taskId) {
    openTaskModal(taskId);
}

// Delete task
async function deleteTask(taskId) {
    const task = checklistTasks.find(t => t._id === taskId);
    if (!task) return;
    
    if (!confirm(`Are you sure you want to delete this task?\n\n"${task.description}"\n\nThis action cannot be undone.`)) {
        return;
    }
    
    try {
        const response = await fetch(`/api/checklist-template/${taskId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            notify.success(data.message, 'Task Deleted');
            await loadChecklistTasks();
        } else {
            notify.error(data.error || 'Failed to delete task', 'Error');
        }
    } catch (error) {
        console.error('Error deleting task:', error);
        notify.error('Failed to delete task. Please try again.', 'Error');
    }
}
