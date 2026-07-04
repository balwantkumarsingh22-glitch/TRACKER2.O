// js/storage.js

const STORAGE_KEY = 'CORE_SYSTEM_REGISTRY_V2';
const DATE_KEY = 'CORE_SYSTEM_ACTIVE_DATE';
const DEVOTION_IMG_KEY = 'CORE_SYSTEM_DEVOTION_HERO_IMG';
const FOREVER_PRINCIPLES_KEY = 'CORE_SYSTEM_FOREVER_PRINCIPLES';

/**
 * Returns today's date formatted as YYYY-MM-DD in local system time.
 */
export function getTodayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Gets the currently selected system date. Defaults to today if not set.
 */
export function getSystemDate() {
    let activeDate = localStorage.getItem(DATE_KEY);
    if (!activeDate) {
        activeDate = getTodayString();
        localStorage.setItem(DATE_KEY, activeDate);
    }
    return activeDate;
}

/**
 * Sets the active system date and notifies all listeners.
 */
export function setSystemDate(dateStr) {
    if (!dateStr) return;
    localStorage.setItem(DATE_KEY, dateStr);
    window.dispatchEvent(new CustomEvent('storageUpdated', { detail: { date: dateStr } }));
}

/**
 * Retrieves the complete master dataset from localStorage.
 */
export function getAllData() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        console.error('Failed to parse master registry from localStorage:', e);
        return {};
    }
}

/**
 * Returns all historical entries matching a specific Year-Month prefix (e.g., "2026-07").
 */
export function getMonthData(yearMonthStr) {
    const allData = getAllData();
    const matchingDates = Object.keys(allData)
        .filter(dateStr => dateStr.startsWith(yearMonthStr))
        .sort();

    const monthEntries = [];
    matchingDates.forEach(dateStr => {
        monthEntries.push({
            date: dateStr,
            data: allData[dateStr]
        });
    });
    return monthEntries;
}

/**
 * Global storage getter/setter for the custom Devotional Hero Image (Base64).
 */
export function getDevotionImage() {
    return localStorage.getItem(DEVOTION_IMG_KEY) || null;
}

export function saveDevotionImage(base64Str) {
    if (!base64Str) {
        localStorage.removeItem(DEVOTION_IMG_KEY);
    } else {
        localStorage.setItem(DEVOTION_IMG_KEY, base64Str);
    }
    window.dispatchEvent(new CustomEvent('devotionImageUpdated'));
}

/**
 * Global storage getter/setter for persistent Forever Principles.
 */
export function getForeverPrinciples() {
    return localStorage.getItem(FOREVER_PRINCIPLES_KEY) || 
        "1. Never compromise structural integrity for short-term comfort.\n2. Maintain unwavering focus on high-leverage daily actions.\n3. Practice relentless self-accountability across all vectors.";
}

export function saveForeverPrinciples(text) {
    localStorage.setItem(FOREVER_PRINCIPLES_KEY, text);
    window.dispatchEvent(new CustomEvent('principlesUpdated'));
}

/**
 * Returns the upgraded data structure for a new day.
 */
function getDefaultDayStructure() {
    return {
        tasks: {
            items: [
                { id: 't1', text: 'Execute Deep Technical Work Block', completed: false, priority: 'high' },
                { id: 't2', text: 'Review Important Goals Matrix', completed: false, priority: 'medium' }
            ],
            pct: 0,
            notes: ''
        },
        sleep: {
            bedtime: '23:30',
            waketime: '05:30',
            hours: 6.0,
            ratingLabel: 'Optimal / Perfect',
            followCycle: false, // Sleep before 12, wake before 7
            follow4Am6Hr: false, // Wake at 4 AM maintaining exact 6h rest
            pct: 100,
            notes: ''
        },
        devotion: {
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
        },
        detox: {
            items: [
                { id: 'det_1', text: 'No Highly Processed / Junk Foods', completed: false, starred: true },
                { id: 'det_2', text: 'Zero Artificial Dopamine Fixes', completed: false, starred: true },
                { id: 'det_3', text: 'No Mindless Social Media Scrolling', completed: false, starred: true }
            ],
            notes: '',
            pct: 0
        },
        mindset: {
            thoughtsList: [], // Array of daily formatted reflections
            pct: 0
        }
    };
}

/**
 * Retrieves the registry data for a specific date (YYYY-MM-DD).
 */
export function getDayData(dateStr) {
    const allData = getAllData();
    if (!allData[dateStr]) {
        allData[dateStr] = getDefaultDayStructure();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
    }
    return allData[dateStr];
}

/**
 * Saves updated day data back to localStorage and broadcasts the update event.
 */
export function saveDayData(dateStr, dayData) {
    const allData = getAllData();
    allData[dateStr] = dayData;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(allData));
        window.dispatchEvent(new CustomEvent('storageUpdated', { detail: { date: dateStr } }));
    } catch (e) {
        console.error('Error saving day data to localStorage:', e);
    }
}

/**
 * Overwrites the entire master registry (used for backups/resets).
 */
export function saveAllData(newData) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
        window.dispatchEvent(new CustomEvent('storageUpdated', { detail: { fullReset: true } }));
    } catch (e) {
        console.error('Error saving full dataset:', e);
    }
}