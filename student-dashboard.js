// Student Dashboard Module

// Default tasks (fallback if no custom tasks are available)
const DEFAULT_TASKS = [
    "രാവിലെ എഴുന്നേൽക്കുമ്പോൾ പ്രാർത്ഥന ചൊല്ലിയോ?",
    "മാതാപിതാക്കളോട് സലാം പറഞ്ഞോ?",
    "മദ്റസയിലെടുത്ത ഖുർആന് പാഠഭാഗങ്ങൾ പാരായണം ചെയ്തോ?",
    "ഉമ്മയും ഉപ്പയും പറഞ്ഞ കാര്യങ്ങളൊക്കെയും വാശി കൂടാതെ അനുസരിച്ചോ",
    "അറബിക് ഹോം വർക്കുകൾ ചെയ്‌ത്‌ ഫോളോപ്പ് ഗ്രൂപ്പിലേക്ക് അയച്ച് കൊടുത്തിട്ടുണ്ടോ?",
    "ഉപ്പാക്കും ഉമ്മാക്കും വല്ലിപ്പാക്കും വല്ലിമ്മാക്കും ഉമ്മ കൊടുത്തി ട്ടുണ്ടോ?",
    "വീട്ടിലെ മറ്റുള്ളവരുടെ കൂടെ നോമ്പ് നോറ്റിട്ടുണ്ടോ?",
    "മഗ്‌രിബ് നമസ്ക്കാരം നിർവ്വഹിച്ചിട്ടുണ്ടോ?",
    "നിങ്ങൾ പഠിച്ച ദുആ ദിഖ്റുകൾ ചൊല്ലിയിട്ടുണ്ടോ?",
    "ഇസ്ലാമിക് സ്റ്റഡീസ് ആക്റ്റിവിറ്റികൾ ഫോളോപ്പ് ഗ്രൂപ്പിലേക്ക് അയച്ചിട്ടുണ്ടോ?",
    "സ്കൂളിലേയും മദ്റസിയിലേയും അധ്യാപകർക്ക് വേണ്ടി പ്രാർത്ഥി ച്ചിട്ടുണ്ടോ?",
    "കൂട്ടുകാരോടൊത്ത് കളിച്ചിട്ടുണ്ടോ?",
    "ക്ലാസ് വാട്സാപ്പ് ഗ്രൂപ്പിൽ ഖുർആൻ ടീച്ചർ അയച്ച ഓഡിയോ ക്ലാസ് 3 തവണയെങ്കിലും കേട്ടിട്ടുണ്ടോ?",
    "നോട്ട് ബുക്കിൽ പാഠഭാഗങ്ങൾ വൃത്തിയായി എഴുതാറുണ്ടോ?",
    "രാത്രി ഉറങ്ങുന്നതിന് മുമ്പ് പ്രാർത്ഥന ചൊല്ലിയിട്ടുണ്ടോ?"
];

// Dynamic tasks loaded from server
let TASKS = [];

// State
let currentDate = new Date();
let selectedDate = new Date(); // Full date object instead of just day number
let checklist = {};
let user = null;
const today = new Date();
today.setHours(0, 0, 0, 0); // Reset time for comparison

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Check authentication
    user = checkAuth('student');
    if (!user) return;

    // Load user data
    document.getElementById('user-name').textContent = user.name;
    document.getElementById('user-class').textContent = `Class: ${user.class}`;

    // Set initial selected date to today
    selectedDate = new Date(today);

    // Load checklist tasks from server
    await loadChecklistTasks();

    // Load saved checklist
    await loadChecklist();

    // Initialize UI
    updateMonthDisplay();
    renderCalendar();
    renderChecklist();
    updateScores();

    // Set initial day display
    const dateStr = selectedDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    document.getElementById('selected-day-display').textContent = dateStr;
    document.getElementById('checklist-day').textContent = dateStr;

    // Event listeners
    document.getElementById('logout-btn').addEventListener('click', logout);
    document.getElementById('prev-month').addEventListener('click', prevMonth);
    document.getElementById('next-month').addEventListener('click', nextMonth);
    document.getElementById('save-btn').addEventListener('click', saveProgress);
    document.getElementById('export-btn').addEventListener('click', exportToCSV);
});

