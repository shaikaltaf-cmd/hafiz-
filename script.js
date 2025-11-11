// HabitZen - Fixed Functionality
class HabitTracker {
    constructor() {
        this.habits = JSON.parse(localStorage.getItem('habits')) || [];
        this.currentFilter = 'all';
        this.theme = localStorage.getItem('theme') || 'light';
        this.currentMonthView = new Date();
        
        this.initializeTheme();
        this.bindEvents();
        this.render();
    }

    initializeTheme() {
        if (this.theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            const themeBtn = document.getElementById('themeToggle');
            if (themeBtn) themeBtn.innerHTML = '<i class="fas fa-sun"></i>';
        }
    }

    bindEvents() {
        // Add habit
        const addBtn = document.getElementById('addBtn');
        const habitInput = document.getElementById('habitInput');
        
        if (addBtn) addBtn.addEventListener('click', () => this.addHabit());
        if (habitInput) {
            habitInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') this.addHabit();
            });
        }

        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }

        // Reset button
        const resetBtn = document.getElementById('resetBtn');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => this.resetAllData());
        }

        // Category filters
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => this.setFilter(btn));
        });

        // Calendar navigation
        const prevMonth = document.getElementById('prevMonth');
        const nextMonth = document.getElementById('nextMonth');
        
        if (prevMonth) prevMonth.addEventListener('click', () => this.navigateMonth(-1));
        if (nextMonth) nextMonth.addEventListener('click', () => this.navigateMonth(1));

        // Habit actions - using event delegation
        document.addEventListener('click', (e) => {
            const habitCard = e.target.closest('.habit-card');
            if (!habitCard) return;
            
            const habitId = parseInt(habitCard.dataset.habitId);
            
            if (e.target.closest('.complete-btn')) {
                e.preventDefault();
                this.toggleHabit(habitId);
            }
            
            if (e.target.closest('.delete-btn')) {
                e.preventDefault();
                this.deleteHabit(habitId);
            }
        });
    }

    addHabit() {
        const habitInput = document.getElementById('habitInput');
        const categorySelect = document.getElementById('categorySelect');
        
        if (!habitInput || !categorySelect) return;
        
        const habitName = habitInput.value.trim();
        if (!habitName) {
            this.showNotification('Please enter a habit name', 'warning');
            habitInput.focus();
            return;
        }

        const habit = {
            id: Date.now(),
            name: habitName,
            category: categorySelect.value,
            streak: 0,
            bestStreak: 0,
            completedDates: [],
            lastCompleted: null,
            createdAt: new Date().toISOString()
        };

        this.habits.push(habit);
        habitInput.value = '';
        this.saveAndRender();
        this.showNotification('Habit added successfully!', 'success');
    }

    toggleHabit(id) {
        const habit = this.habits.find(h => h.id === id);
        if (!habit) return;

        const today = new Date().toDateString();

        if (habit.lastCompleted === today) {
            // Uncomplete habit
            habit.completedDates = habit.completedDates.filter(d => d !== today);
            habit.lastCompleted = habit.completedDates[habit.completedDates.length - 1] || null;
            habit.streak = this.calculateStreak(habit.completedDates);
            this.showNotification('Habit unmarked', 'info');
        } else {
            // Complete habit
            habit.completedDates.push(today);
            habit.lastCompleted = today;
            habit.streak = this.calculateStreak(habit.completedDates);
            habit.bestStreak = Math.max(habit.bestStreak, habit.streak);
            this.showNotification('Great job! Habit completed!', 'success');
        }

        this.saveAndRender();
    }

    deleteHabit(id) {
        if (confirm('Are you sure you want to delete this habit?')) {
            this.habits = this.habits.filter(h => h.id !== id);
            this.saveAndRender();
            this.showNotification('Habit deleted', 'info');
        }
    }

    calculateStreak(dates) {
        if (dates.length === 0) return 0;
        
        const sortedDates = dates.map(d => new Date(d)).sort((a, b) => b - a);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        let streak = 0;
        let currentDate = new Date(today);
        
        for (const date of sortedDates) {
            const habitDate = new Date(date);
            habitDate.setHours(0, 0, 0, 0);
            
            if (habitDate.getTime() === currentDate.getTime()) {
                streak++;
                currentDate.setDate(currentDate.getDate() - 1);
            } else if (habitDate.getTime() < currentDate.getTime()) {
                break;
            }
        }
        
        return streak;
    }

    setFilter(btn) {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentFilter = btn.dataset.filter;
        this.renderHabits();
    }

    navigateMonth(direction) {
        this.currentMonthView.setMonth(this.currentMonthView.getMonth() + direction);
        this.renderMonthCalendar();
    }

    toggleTheme() {
        this.theme = this.theme === 'dark' ? 'light' : 'dark';
        
        const themeToggle = document.getElementById('themeToggle');
        if (this.theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            if (themeToggle) themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            document.documentElement.removeAttribute('data-theme');
            if (themeToggle) themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
        }
        
        localStorage.setItem('theme', this.theme);
    }

    resetAllData() {
        if (confirm('Are you sure you want to reset all habits? This cannot be undone!')) {
            this.habits = [];
            this.saveAndRender();
            this.showNotification('All data has been reset', 'info');
        }
    }

    render() {
        this.renderHabits();
        this.updateStats();
        this.updateProgressCircle();
        this.renderAchievements();
        this.renderWeekCalendar();
        this.renderMonthCalendar();
    }

    renderHabits() {
        const habitsList = document.getElementById('habitsList');
        if (!habitsList) return;

        const today = new Date().toDateString();
        const filteredHabits = this.currentFilter === 'all' 
            ? this.habits 
            : this.habits.filter(habit => habit.category === this.currentFilter);
        
        if (filteredHabits.length === 0) {
            habitsList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">
                        <i class="fas fa-plus-circle"></i>
                    </div>
                    <h3>No habits yet</h3>
                    <p>Start building better habits by adding your first one above!</p>
                </div>
            `;
        } else {
            habitsList.innerHTML = filteredHabits.map(habit => {
                const isCompletedToday = habit.lastCompleted === today;

                return `
                    <div class="habit-card ${isCompletedToday ? 'completed' : ''}" data-habit-id="${habit.id}">
                        <div class="habit-header">
                            <div class="habit-info">
                                <h3 class="habit-name">${habit.name}</h3>
                                <div class="habit-category">
                                    <i class="${this.getCategoryIcon(habit.category)}"></i>
                                    <span>${this.getCategoryName(habit.category)}</span>
                                </div>
                            </div>
                            <div class="habit-actions">
                                <button class="habit-btn complete-btn ${isCompletedToday ? 'completed' : ''}" 
                                        type="button"
                                        title="${isCompletedToday ? 'Mark as incomplete' : 'Mark as complete'}">
                                    <i class="fas ${isCompletedToday ? 'fa-check-circle' : 'fa-circle'}"></i>
                                </button>
                                <button class="habit-btn delete-btn" 
                                        type="button"
                                        title="Delete habit">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                        <div class="habit-stats">
                            <div class="habit-streak">
                                <i class="fas fa-fire"></i>
                                <span>${habit.streak} day streak</span>
                            </div>
                            <div class="habit-progress">
                                ${habit.completedDates.length} times completed
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        }
    }

    getCategoryIcon(category) {
        const icons = {
            health: 'fas fa-dumbbell',
            productivity: 'fas fa-bolt',
            learning: 'fas fa-book',
            mindfulness: 'fas fa-leaf',
            social: 'fas fa-users',
            other: 'fas fa-star'
        };
        return icons[category] || 'fas fa-star';
    }

    getCategoryName(category) {
        const names = {
            health: 'Health & Fitness',
            productivity: 'Productivity',
            learning: 'Learning & Growth',
            mindfulness: 'Mindfulness',
            social: 'Social & Relationships',
            other: 'Other'
        };
        return names[category] || 'Other';
    }

    updateStats() {
        const today = new Date().toDateString();
        const completedToday = this.habits.filter(h => h.lastCompleted === today).length;
        const bestStreak = Math.max(...this.habits.map(h => h.bestStreak), 0);
        const completionRate = this.habits.length > 0 
            ? Math.round((completedToday / this.habits.length) * 100) 
            : 0;

        // Update main stats
        const totalHabits = document.getElementById('totalHabits');
        const completedTodayEl = document.getElementById('completedToday');
        const streakCount = document.getElementById('streakCount');
        const completionRateEl = document.getElementById('completionRate');

        if (totalHabits) totalHabits.textContent = this.habits.length;
        if (completedTodayEl) completedTodayEl.textContent = completedToday;
        if (streakCount) streakCount.textContent = bestStreak;
        if (completionRateEl) completionRateEl.textContent = completionRate + '%';
    }

    updateProgressCircle() {
        const today = new Date().toDateString();
        const completedToday = this.habits.filter(h => h.lastCompleted === today).length;
        const completionRate = this.habits.length > 0 
            ? Math.round((completedToday / this.habits.length) * 100) 
            : 0;
        
        // Update progress ring
        const progressRing = document.getElementById('progressRing');
        if (progressRing) {
            const angle = (completionRate / 100) * 360;
            progressRing.style.background = 
                `conic-gradient(var(--primary) ${angle}deg, var(--gray-200) ${angle}deg)`;
        }
        
        // Update progress percentage text
        const progressPercentage = document.getElementById('progressPercentage');
        if (progressPercentage) {
            progressPercentage.textContent = completionRate + '%';
        }
        
        // Update completed and pending counts
        const completedHabitsEl = document.getElementById('completedHabits');
        const pendingHabitsEl = document.getElementById('pendingHabits');
        
        if (completedHabitsEl) completedHabitsEl.textContent = completedToday;
        if (pendingHabitsEl) pendingHabitsEl.textContent = this.habits.length - completedToday;
    }

    renderAchievements() {
        const today = new Date().toDateString();
        const completedToday = this.habits.filter(h => h.lastCompleted === today).length;
        
        const achievements = [
            { 
                icon: 'fas fa-seedling', 
                name: 'First Step', 
                unlocked: this.habits.length >= 1 
            },
            { 
                icon: 'fas fa-fire', 
                name: '7 Day Streak', 
                unlocked: this.habits.some(h => h.bestStreak >= 7) 
            },
            { 
                icon: 'fas fa-gem', 
                name: '30 Day Master', 
                unlocked: this.habits.some(h => h.bestStreak >= 30) 
            },
            { 
                icon: 'fas fa-trophy', 
                name: 'Habit Collector', 
                unlocked: this.habits.length >= 5 
            },
            { 
                icon: 'fas fa-star', 
                name: 'Perfect Day', 
                unlocked: this.habits.length > 0 && completedToday === this.habits.length 
            }
        ];

        const achievementsList = document.getElementById('achievementsList');
        if (achievementsList) {
            const unlockedAchievements = achievements.filter(ach => ach.unlocked);
            
            if (unlockedAchievements.length === 0) {
                achievementsList.innerHTML = 
                    '<p class="no-achievements">Complete habits to unlock achievements!</p>';
            } else {
                achievementsList.innerHTML = unlockedAchievements
                    .slice(0, 3)
                    .map(ach => `
                        <div class="achievement-item">
                            <div class="achievement-icon">
                                <i class="${ach.icon}"></i>
                            </div>
                            <div class="achievement-info">
                                <div class="achievement-name">${ach.name}</div>
                            </div>
                        </div>
                    `).join('');
            }
        }
    }

    renderWeekCalendar() {
        const weekCalendar = document.getElementById('weekCalendar');
        if (!weekCalendar) return;

        const today = new Date();
        const weekDays = [];
        
        // Get the last 7 days
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            weekDays.push(date);
        }

        weekCalendar.innerHTML = weekDays.map(date => {
            const dateStr = date.toDateString();
            const completedCount = this.habits.filter(h => h.completedDates.includes(dateStr)).length;
            const isToday = dateStr === today.toDateString();
            const hasCompletions = completedCount > 0;
            
            return `
                <div class="week-day ${isToday ? 'today' : ''} ${hasCompletions ? 'completed' : ''}">
                    <div class="day-name">${date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                    <div class="day-number">${date.getDate()}</div>
                    <div class="day-progress">${completedCount}</div>
                </div>
            `;
        }).join('');
    }

    renderMonthCalendar() {
        const monthCalendar = document.getElementById('monthCalendar');
        const currentMonth = document.getElementById('currentMonth');
        
        if (!monthCalendar || !currentMonth) return;

        const year = this.currentMonthView.getFullYear();
        const month = this.currentMonthView.getMonth();
        const today = new Date();
        
        currentMonth.textContent = 
            this.currentMonthView.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        const firstDay = new Date(year, month, 1);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());
        
        let html = '';
        
        // Add day headers
        const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        dayHeaders.forEach(day => {
            html += `<div class="month-day-header">${day}</div>`;
        });
        
        // Add calendar days
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            const dateStr = date.toDateString();
            const isCurrentMonth = date.getMonth() === month;
            const isToday = dateStr === today.toDateString();
            const completedHabits = this.habits.filter(h => h.completedDates.includes(dateStr));
            const hasCompletions = completedHabits.length > 0;
            
            html += `
                <div class="month-day ${!isCurrentMonth ? 'other-month' : ''} ${isToday ? 'today' : ''} ${hasCompletions ? 'has-habits' : ''}">
                    <span class="day-number">${date.getDate()}</span>
                </div>
            `;
        }
        
        monthCalendar.innerHTML = html;
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${this.getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => notification.classList.add('show'), 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            info: 'fa-info-circle',
            warning: 'fa-exclamation-triangle'
        };
        return icons[type] || 'fa-info-circle';
    }

    saveAndRender() {
        localStorage.setItem('habits', JSON.stringify(this.habits));
        this.render();
    }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    new HabitTracker();
});