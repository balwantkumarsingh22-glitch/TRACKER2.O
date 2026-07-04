// js/mindset.js
import { getSystemDate, setSystemDate, getDayData, saveDayData, getMonthData, getForeverPrinciples, saveForeverPrinciples } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const monthSelector = document.getElementById('monthSelector');
    const foreverPrinciplesInput = document.getElementById('foreverPrinciplesInput');
    const saveForeverPrinciplesBtn = document.getElementById('saveForeverPrinciples');
    
    const thoughtEditor = document.getElementById('thoughtEditor');
    const addThoughtBtn = document.getElementById('addThoughtBtn');
    const fontFamilySelector = document.getElementById('fontFamilySelector');
    const thoughtsListContainer = document.getElementById('thoughtsListContainer');
    
    const mindsetPctText = document.getElementById('mindsetPctText');
    const mindsetSummaryText = document.getElementById('mindsetSummaryText');
    const mindsetProgressBar = document.getElementById('mindsetProgressBar');
    const canvas = document.getElementById('mindsetCanvas');
    const monthlyThoughtsList = document.getElementById('monthlyThoughtsList');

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

        // Persistent Forever Principles
        if (foreverPrinciplesInput) {
            foreverPrinciplesInput.value = getForeverPrinciples();
        }

        if (saveForeverPrinciplesBtn) {
            saveForeverPrinciplesBtn.addEventListener('click', () => {
                saveForeverPrinciples(foreverPrinciplesInput.value);
                alert('Forever Principles permanently saved across all dates.');
            });
        }

        // Formatting Suite Button Handlers
        document.querySelectorAll('.fmt-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const cmd = btn.dataset.cmd;
                const val = btn.dataset.val || null;
                document.execCommand(cmd, false, val);
                thoughtEditor.focus();
            });
        });

        if (fontFamilySelector) {
            fontFamilySelector.addEventListener('change', (e) => {
                document.execCommand('fontName', false, e.target.value);
                thoughtEditor.focus();
            });
        }

        if (addThoughtBtn) {
            addThoughtBtn.addEventListener('click', addNewThought);
        }

        loadPageData();
        window.addEventListener('storageUpdated', loadPageData);
    }

    function loadPageData() {
        const currentDate = getSystemDate();
        currentDayData = getDayData(currentDate);

        if (!currentDayData.mindset || !Array.isArray(currentDayData.mindset.thoughtsList)) {
            currentDayData.mindset = {
                thoughtsList: [],
                pct: 0
            };
        }

        renderThoughts();
        calculateAndRenderMetrics();
    }

    function renderThoughts() {
        if (!thoughtsListContainer) return;
        thoughtsListContainer.innerHTML = '';

        const list = currentDayData.mindset.thoughtsList;

        if (list.length === 0) {
            thoughtsListContainer.innerHTML = `<div class="p-5 text-center text-slate-500 font-bold bg-black/30 border border-white/5 rounded-2xl">No reflections logged for today yet. Add at least 4 thoughts above to reach 100%.</div>`;
            return;
        }

        list.forEach((t) => {
            const wrapper = document.createElement('div');
            wrapper.className = 'bg-black/40 border border-white/5 p-4 rounded-2xl flex items-start justify-between gap-4 transition hover:border-white/10 shadow-inner';

            wrapper.innerHTML = `
                <div class="flex-1 overflow-x-auto text-sm leading-relaxed prose prose-invert">${t.html}</div>
                <button class="delete-thought text-slate-500 hover:text-rose-400 transition font-bold px-2 py-1 text-sm shrink-0" title="Delete">✕</button>
            `;

            wrapper.querySelector('.delete-thought').addEventListener('click', () => {
                currentDayData.mindset.thoughtsList = currentDayData.mindset.thoughtsList.filter(item => item.id !== t.id);
                saveAndRefreshMetrics();
                renderThoughts();
            });

            thoughtsListContainer.appendChild(wrapper);
        });
    }

    function addNewThought() {
        const htmlContent = thoughtEditor.innerHTML.trim();
        if (!htmlContent || htmlContent === '<br>') return;

        currentDayData.mindset.thoughtsList.push({
            id: 't_' + Date.now(),
            html: htmlContent
        });

        thoughtEditor.innerHTML = '';
        saveAndRefreshMetrics();
        renderThoughts();
    }

    function saveAndRefreshMetrics() {
        calculateAndRenderMetrics();
        saveDayData(getSystemDate(), currentDayData);
    }

    function calculateAndRenderMetrics() {
        const count = currentDayData.mindset.thoughtsList.length;
        
        // Milestone Rule: 4 thoughts = 100% (25% per thought)
        const pct = Math.min(100, count * 25);
        currentDayData.mindset.pct = pct;

        if (mindsetPctText) mindsetPctText.textContent = `${pct}%`;
        if (mindsetSummaryText) mindsetSummaryText.textContent = `Logged Thoughts: ${count} / 4 (${Math.min(100, count * 25)}% complete)`;
        if (mindsetProgressBar) mindsetProgressBar.style.width = `${pct}%`;

        drawMindsetWheel(pct);
        renderMonthlyReports();
    }

    function drawMindsetWheel(percentage) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        const radius = 34;
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.beginPath();
        const endAngle = (2 * Math.PI * (percentage / 100)) - (0.5 * Math.PI);
        ctx.arc(x, y, radius, -0.5 * Math.PI, endAngle);
        
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
        gradient.addColorStop(0, '#d946ef');
        gradient.addColorStop(1, '#ec4899');
        
        ctx.strokeStyle = percentage > 0 ? gradient : 'transparent';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    function renderMonthlyReports() {
        if (!monthSelector || !monthlyThoughtsList) return;
        const selectedMonth = monthSelector.value;
        if (!selectedMonth) return;

        const entries = getMonthData(selectedMonth);
        monthlyThoughtsList.innerHTML = '';

        if (entries.length === 0) {
            monthlyThoughtsList.innerHTML = `<div class="p-4 text-center text-slate-500 font-bold bg-black/20 border border-white/5 rounded-xl">No life thoughts logged yet for ${selectedMonth}.</div>`;
            return;
        }

        entries.slice().reverse().forEach(entry => {
            const d = entry.data?.mindset || {};
            const list = d.thoughtsList || [];
            const pct = d.pct || 0;

            const row = document.createElement('div');
            row.className = 'bg-black/30 border border-white/5 p-5 rounded-2xl space-y-3';
            
            let thoughtsPreviewHtml = list.map((t, idx) => `
                <div class="bg-slate-950/60 p-3 rounded-xl border border-white/5 text-xs text-slate-300">
                    <span class="text-fuchsia-400 font-bold mr-1">#${idx + 1}:</span> ${t.html}
                </div>
            `).join('');

            if (list.length === 0) {
                thoughtsPreviewHtml = `<p class="text-xs text-slate-500 italic">No specific thoughts logged on this date.</p>`;
            }

            row.innerHTML = `
                <div class="flex justify-between items-center border-b border-white/5 pb-2">
                    <span class="font-mono font-black text-fuchsia-400 bg-fuchsia-950/40 border border-fuchsia-500/20 px-3 py-1 rounded-xl text-sm">${entry.date}</span>
                    <span class="text-sm font-bold text-slate-300">Milestone Progress: <strong class="text-white">${pct}%</strong> (${list.length} / 4 logged)</span>
                </div>
                <div class="space-y-2 pt-1">${thoughtsPreviewHtml}</div>
            `;
            monthlyThoughtsList.appendChild(row);
        });
    }

    init();
});