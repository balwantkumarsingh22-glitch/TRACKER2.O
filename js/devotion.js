// js/devotion.js
import { getSystemDate, setSystemDate, getDayData, saveDayData, getMonthData, getDevotionImage, saveDevotionImage } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const monthSelector = document.getElementById('monthSelector');
    const devotionHabitsContainer = document.getElementById('devotionHabitsContainer');
    const addPracticeForm = document.getElementById('addPracticeForm');
    const newPracticeInput = document.getElementById('newPracticeInput');
    const notesDevotion = document.getElementById('notes-devotion');
    const devotionPctText = document.getElementById('devotionPctText');
    const devotionSummaryText = document.getElementById('devotionSummaryText');
    const devotionProgressBar = document.getElementById('devotionProgressBar');
    const toggleAllDevotion = document.getElementById('toggleAllDevotion');
    const canvas = document.getElementById('devotionCanvas');
    const monthlyDevotionList = document.getElementById('monthlyDevotionList');

    // Hero Image DOM elements
    const devotionImgInput = document.getElementById('devotionImgInput');
    const clearDevotionImg = document.getElementById('clearDevotionImg');
    const heroImgContainer = document.getElementById('heroImgContainer');
    const devotionHeroImg = document.getElementById('devotionHeroImg');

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
            monthSelector.addEventListener('change', renderMonthlyArchive);
        }

        if (toggleAllDevotion) toggleAllDevotion.addEventListener('click', toggleAllHabits);

        if (addPracticeForm) {
            addPracticeForm.addEventListener('submit', (e) => {
                e.preventDefault();
                addNewPractice();
            });
        }

        if (notesDevotion) {
            notesDevotion.addEventListener('input', (e) => {
                currentDayData.devotion.notes = e.target.value;
                saveDayData(getSystemDate(), currentDayData);
            });
        }

        // Hero Image Events
        if (devotionImgInput) {
            devotionImgInput.addEventListener('change', handleImageUpload);
        }

        if (clearDevotionImg) {
            clearDevotionImg.addEventListener('click', () => {
                saveDevotionImage(null);
            });
        }

        loadHeroBanner();
        window.addEventListener('devotionImageUpdated', loadHeroBanner);

        loadPageData();
        window.addEventListener('storageUpdated', loadPageData);
    }

    function loadHeroBanner() {
        const imgData = getDevotionImage();
        if (imgData) {
            devotionHeroImg.src = imgData;
            heroImgContainer.classList.remove('hidden');
            clearDevotionImg.classList.remove('hidden');
        } else {
            devotionHeroImg.src = '';
            heroImgContainer.classList.add('hidden');
            clearDevotionImg.classList.add('hidden');
        }
    }

    function handleImageUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            saveDevotionImage(event.target.result);
        };
        reader.readAsDataURL(file);
    }

    function loadPageData() {
        const currentDate = getSystemDate();
        currentDayData = getDayData(currentDate);

        if (!currentDayData.devotion || !currentDayData.devotion.items || currentDayData.devotion.items.length === 0) {
            currentDayData.devotion = {
                items: [
                    { id: 'dev_1', text: 'Nam Jap', completed: false, starred: true },
                    { id: 'dev_2', text: 'Shree Hit Chaurasi Ji 12 Pad', completed: false, starred: true },
                    { id: 'dev_3', text: 'Shree Radha Sudha Nidhi Ji 10 Shloka', completed: false, starred: false },
                    { id: 'dev_4', text: 'Shree Sewak Vani Ji 5 Chand', completed: false, starred: false },
                    { id: 'dev_5', text: 'Shree Vrindavan Sat Leela 10 Pad', completed: false, starred: false },
                    { id: 'dev_6', text: 'Nitya Path Rasopasana Sampurn', completed: false, starred: true },
                    { id: 'dev_7', text: 'Stotrawali', completed: false, starred: false },
                    { id: 'dev_8', text: 'Yamunashtakam', completed: false, starred: false }
                ],
                notes: '',
                pct: 0
            };
        }

        if (notesDevotion) notesDevotion.value = currentDayData.devotion.notes || '';

        renderHabits();
        calculateAndRenderMetrics();
    }

    function renderHabits() {
        if (!devotionHabitsContainer) return;
        devotionHabitsContainer.innerHTML = '';

        currentDayData.devotion.items.forEach((item) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'bg-black/40 border border-amber-500/20 p-4 rounded-2xl flex items-center justify-between gap-3 transition-all duration-200 hover:border-amber-500/40 shadow-inner';

            wrapper.innerHTML = `
                <div class="flex items-center gap-3 flex-1 overflow-hidden">
                    <input type="checkbox" ${item.completed ? 'checked' : ''} class="habit-check w-5 h-5 rounded border-amber-500/30 bg-slate-950 text-amber-500 focus:ring-0 accent-amber-500 cursor-pointer shrink-0">
                    <button type="button" class="star-toggle text-lg transition shrink-0" title="Star Mark Non-Negotiable">
                        ${item.starred ? '⭐' : '☆'}
                    </button>
                    <input type="text" value="${item.text}" class="habit-text-input bg-transparent text-amber-100 font-bold focus:outline-none w-full border-b border-transparent focus:border-amber-500/30 pb-0.5 truncate ${item.completed ? 'line-through text-amber-400/50' : ''}">
                </div>
                <button class="delete-practice text-amber-500/40 hover:text-red-400 transition font-bold px-2 py-1 text-sm shrink-0" title="Remove">✕</button>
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

            wrapper.querySelector('.delete-practice').addEventListener('click', () => {
                currentDayData.devotion.items = currentDayData.devotion.items.filter(i => i.id !== item.id);
                saveAndRefreshMetrics();
                renderHabits();
            });

            devotionHabitsContainer.appendChild(wrapper);
        });
    }

    function addNewPractice() {
        const text = newPracticeInput.value.trim();
        if (!text) return;

        currentDayData.devotion.items.push({
            id: 'dev_' + Date.now(),
            text: text,
            completed: false,
            starred: false
        });

        newPracticeInput.value = '';
        saveAndRefreshMetrics();
        renderHabits();
    }

    function toggleAllHabits() {
        const items = currentDayData.devotion.items;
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
        const items = currentDayData.devotion.items || [];
        const starredItems = items.filter(i => i.starred);
        
        let pct = 0;
        if (starredItems.length > 0) {
            const completedStarred = starredItems.filter(i => i.completed).length;
            pct = Math.round((completedStarred / starredItems.length) * 100);
        } else if (items.length > 0) {
            // Fallback: If no items are starred, calculate across all active checkboxes
            const completed = items.filter(i => i.completed).length;
            pct = Math.round((completed / items.length) * 100);
        }

        currentDayData.devotion.pct = pct;

        const completedStarredCount = starredItems.filter(i => i.completed).length;
        if (devotionPctText) devotionPctText.textContent = `${pct}%`;
        if (devotionSummaryText) devotionSummaryText.textContent = `Starred Met: ${completedStarredCount} / ${starredItems.length}`;
        if (devotionProgressBar) devotionProgressBar.style.width = `${pct}%`;

        drawDevotionWheel(pct);
        renderMonthlyArchive();
    }

    function drawDevotionWheel(percentage) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        const radius = 76;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.1)';
        ctx.lineWidth = 12;
        ctx.stroke();

        ctx.beginPath();
        const endAngle = (2 * Math.PI * (percentage / 100)) - (0.5 * Math.PI);
        ctx.arc(x, y, radius, -0.5 * Math.PI, endAngle);
        
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, '#f59e0b');
        gradient.addColorStop(1, '#fbbf24');
        
        ctx.strokeStyle = percentage > 0 ? gradient : 'transparent';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    function renderMonthlyArchive() {
        if (!monthSelector || !monthlyDevotionList) return;
        const selectedMonth = monthSelector.value;
        if (!selectedMonth) return;

        const entries = getMonthData(selectedMonth);
        monthlyDevotionList.innerHTML = '';

        if (entries.length === 0) {
            monthlyDevotionList.innerHTML = `<div class="p-4 text-center text-amber-400/60 font-bold bg-black/30 border border-amber-500/20 rounded-xl">No devotional records found for ${selectedMonth}.</div>`;
            return;
        }

        entries.slice().reverse().forEach(entry => {
            const d = entry.data?.devotion || {};
            const pct = d.pct || 0;
            const items = d.items || [];
            const starred = items.filter(i => i.starred);
            const met = starred.filter(i => i.completed).length;

            const row = document.createElement('div');
            row.className = 'bg-black/40 border border-amber-500/20 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm';
            row.innerHTML = `
                <div class="flex items-center gap-3">
                    <span class="font-mono font-black text-amber-300 bg-amber-950/60 border border-amber-500/30 px-3 py-1 rounded-xl">${entry.date}</span>
                    <span class="font-bold text-amber-100">Daily Alignment Score: <strong class="text-white text-base">${pct}%</strong></span>
                </div>
                <div class="text-xs font-mono text-amber-300/80 bg-slate-950 px-3 py-1.5 rounded-xl border border-amber-500/20">
                    Starred Practices Completed: ${met} / ${starred.length}
                </div>
            `;
            monthlyDevotionList.appendChild(row);
        });
    }

    init();
});