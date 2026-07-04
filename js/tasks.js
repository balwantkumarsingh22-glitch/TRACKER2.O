// js/tasks.js
import { getSystemDate, setSystemDate, getDayData, saveDayData } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const tasksContainer = document.getElementById('tasksContainer');
    const addTaskForm = document.getElementById('addTaskForm');
    const newTaskInput = document.getElementById('newTaskInput');
    const newTaskPriority = document.getElementById('newTaskPriority');
    const notesTasks = document.getElementById('notes-tasks');
    const tasksPctText = document.getElementById('tasksPctText');
    const tasksSummaryText = document.getElementById('tasksSummaryText');
    const tasksProgressBar = document.getElementById('tasksProgressBar');
    const toggleAllTasks = document.getElementById('toggleAllTasks');
    const canvas = document.getElementById('tasksCanvas');

    let currentDayData = null;

    function init() {
        const currentDate = getSystemDate();
        
        if (datePicker) {
            datePicker.value = currentDate;
            datePicker.addEventListener('change', (e) => {
                setSystemDate(e.target.value);
                loadPageData();
            });
        }

        if (addTaskForm) {
            addTaskForm.addEventListener('submit', (e) => {
                e.preventDefault();
                addNewGoal();
            });
        }

        if (toggleAllTasks) {
            toggleAllTasks.addEventListener('click', toggleAllGoals);
        }

        if (notesTasks) {
            notesTasks.addEventListener('input', (e) => {
                currentDayData.tasks.notes = e.target.value;
                saveDayData(getSystemDate(), currentDayData);
            });
        }

        loadPageData();
        window.addEventListener('storageUpdated', loadPageData);
    }

    function loadPageData() {
        const currentDate = getSystemDate();
        currentDayData = getDayData(currentDate);

        if (!currentDayData.tasks) {
            currentDayData.tasks = { items: [], pct: 0, notes: '' };
        }

        if (notesTasks) notesTasks.value = currentDayData.tasks.notes || '';

        renderGoals();
        calculateAndRenderMetrics();
    }

    function renderGoals() {
        if (!tasksContainer) return;
        tasksContainer.innerHTML = '';

        const items = currentDayData.tasks.items || [];

        if (items.length === 0) {
            tasksContainer.innerHTML = `<div class="p-6 text-center text-slate-500 font-bold bg-black/20 border border-white/5 rounded-2xl md:col-span-2">No Important Goals registered for today. Add your primary objective above.</div>`;
            return;
        }

        items.forEach((item) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'bg-black/30 border border-white/5 p-4 rounded-2xl flex items-center justify-between gap-4 transition-all duration-200 hover:border-white/10 shadow-inner';

            let badgeColor = 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
            let badgeText = 'MED';
            if (item.priority === 'high') {
                badgeColor = 'bg-rose-500/10 text-rose-400 border-rose-500/20';
                badgeText = 'HIGH';
            } else if (item.priority === 'low') {
                badgeColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                badgeText = 'LOW';
            }

            wrapper.innerHTML = `
                <div class="flex items-center gap-3 flex-1 overflow-hidden">
                    <input type="checkbox" ${item.completed ? 'checked' : ''} class="goal-check w-5 h-5 rounded border-white/10 bg-slate-950 text-blue-500 focus:ring-0 focus:ring-offset-0 accent-blue-500 cursor-pointer shrink-0">
                    <span class="text-2xs font-black px-2 py-0.5 rounded border ${badgeColor} uppercase tracking-wider shrink-0">${badgeText}</span>
                    <input type="text" value="${item.text}" class="goal-text-input bg-transparent text-slate-200 font-bold focus:outline-none w-full border-b border-transparent focus:border-white/10 pb-0.5 truncate ${item.completed ? 'line-through text-slate-500' : ''}">
                </div>
                <button class="delete-goal text-slate-500 hover:text-rose-400 transition font-bold px-2.5 py-1 rounded hover:bg-rose-500/10 text-sm shrink-0" title="Remove Goal">✕</button>
            `;

            wrapper.querySelector('.goal-check').addEventListener('change', (e) => {
                item.completed = e.target.checked;
                saveAndRefreshMetrics();
                renderGoals();
            });

            wrapper.querySelector('.goal-text-input').addEventListener('input', (e) => {
                item.text = e.target.value;
                saveDayData(getSystemDate(), currentDayData);
            });

            wrapper.querySelector('.delete-goal').addEventListener('click', () => {
                currentDayData.tasks.items = currentDayData.tasks.items.filter(i => i.id !== item.id);
                saveAndRefreshMetrics();
                renderGoals();
            });

            tasksContainer.appendChild(wrapper);
        });
    }

    function addNewGoal() {
        const text = newTaskInput.value.trim();
        if (!text) return;

        const priority = newTaskPriority.value || 'medium';
        const newObj = {
            id: 'goal_' + Date.now(),
            text: text,
            completed: false,
            priority: priority
        };

        currentDayData.tasks.items.push(newObj);
        newTaskInput.value = '';
        
        saveAndRefreshMetrics();
        renderGoals();
    }

    function toggleAllGoals() {
        const items = currentDayData.tasks.items || [];
        const someUncompleted = items.some(i => !i.completed);
        items.forEach(i => i.completed = someUncompleted);
        
        saveAndRefreshMetrics();
        renderGoals();
    }

    function saveAndRefreshMetrics() {
        calculateAndRenderMetrics();
        saveDayData(getSystemDate(), currentDayData);
    }

    function calculateAndRenderMetrics() {
        const items = currentDayData.tasks.items || [];
        const total = items.length;
        const completed = items.filter(i => i.completed).length;
        const pct = total ? Math.round((completed / total) * 100) : (total === 0 ? 0 : 100);

        currentDayData.tasks.pct = pct;

        if (tasksPctText) tasksPctText.textContent = `${pct}%`;
        if (tasksSummaryText) tasksSummaryText.textContent = `Completed: ${completed} / ${total}`;
        if (tasksProgressBar) tasksProgressBar.style.width = `${pct}%`;

        drawTasksWheel(pct);
    }

    function drawTasksWheel(percentage) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        const radius = 68;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 10;
        ctx.stroke();

        ctx.beginPath();
        const endAngle = (2 * Math.PI * (percentage / 100)) - (0.5 * Math.PI);
        ctx.arc(x, y, radius, -0.5 * Math.PI, endAngle);
        
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, '#3b82f6');
        gradient.addColorStop(1, '#06b6d4');
        
        ctx.strokeStyle = percentage > 0 ? gradient : 'transparent';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    init();
});