// Load checklist tasks from server
async function loadChecklistTasks() {
    try {
        const response = await fetch('/api/checklist-template');
        
        if (response.ok) {
            const data = await response.json();
            if (data.tasks && data.tasks.length > 0) {
                TASKS = data.tasks.map(task => task.description);
                console.log(`Loaded ${TASKS.length} custom checklist tasks`);
            } else {
                // Use default tasks if no custom tasks found
                TASKS = [...DEFAULT_TASKS];
                console.log('Using default checklist tasks');
            }
        } else {
            // Use default tasks if API call fails
            TASKS = [...DEFAULT_TASKS];
            console.log('API call failed, using default checklist tasks');
        }
        
        // Clean up any invalid task entries in existing checklist data
        cleanupChecklistData();
    } catch (error) {
        console.error('Error loading checklist tasks:', error);
        // Use default tasks as fallback
        TASKS = [...DEFAULT_TASKS];
        console.log('Error occurred, using default checklist tasks');
        
        // Clean up any invalid task entries in existing checklist data
        cleanupChecklistData();
    }
}

// Clean up checklist data to remove invalid task indices
function cleanupChecklistData() {
    let dataChanged = false;
    
    Object.keys(checklist).forEach(dateKey => {
        const dayTasks = checklist[dateKey];
        const cleanedDayTasks = {};
        
        // Only keep task indices that are valid (0 to TASKS.length-1)
        for (let i = 0; i < TASKS.length; i++) {
            if (dayTasks.hasOwnProperty(i)) {
                cleanedDayTasks[i] = dayTasks[i];
            }
        }
        
        // Check if we removed any invalid entries
        if (Object.keys(dayTasks).length !== Object.keys(cleanedDayTasks).length) {
            checklist[dateKey] = cleanedDayTasks;
            dataChanged = true;
        }
    });
    
    // Save cleaned data if changes were made
    if (dataChanged) {
        console.log('Cleaned up invalid task entries from checklist data');
        saveChecklist();
    }
}

async function loadChecklist() {
    const key = `checklist_${user.id}_${currentDate.getFullYear()}_${currentDate.getMonth()}`;
    
    // Try to load from database first
    try {
        const response = await fetch(`/api/student/checklist/${currentDate.getFullYear()}/${currentDate.getMonth()}`, {
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data.checklist && data.checklist.data) {
                checklist = data.checklist.data;
                // Also save to localStorage for offline access
                localStorage.setItem(key, JSON.stringify(checklist));
                return;
            }
        }
    } catch (error) {
        console.error('Error loading checklist from server:', error);
    }
    
    // Fallback to localStorage
    const saved = localStorage.getItem(key);
    checklist = saved ? JSON.parse(saved) : {};
}

async function saveChecklist() {
    const key = `checklist_${user.id}_${currentDate.getFullYear()}_${currentDate.getMonth()}`;
    localStorage.setItem(key, JSON.stringify(checklist));
    
    // Save to database - save entire month data for now to maintain compatibility
    try {
        const response = await fetch('/api/student/checklist', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                year: currentDate.getFullYear(),
                month: currentDate.getMonth(),
                data: checklist
            })
        });
        
        if (!response.ok) {
            console.error('Failed to save checklist to server');
        }
    } catch (error) {
        console.error('Error saving checklist:', error);
    }
}

// New function to save only today's data
async function saveDailyChecklist(dateKey, dayData) {
    try {
        const response = await fetch('/api/student/checklist/daily', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                date: dateKey,
                tasks: dayData
            })
        });
        
        if (!response.ok) {
            console.error('Failed to save daily checklist to server');
        } else {
            console.log(`Daily checklist saved for ${dateKey}`);
        }
    } catch (error) {
        console.error('Error saving daily checklist:', error);
    }
}

