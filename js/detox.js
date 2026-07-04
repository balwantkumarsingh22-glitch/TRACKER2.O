// js/detox.js
import { getSystemDate, setSystemDate, getDayData, saveDayData, getMonthData } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const monthSelector = document.getElementById('monthSelector');
    const detoxScreentime = document.getElementById('detoxScreentime');
    const detoxHabitsContainer = document.getElementById('detoxHabitsContainer');
    const addHabitForm = document.getElementById('addHabitForm');
    const newHabitInput = document.getElementById('newHabitInput');
    const notesDetox = document.getElementById('notes-detox');
    const detoxPctText = document.getElementById('detoxPctText');
    const detoxSummaryText = document.getElementById('detoxSummaryText');
    const detoxProgressBar = document.getElementById('detoxProgressBar');
    const toggleAllDetox = document.getElementById('toggleAllDetox');
    const canvas = document.getElementById('detoxCanvas');
    const monthlyDetoxList = document.getElementById('monthlyDetoxList');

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

        if (monthSelector) {
            monthSelector.value = currentDate.substring(0, 7);
            monthSelector.addEventListener('change', renderMonthlyReports);
        }

        if (toggleAllDetox) toggleAllDetox.addEventListener('click', toggleAllHabits);

        if (addHabitForm) {
            addHabitForm.addEventListener('submit', (e) => {
                e.preventDefault();
                addNewHabit();
            });
        }

        if (detoxScreentime) {
            detoxScreentime.addEventListener('input', (e) => {
                let val = parseFloat(e.target.value) || 0;
                if (val < 0) val = 0;
                if (val > 24) val = 24;
                currentDayData.detox.screentime = val;
                saveAndRefreshMetrics();
            });
        }

        if (notesDetox) {
            notesDetox.addEventListener('input', (e) => {
                currentDayData.detox.notes = e.target.value;
                saveDayData(getSystemDate(), currentDayData);
            });
        }

        loadPageData();
        window.addEventListener('storageUpdated', loadPageData);
    }

    function loadPageData() {
        const currentDate = getSystemDate();
        currentDayData = getDayData(currentDate);

        if (!currentDayData.detox || !currentDayData.detox.items || currentDayData.detox.items.length === 0) {
            currentDayData.detox = {
                screentime: 1.5,
                items: [
                    { id: 'det_1', text: 'No Highly Processed / Junk Foods', completed: false, starred: true },
                    { id: 'det_2', text: 'Zero Artificial Dopamine Fixes', completed: false, starred: true },
                    { id: 'det_3', text: 'No Mindless Social Media Scrolling', completed: false, starred: true }
                ],
                notes: '',
                pct: 0
            };
        }

        if (detoxScreentime) detoxScreentime.value = currentDayData.detox.screentime || '';
        if (notesDetox) notesDetox.value = currentDayData.detox.notes || '';

        renderHabits();
        calculateAndRenderMetrics();
    }

    function renderHabits() {
        if (!detoxHabitsContainer) return;
        detoxHabitsContainer.innerHTML = '';

        currentDayData.detox.items.forEach((item) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'bg-black/30 border border-white/5 p-4 rounded-2xl flex items-center justify-between gap-3 transition-all duration-200 hover:border-white/10 shadow-inner';

            wrapper.innerHTML = `
                <div class="flex items-center gap-3 flex-1 overflow-hidden">
                    <input type="checkbox" ${item.completed ? 'checked' : ''} class="habit-check w-5 h-5 rounded border-white/10 bg-slate-950 text-rose-500 focus:ring-0 accent-rose-500 cursor-pointer shrink-0">
                    <button type="button" class="star-toggle text-lg transition shrink-0" title="Star Mark Non-Negotiable">
                        ${item.starred ? '⭐' : '☆'}
                    </button>
                    <input type="text" value="${item.text}" class="habit-text-input bg-transparent text-slate-200 font-bold focus:outline-none w-full border-b border-transparent focus:border-white/10 pb-0.5 truncate ${item.completed ? 'line-through text-slate-500' : ''}">
                </div>
                <button class="delete-habit text-slate-500 hover:text-rose-400 transition font-bold px-2 py-1 text-sm shrink-0" title="Remove">✕</button>
            `;

            wrapper.querySelector('.habit-check').addEventListener('change', (e) => {
                item.completed = e.target.checked;
                saveAndRefreshMetrics();
                renderHabits();
            });

            wrapper.querySelector('.star-toggle').addEventListener('click', () => {
                item.starred = !item.starred;
                saveAndRefreshMetrics();
                renderHabits();
            });

            wrapper.querySelector('.habit-text-input').addEventListener('input', (e) => {
                item.text = e.target.value;
                saveDayData(getSystemDate(), currentDayData);
            });

            wrapper.querySelector('.delete-habit').addEventListener('click', () => {
                currentDayData.detox.items = currentDayData.detox.items.filter(i => i.id !== item.id);
                saveAndRefreshMetrics();
                renderHabits();
            });

            detoxHabitsContainer.appendChild(wrapper);
        });
    }

    function addNewHabit() {
        const text = newHabitInput.value.trim();
        if (!text) return;

        currentDayData.detox.items.push({
            id: 'det_' + Date.now(),
            text: text,
            completed: false,
            starred: false
        });

        newHabitInput.value = '';
        saveAndRefreshMetrics();
        renderHabits();
    }

    function toggleAllHabits() {
        const items = currentDayData.detox.items;
        const someUncompleted = items.some(i => !i.completed);
        items.forEach(i => i.completed = someUncompleted);
        
        saveAndRefreshMetrics();
        renderHabits();
    }

    function saveAndRefreshMetrics() {
        calculateAndRenderMetrics();
        saveDayData(getSystemDate(), currentDayData);
    }

    function calculateAndRenderMetrics() {
        const items = currentDayData.detox.items || [];
        const starredItems = items.filter(i => i.starred);
        
        let pct = 0;
        if (starredItems.length > 0) {
            const completedStarred = starredItems.filter(i => i.completed).length;
            pct = Math.round((completedStarred / starredItems.length) * 100);
        } else if (items.length > 0) {
            const completed = items.filter(i => i.completed).length;
            pct = Math.round((completed / items.length) * 100);
        }

        currentDayData.detox.pct = pct;

        const completedStarredCount = starredItems.filter(i => i.completed).length;
        if (detoxPctText) detoxPctText.textContent = `${pct}%`;
        if (detoxSummaryText) detoxSummaryText.textContent = `Starred Met: ${completedStarredCount} / ${starredItems.length}`;
        if (detoxProgressBar) detoxProgressBar.style.width = `${pct}%`;

        drawDetoxWheel(pct);
        renderMonthlyReports();
    }

    function drawDetoxWheel(percentage) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        const radius = 76;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 12;
        ctx.stroke();

        ctx.beginPath();
        const endAngle = (2 * Math.PI * (percentage / 100)) - (0.5 * Math.PI);
        ctx.arc(x, y, radius, -0.5 * Math.PI, endAngle);
        
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, '#f43f5e');
        gradient.addColorStop(1, '#f97316');
        
        ctx.strokeStyle = percentage > 0 ? gradient : 'transparent';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    function renderMonthlyReports() {
        if (!monthSelector || !monthlyDetoxList) return;
        const selectedMonth = monthSelector.value;
        if (!selectedMonth) return;

        const entries = getMonthData(selectedMonth);
        monthlyDetoxList.innerHTML = '';

        if (entries.length === 0) {
            monthlyDetoxList.innerHTML = `<div class="p-4 text-center text-slate-500 font-bold bg-black/20 border border-white/5 rounded-xl">No habit detox records logged yet for ${selectedMonth}.</div>`;
            return;
        }

        entries.slice().reverse().forEach(entry => {
            const d = entry.data?.detox || {};
            const pct = d.pct || 0;
            const screen = d.screentime !== undefined ? parseFloat(d.screentime).toFixed(1) : '0.0';
            const items = d.items || [];
            const starred = items.filter(i => i.starred);
            const met = starred.filter(i => i.completed).length;

            const row = document.createElement('div');
            row.className = 'bg-black/30 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm';
            row.innerHTML = `
                <div class="flex items-center gap-3">
                    <span class="font-mono font-black text-rose-400 bg-rose-950/40 border border-rose-500/20 px-3 py-1 rounded-xl">${entry.date}</span>
                    <span class="font-bold text-slate-200">Discipline Score: <strong class="text-white text-base">${pct}%</strong></span>
                </div>
                <div class="flex gap-2 text-xs font-mono">
                    <span class="bg-slate-950 px-3 py-1.5 rounded-xl border border-white/5 text-slate-300">Screentime: ${screen} hrs</span>
                    <span class="bg-slate-950 px-3 py-1.5 rounded-xl border border-white/5 text-rose-300">Starred Completed: ${met} / ${starred.length}</span>
                </div>
            `;
            monthlyDetoxList.appendChild(row);
        });
    }

    init();
});