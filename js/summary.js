// js/summary.js
import { getSystemDate, setSystemDate, getDayData, getMonthData, getAllData, saveAllData } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const monthSelector = document.getElementById('monthSelector');
    const finalScoreText = document.getElementById('finalScoreText');
    const compositeProgressBar = document.getElementById('compositeProgressBar');
    const sumDaily = document.getElementById('sumDaily');
    const sumSleep = document.getElementById('sumSleep');
    const sumDevotion = document.getElementById('sumDevotion');
    const sumHabits = document.getElementById('sumHabits');
    const sumThoughts = document.getElementById('sumThoughts');
    const monthlyReportContainer = document.getElementById('monthlyReportContainer');
    const btnExportBackup = document.getElementById('btnExportBackup');
    const btnImportBackup = document.getElementById('btnImportBackup');

    function init() {
        const currentDate = getSystemDate();
        
        if (datePicker) {
            datePicker.value = currentDate;
            datePicker.addEventListener('change', (e) => {
                setSystemDate(e.target.value);
                renderDashboard();
            });
        }

        if (monthSelector) {
            // Default month selector to the current active Year-Month prefix
            monthSelector.value = currentDate.substring(0, 7);
            monthSelector.addEventListener('change', renderMonthlyArchive);
        }

        if (btnExportBackup) btnExportBackup.addEventListener('click', exportData);
        if (btnImportBackup) btnImportBackup.addEventListener('change', importData);

        renderDashboard();
        window.addEventListener('storageUpdated', renderDashboard);
    }

    function renderDashboard() {
        const currentDate = getSystemDate();
        const dayData = getDayData(currentDate);

        // Extract individual vector percentages safely
        const tasksScore = dayData?.tasks?.pct ?? 0;
        const sleepScore = dayData?.sleep?.pct ?? 0;
        const devotionScore = dayData?.devotion?.pct ?? 0;
        const detoxScore = dayData?.detox?.pct ?? 0;
        const mindsetScore = dayData?.mindset?.pct ?? 0;

        // Calculate Overall Composite Percentage across all 5 core modules
        const compositeScore = Math.round((tasksScore + sleepScore + devotionScore + detoxScore + mindsetScore) / 5);

        // Update DOM Elements
        if (finalScoreText) finalScoreText.textContent = `${compositeScore}%`;
        if (compositeProgressBar) compositeProgressBar.style.width = `${compositeScore}%`;
        if (sumDaily) sumDaily.textContent = `${tasksScore}%`;
        if (sumSleep) sumSleep.textContent = `${sleepScore}%`;
        if (sumDevotion) sumDevotion.textContent = `${devotionScore}%`;
        if (sumHabits) sumHabits.textContent = `${detoxScore}%`;
        if (sumThoughts) sumThoughts.textContent = `${mindsetScore}%`;

        renderMonthlyArchive();
    }

    function renderMonthlyArchive() {
        if (!monthlyReportContainer || !monthSelector) return;
        monthlyReportContainer.innerHTML = '';

        const selectedMonth = monthSelector.value;
        if (!selectedMonth) return;

        const monthEntries = getMonthData(selectedMonth);

        if (monthEntries.length === 0) {
            monthlyReportContainer.innerHTML = `
                <div class="p-6 text-center text-slate-500 font-bold bg-black/20 border border-white/5 rounded-2xl">
                    No activity entries recorded yet for ${selectedMonth}. Data displays automatically as days are logged.
                </div>`;
            return;
        }

        // Sort entries in descending order (newest day first)
        monthEntries.reverse().forEach(entry => {
            const dateStr = entry.date;
            const d = entry.data;

            const t = d?.tasks?.pct ?? 0;
            const s = d?.sleep?.pct ?? 0;
            const dev = d?.devotion?.pct ?? 0;
            const det = d?.detox?.pct ?? 0;
            const m = d?.mindset?.pct ?? 0;
            const avg = Math.round((t + s + dev + det + m) / 5);

            const row = document.createElement('div');
            row.className = 'bg-black/30 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition hover:border-white/10 shadow-inner';
            
            row.innerHTML = `
                <div class="flex items-center gap-4">
                    <div class="font-mono font-black text-cyan-400 bg-cyan-950/40 border border-cyan-500/20 px-3 py-1.5 rounded-xl text-sm">${dateStr}</div>
                    <span class="text-sm font-bold text-slate-300">Daily Composite: <strong class="text-white text-base">${avg}%</strong></span>
                </div>
                <div class="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-300">
                    <span class="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5" title="Activity Tracker">🚀 ${t}%</span>
                    <span class="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5" title="Sleep Health">🌙 ${s}%</span>
                    <span class="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5" title="Devotional Growth">📿 ${dev}%</span>
                    <span class="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5" title="Habit Detox">🛡️ ${det}%</span>
                    <span class="bg-slate-950 px-3 py-1.5 rounded-lg border border-white/5" title="Life Thoughts">💭 ${m}%</span>
                </div>
            `;

            monthlyReportContainer.appendChild(row);
        });
    }

    function exportData() {
        const allData = getAllData();
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(allData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `core_system_backup_${getSystemDate()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }

    function importData(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const importedData = JSON.parse(e.target.result);
                saveAllData(importedData);
                alert('Master registry restored successfully.');
            } catch (err) {
                alert('Invalid backup file format. Restore failed.');
            }
        };
        reader.readAsText(file);
    }

    init();
});