function updateMonthDisplay() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[currentDate.getMonth()];
    const year = currentDate.getFullYear();

    document.getElementById('month-name').textContent = monthName;
    document.getElementById('month-year').textContent = year;
    document.getElementById('calendar-title').textContent = `${monthName} ${year}`;
}

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    grid.innerHTML = '';

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();

    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        const emptyDay = document.createElement('button');
        emptyDay.className = 'calendar-day calendar-day-empty';
        emptyDay.disabled = true;
        grid.appendChild(emptyDay);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dayBtn = document.createElement('button');
        dayBtn.className = 'calendar-day';
        dayBtn.textContent = day;
        
        const dateObj = new Date(year, month, day);
        dateObj.setHours(0, 0, 0, 0);
        const dateKey = formatDateKey(dateObj);

        // Check if this is the selected date
        if (formatDateKey(selectedDate) === dateKey) {
            dayBtn.classList.add('calendar-day-active');
        }

        // Check if this date has checklist data
        if (checklist[dateKey] && Object.keys(checklist[dateKey]).length > 0) {
            dayBtn.classList.add('calendar-day-tracked');
        }
        
        // Mark today
        if (formatDateKey(today) === dateKey) {
            dayBtn.classList.add('calendar-day-today');
        }

        dayBtn.addEventListener('click', () => selectDay(dateObj));
        grid.appendChild(dayBtn);
    }
}

function selectDay(dateObj) {
    selectedDate = new Date(dateObj);
    selectedDate.setHours(0, 0, 0, 0);
    
    console.log('Selected date:', selectedDate);
    console.log('Formatted date key:', formatDateKey(selectedDate));
    
    const dateStr = selectedDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    document.getElementById('selected-day-display').textContent = dateStr;
    document.getElementById('checklist-day').textContent = dateStr;
    
    renderCalendar();
    renderChecklist();
    updateScores();
}

function formatDateKey(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function renderChecklist() {
    const checklistEl = document.getElementById('checklist');
    checklistEl.innerHTML = '';
    
    const dateKey = formatDateKey(selectedDate);
    const isToday = formatDateKey(selectedDate) === formatDateKey(today);
    const isPast = selectedDate < today;
    
    // Debug: Log the current data structure
    console.log('Current checklist data:', checklist);
    console.log('Looking for dateKey:', dateKey);
    console.log('Available keys:', Object.keys(checklist));
    
    if (!checklist[dateKey]) {
        checklist[dateKey] = {};
    }
    
    // Show message if viewing past date
    if (isPast) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'checklist-message past-date-message';
        messageDiv.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; display: inline-block; margin-right: 8px;"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>Past date - View only (cannot edit)';
        checklistEl.appendChild(messageDiv);
    } else if (isToday) {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'checklist-message today-message';
        messageDiv.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; display: inline-block; margin-right: 8px;"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>Today\'s Checklist - Check off completed tasks';
        checklistEl.appendChild(messageDiv);
    }

    TASKS.forEach((task, index) => {
        const item = document.createElement('label');
        item.className = 'checklist-item';
        if (isPast) {
            item.classList.add('checklist-item-disabled');
        }

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'checklist-checkbox';
        
        // Safely access the checkbox state
        const dayData = checklist[dateKey] || {};
        checkbox.checked = dayData[index] || false;
        checkbox.disabled = isPast; // Disable checkbox for past dates
        
        if (isToday) {
            checkbox.addEventListener('change', () => toggleTask(index));
        }

        const label = document.createElement('span');
        label.className = 'checklist-label';
        label.textContent = `${index + 1}. ${task}`;

        item.appendChild(checkbox);
        item.appendChild(label);
        checklistEl.appendChild(item);
    });
}

