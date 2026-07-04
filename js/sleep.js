// js/sleep.js
import { getSystemDate, setSystemDate, getDayData, saveDayData, getMonthData } from './storage.js';

document.addEventListener('DOMContentLoaded', () => {
    const datePicker = document.getElementById('datePicker');
    const monthSelector = document.getElementById('monthSelector');
    const sleepBedtime = document.getElementById('sleepBedtime');
    const sleepWakeup = document.getElementById('sleepWakeup');
    const calculatedHoursDisplay = document.getElementById('calculatedHoursDisplay');
    const autoRatingDisplay = document.getElementById('autoRatingDisplay');
    const checkFollowCycle = document.getElementById('checkFollowCycle');
    const check4Am6Hr = document.getElementById('check4Am6Hr');
    const notesSleep = document.getElementById('notes-sleep');
    const sleepPctText = document.getElementById('sleepPctText');
    const sleepProgressBar = document.getElementById('sleepProgressBar');
    const canvas = document.getElementById('sleepCanvas');

    // Monthly UI elements
    const monthlyAvgDuration = document.getElementById('monthlyAvgDuration');
    const monthlyCycleAdherence = document.getElementById('monthlyCycleAdherence');
    const monthly4AmAdherence = document.getElementById('monthly4AmAdherence');
    const monthlySleepList = document.getElementById('monthlySleepList');
    const sleepGraphCanvas = document.getElementById('sleepGraphCanvas');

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

        if (sleepBedtime) {
            sleepBedtime.addEventListener('change', (e) => {
                currentDayData.sleep.bedtime = e.target.value;
                recalculateAndSave();
            });
        }

        if (sleepWakeup) {
            sleepWakeup.addEventListener('change', (e) => {
                currentDayData.sleep.waketime = e.target.value;
                recalculateAndSave();
            });
        }

        if (checkFollowCycle) {
            checkFollowCycle.addEventListener('change', (e) => {
                currentDayData.sleep.followCycle = e.target.checked;
                recalculateAndSave();
            });
        }

        if (check4Am6Hr) {
            check4Am6Hr.addEventListener('change', (e) => {
                currentDayData.sleep.follow4Am6Hr = e.target.checked;
                recalculateAndSave();
            });
        }

        if (notesSleep) {
            notesSleep.addEventListener('input', (e) => {
                currentDayData.sleep.notes = e.target.value;
                saveDayData(getSystemDate(), currentDayData);
            });
        }

        loadPageData();
        window.addEventListener('storageUpdated', loadPageData);
    }

    function loadPageData() {
        const currentDate = getSystemDate();
        currentDayData = getDayData(currentDate);

        if (!currentDayData.sleep) {
            currentDayData.sleep = {
                bedtime: '23:30',
                waketime: '05:30',
                hours: 6.0,
                ratingLabel: 'Optimal / Perfect',
                followCycle: false,
                follow4Am6Hr: false,
                pct: 100,
                notes: ''
            };
        }

        if (sleepBedtime) sleepBedtime.value = currentDayData.sleep.bedtime || '23:30';
        if (sleepWakeup) sleepWakeup.value = currentDayData.sleep.waketime || '05:30';
        if (checkFollowCycle) checkFollowCycle.checked = !!currentDayData.sleep.followCycle;
        if (check4Am6Hr) check4Am6Hr.checked = !!currentDayData.sleep.follow4Am6Hr;
        if (notesSleep) notesSleep.value = currentDayData.sleep.notes || '';

        recalculateAndSave(false); // False prevents unnecessary save loop on initial render
        renderMonthlyReports();
    }

    function calculateDurationHours(bedStr, wakeStr) {
        if (!bedStr || !wakeStr) return 0;
        const [bedH, bedM] = bedStr.split(':').map(Number);
        const [wakeH, wakeM] = wakeStr.split(':').map(Number);

        let bedMinutes = bedH * 60 + bedM;
        let wakeMinutes = wakeH * 60 + wakeM;

        // If waking up earlier in the day than sleeping, add 24 hours (1440 minutes) for overnight math
        if (wakeMinutes <= bedMinutes) {
            wakeMinutes += 1440;
        }

        const diffMinutes = wakeMinutes - bedMinutes;
        return parseFloat((diffMinutes / 60).toFixed(1));
    }

    function classifySleepRating(hours) {
        if (hours < 6.0) return 'Fragmented / Unhealthy';
        if (hours === 6.0) return 'Good / Balanced';
        if (hours === 7.0) return 'Optimal / Restored';
        if (hours > 7.0) return 'Excessive / Lethargic';
        // Fallback range between 6.1 and 6.9 hours
        return 'Healthy Moderate';
    }

    function recalculateAndSave(shouldSave = true) {
        const h = calculateDurationHours(currentDayData.sleep.bedtime, currentDayData.sleep.waketime);
        currentDayData.sleep.hours = h;

        const rating = classifySleepRating(h);
        currentDayData.sleep.ratingLabel = rating;

        // Calculate Discipline Percentage
        // Base points from duration + bonus for checking discipline boxes
        let baseScore = 50;
        if (h === 6.0 || h === 7.0) baseScore = 70;
        else if (h >= 5.5 && h <= 7.5) baseScore = 60;
        else baseScore = 40;

        if (currentDayData.sleep.followCycle) baseScore += 15;
        if (currentDayData.sleep.follow4Am6Hr) baseScore += 15;

        const finalPct = Math.min(100, baseScore);
        currentDayData.sleep.pct = finalPct;

        // Update DOM elements
        if (calculatedHoursDisplay) {
            calculatedHoursDisplay.innerHTML = `${h.toFixed(1)} <span class="text-base font-sans font-bold text-slate-400">Hours</span>`;
        }

        if (autoRatingDisplay) {
            autoRatingDisplay.textContent = rating;
            autoRatingDisplay.className = 'inline-block mt-1 px-4 py-2 rounded-xl text-sm font-black uppercase tracking-wider border ';
            if (rating.includes('Unhealthy') || rating.includes('Excessive')) {
                autoRatingDisplay.className += 'bg-rose-950/60 text-rose-300 border-rose-500/30';
            } else if (rating.includes('Optimal') || rating.includes('Balanced')) {
                autoRatingDisplay.className += 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30';
            } else {
                autoRatingDisplay.className += 'bg-purple-950/60 text-purple-300 border-purple-500/30';
            }
        }

        if (sleepPctText) sleepPctText.textContent = `${finalPct}%`;
        if (sleepProgressBar) sleepProgressBar.style.width = `${finalPct}%`;

        drawSleepWheel(finalPct);

        if (shouldSave) {
            saveDayData(getSystemDate(), currentDayData);
            renderMonthlyReports();
        }
    }

    function drawSleepWheel(percentage) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const x = canvas.width / 2;
        const y = canvas.height / 2;
        const radius = 80;
        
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
        gradient.addColorStop(0, '#a855f7');
        gradient.addColorStop(1, '#6366f1');
        
        ctx.strokeStyle = percentage > 0 ? gradient : 'transparent';
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    function renderMonthlyReports() {
        if (!monthSelector || !monthlySleepList) return;
        const selectedMonth = monthSelector.value;
        if (!selectedMonth) return;

        const entries = getMonthData(selectedMonth);

        if (entries.length === 0) {
            monthlySleepList.innerHTML = `<div class="p-4 text-center text-slate-500 font-bold bg-black/20 border border-white/5 rounded-xl">No sleep metrics logged yet for ${selectedMonth}.</div>`;
            if (monthlyAvgDuration) monthlyAvgDuration.textContent = '0.0h';
            if (monthlyCycleAdherence) monthlyCycleAdherence.textContent = '0%';
            if (monthly4AmAdherence) monthly4AmAdherence.textContent = '0%';
            drawGraph([]);
            return;
        }

        let totalHours = 0;
        let cycleCount = 0;
        let precisionCount = 0;

        monthlySleepList.innerHTML = '';
        entries.slice().reverse().forEach(entry => {
            const d = entry.data?.sleep || {};
            const h = d.hours || 0;
            totalHours += h;
            if (d.followCycle) cycleCount++;
            if (d.follow4Am6Hr) precisionCount++;

            const row = document.createElement('div');
            row.className = 'bg-black/30 border border-white/5 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-sm';
            row.innerHTML = `
                <div class="flex items-center gap-3">
                    <span class="font-mono font-black text-purple-400 bg-purple-950/40 border border-purple-500/20 px-2.5 py-1 rounded-lg">${entry.date}</span>
                    <span class="font-bold text-slate-200">${h.toFixed(1)} Hours (<span class="text-purple-300">${d.ratingLabel || 'N/A'}</span>)</span>
                </div>
                <div class="flex gap-2 text-xs font-mono">
                    <span class="px-2 py-1 rounded border ${d.followCycle ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-900 text-slate-500 border-white/5'}">General Cycle</span>
                    <span class="px-2 py-1 rounded border ${d.follow4Am6Hr ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-900 text-slate-500 border-white/5'}">4 AM Precision</span>
                </div>
            `;
            monthlySleepList.appendChild(row);
        });

        const count = entries.length;
        if (monthlyAvgDuration) monthlyAvgDuration.textContent = `${(totalHours / count).toFixed(1)}h`;
        if (monthlyCycleAdherence) monthlyCycleAdherence.textContent = `${Math.round((cycleCount / count) * 100)}%`;
        if (monthly4AmAdherence) monthly4AmAdherence.textContent = `${Math.round((precisionCount / count) * 100)}%`;

        drawGraph(entries);
    }

    function drawGraph(entries) {
        if (!sleepGraphCanvas) return;
        const ctx = sleepGraphCanvas.getContext('2d');
        const width = sleepGraphCanvas.parentElement.clientWidth;
        const height = sleepGraphCanvas.parentElement.clientHeight;
        sleepGraphCanvas.width = width;
        sleepGraphCanvas.height = height;

        ctx.clearRect(0, 0, width, height);

        if (entries.length < 2) {
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Log at least 2 days in this month to render duration curve.', width / 2, height / 2);
            return;
        }

        const maxHours = 12;
        const padding = 30;
        const stepX = (width - padding * 2) / (entries.length - 1);

        ctx.beginPath();
        entries.forEach((entry, idx) => {
            const h = Math.min(maxHours, entry.data?.sleep?.hours || 0);
            const x = padding + idx * stepX;
            const y = height - padding - ((h / maxHours) * (height - padding * 2));
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw points
        entries.forEach((entry, idx) => {
            const h = Math.min(maxHours, entry.data?.sleep?.hours || 0);
            const x = padding + idx * stepX;
            const y = height - padding - ((h / maxHours) * (height - padding * 2));
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        });
    }

    init();
});