const activityInput = document.getElementById('activityInput');
const saveBtn = document.getElementById('saveBtn');
const downloadBtn = document.getElementById('downloadBtn');
const entriesContainer = document.getElementById('entriesContainer');
const calendar = document.getElementById('calendar');
const currentMonthEl = document.getElementById('currentMonth');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
let currentDate = new Date();
let selectedDate = new Date();

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Enable/disable save button based on input
activityInput.addEventListener('input', () => {
    saveBtn.disabled = !activityInput.value.trim();
});

// Save activity
saveBtn.addEventListener('click', () => {
    const activity = activityInput.value.trim();
    if (!activity) return;
    const now = new Date();
    const date = formatDate(now);
    const time = now.toTimeString().split(' ')[0].slice(0, 5);
    const logs = JSON.parse(localStorage.getItem('activityLogs') || '{}');
   
    if (!logs[date]) {
        logs[date] = [];
    }
    logs[date].push({
        time,
        activity,
        timestamp: now.getTime()
    });
    localStorage.setItem('activityLogs', JSON.stringify(logs));
    activityInput.value = '';
    saveBtn.disabled = true;
    renderCalendar();
    loadActivities(formatDate(selectedDate));
});

// Calendar navigation
prevMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
});
nextMonthBtn.addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
});

// Download logs as CSV
downloadBtn.addEventListener('click', () => {
    const logs = JSON.parse(localStorage.getItem('activityLogs') || '{}');
   
    if (Object.keys(logs).length === 0) {
        alert('No logs to download');
        return;
    }
    let csv = 'Date,Time,Activity\n';
    const sortedDates = Object.keys(logs).sort();
   
    sortedDates.forEach(date => {
        logs[date].forEach(entry => {
            const escapedActivity = entry.activity.replace(/"/g, '""');
            csv += `${date},${entry.time},"${escapedActivity}"\n`;
        });
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-logs-${formatDate(new Date())}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});

function renderCalendar() {
    const year = currentDate.getFullYear();
    const monthIndex = currentDate.getMonth();
    
    currentMonthEl.textContent = new Date(year, monthIndex).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
    });
    
    const firstDayOfMonth = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    
    const logs = JSON.parse(localStorage.getItem('activityLogs') || '{}');
    
    let html = '';
    
    const dayHeaders = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    dayHeaders.forEach(header => {
        html += `<div class="calendar-day-header">${header}</div>`;
    });
    
    for (let i = 0; i < firstDayOfMonth; i++) {
        html += '<div class="calendar-day empty"></div>';
    }
    
    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const dayDate = new Date(year, monthIndex, dayNum, 12, 0, 0);
        const dateStr = formatDate(dayDate);
        
        const hasEntries = logs[dateStr] && logs[dateStr].length > 0;
        
        const selectedDateStr = formatDate(selectedDate);
        const isSelected = selectedDateStr === dateStr;
        
        let classes = 'calendar-day';
        if (hasEntries) classes += ' has-entries';
        if (isSelected) classes += ' selected';
        
        html += `<div class="${classes}" data-date="${dateStr}">${dayNum}</div>`;
    }
    
    calendar.innerHTML = html;
    
    document.querySelectorAll('.calendar-day:not(.empty)').forEach(dayEl => {
        dayEl.addEventListener('click', (e) => {
            const clickedDateStr = dayEl.dataset.date;
            const [y, m, d] = clickedDateStr.split('-').map(Number);
            selectedDate = new Date(y, m - 1, d, 12, 0, 0);
            
            renderCalendar();
            loadActivities(clickedDateStr);
        });
    });
}

function loadActivities(date) {
    const logs = JSON.parse(localStorage.getItem('activityLogs') || '{}');
    const activities = logs[date] || [];
    if (activities.length === 0) {
        entriesContainer.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-text">Select a date to view entries</div>
            </div>
        `;
        return;
    }
    activities.sort((a, b) => b.timestamp - a.timestamp);
    entriesContainer.innerHTML = activities.map(entry => `
        <div class="activity-item">
            <div class="activity-time">${entry.time}</div>
            <div class="activity-text">${escapeHtml(entry.activity)}</div>
        </div>
    `).join('');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize
renderCalendar();
loadActivities(formatDate(selectedDate));

// Register service worker for PWA
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js');
}