function toggleTask(taskIndex) {
    const dateKey = formatDateKey(selectedDate);
    const isToday = formatDateKey(selectedDate) === formatDateKey(today);
    
    console.log('=== STUDENT SAVING DATA ===');
    console.log('Date key being saved:', dateKey);
    console.log('Task index:', taskIndex);
    
    // Only allow editing today's checklist
    if (!isToday) {
        notify.warning('You can only edit today\'s checklist', 'Past Date');
        return;
    }
    
    if (!checklist[dateKey]) {
        checklist[dateKey] = {};
    }
    
    checklist[dateKey][taskIndex] = !checklist[dateKey][taskIndex];
    
    console.log('Updated checklist data:', checklist[dateKey]);
    console.log('All checklist keys:', Object.keys(checklist));
    
    // Auto-save after each change
    saveChecklist();
    
    updateScores();
    renderCalendar();
}

function updateScores() {
    // Daily score for selected date
    const dateKey = formatDateKey(selectedDate);
    const dayTasks = checklist[dateKey] || {};
    
    // Only count tasks that correspond to valid task indices (0 to TASKS.length-1)
    let completed = 0;
    for (let i = 0; i < TASKS.length; i++) {
        if (dayTasks[i] === true) {
            completed++;
        }
    }
    
    const dailyPercentage = TASKS.length === 0 ? 0 : Math.round((completed / TASKS.length) * 100);
    document.getElementById('daily-score').textContent = `${completed}/${TASKS.length} (${dailyPercentage}%)`;

    // Monthly score - only count days in current month
    let totalCompleted = 0;
    let activeDays = 0;
    
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    Object.keys(checklist).forEach(dateKey => {
        const date = new Date(dateKey);
        if (date.getFullYear() === year && date.getMonth() === month) {
            const dayTasks = checklist[dateKey];
            if (Object.keys(dayTasks).length > 0) {
                activeDays++;
                // Count completed tasks for this day
                for (let i = 0; i < TASKS.length; i++) {
                    if (dayTasks[i] === true) {
                        totalCompleted++;
                    }
                }
            }
        }
    });

    // Total possible tasks = number of active days × number of tasks per day
    const totalPossibleTasks = activeDays * TASKS.length;
    const percentage = totalPossibleTasks === 0 ? 0 : Math.round((totalCompleted / totalPossibleTasks) * 100);
    document.getElementById('monthly-score').textContent = `${percentage}% (${totalCompleted}/${totalPossibleTasks} tasks, ${activeDays} days)`;
}

function saveProgress() {
    saveChecklist();
    notify.success('Your progress has been saved successfully!', 'Saved');
}

// Month navigation functions
function prevMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    selectedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    loadChecklist().then(() => {
        updateMonthDisplay();
        renderCalendar();
        renderChecklist();
        updateScores();
    });
}

function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    selectedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    loadChecklist().then(() => {
        updateMonthDisplay();
        renderCalendar();
        renderChecklist();
        updateScores();
    });
}

function exportToCSV() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[currentDate.getMonth()];
    const year = currentDate.getFullYear();

    let csv = `Student Name,${user.name}\n`;
    csv += `Class,${user.class}\n`;
    csv += `Month,${monthName} ${year}\n`;
    csv += `Export Date,${new Date().toLocaleDateString()}\n`;
    csv += `Overall Score,${document.getElementById('monthly-score').textContent}\n\n`;

    csv += `Day,${TASKS.map((_, i) => `Task ${i + 1}`).join(',')},Daily Score\n`;

    const daysInMonth = new Date(year, currentDate.getMonth() + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day++) {
        const dateKey = formatDateKey(new Date(year, currentDate.getMonth(), day));
        const dayTasks = checklist[dateKey] || {};
        const tasksCompleted = TASKS.map((_, i) => (dayTasks[i] ? '✓' : '✗'));
        const completed = Object.values(dayTasks).filter(Boolean).length;
        const dayScore = `${completed}/${TASKS.length}`;
        csv += `${day},${tasksCompleted.join(',')},${dayScore}\n`;
    }

    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${user.name}_${monthName}_${year}_checklist.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function prevMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    await loadChecklist();
    updateMonthDisplay();
    renderCalendar();
    renderChecklist();
    updateScores();
}

async function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    await loadChecklist();
    updateMonthDisplay();
    renderCalendar();
    renderChecklist();
    updateScores();
}
