/**
 * ELITE STUDY OS - CORE LOGIC
 * Features: Analytics, Strict Mode, Night Dimmer, and Rota Archiving
 */

// 1. DATA DEFINITIONS
const shifts = [
    { id: "M1", n: "Morning D1", c: "#FF6384", t: [{n:"Office (3hrs)", h:3}, {n:"Study 1", h:3}, {n:"Study 2", h:1.5}] },
    { id: "M2", n: "Morning D2", c: "#36A2EB", t: [{n:"Office (3hrs)", h:3}, {n:"Study 1", h:3}, {n:"Study 2", h:1.5}] },
    { id: "E3", n: "Evening D3", c: "#FFCE56", t: [{n:"Study 1", h:2.5}, {n:"Study 2", h:3.5}, {n:"Office (3hrs)", h:3}] },
    { id: "E4", n: "Evening D4", c: "#4BC0C0", t: [{n:"Study 1", h:2.5}, {n:"Study 2", h:3.5}, {n:"Office (3hrs)", h:3}] },
    { id: "N1", n: "Night 1st", c: "#9966FF", isNight: true, t: [{n:"Study 1", h:2.5}, {n:"Study 2", h:4.5}, {n:"Office (3hrs)", h:3}] },
    { id: "N2", n: "Night 2nd", c: "#FF9F40", isNight: true, t: [{n:"Study 1", h:3}, {n:"Study 2", h:2.5}, {n:"Office (3hrs)", h:3}] },
    { id: "OD", n: "Off Day", c: "#95a5a6", t: [{n:"Study 1", h:3}, {n:"Study 2", h:2.5}] },
    { id: "GS", n: "General", c: "#27ae60", t: [{n:"Study 1", h:3}, {n:"Study 2", h:3.5}] }
];

const quotes = [
    "Success is the sum of small efforts repeated daily.",
    "Focus on being productive instead of busy.",
    "Discipline is doing what needs to be done, even if you don't want to.",
    "Your only limit is your mind."
];

let pChart, tChart, swInt, swSec = 0;

// 2. INITIALIZATION
window.onload = () => {
    document.getElementById('daily-quote').innerText = quotes[new Date().getDay() % quotes.length];
    document.getElementById('rota-title').innerText = `Rota ${localStorage.getItem('rota_num') || 1}`;
    renderUI();
    initCharts();
    renderCalendar();
    loadState();
};

// 3. UI RENDERING
function renderUI() {
    const container = document.getElementById('schedule-container');
    container.innerHTML = shifts.map((s, idx) => `
        <div class="shift-card" id="card-${idx}" style="border-top-color:${s.c}">
            <h3 onclick="applyNightDimmer(${idx})" style="cursor:pointer; display:flex; justify-content:space-between;">
                ${s.n} <span>${s.isNight ? '🌙' : ''}</span>
            </h3>
            <table>${s.t.map(task => `
                <tr><td>${task.n}</td><td style="text-align:right">${task.h}h</td>
                <td style="width:30px; text-align:right"><input type="checkbox" class="t-check" data-hrs="${task.h}" data-shift="${idx}" onchange="updateAnalytics()"></td></tr>
            `).join('')}</table>
        </div>
    `).join('');
}

// 4. ANALYTICS & CALENDAR
function updateAnalytics() {
    let total = 0, maxPossible = 0;
    const pData = [], tData = [];
    shifts.forEach((s, i) => {
        const checked = document.querySelectorAll(`.t-check[data-shift="${i}"]:checked`);
        const all = document.querySelectorAll(`.t-check[data-shift="${i}"]`);
        let h = 0, shMax = 0;
        all.forEach(c => shMax += parseFloat(c.dataset.hrs));
        checked.forEach(c => h += parseFloat(c.dataset.hrs));
        pData.push(shMax ? (h / shMax) * 100 : 0);
        tData.push(h);
        total += h; maxPossible += shMax;
    });
    pChart.data.datasets[0].data = pData; tChart.data.datasets[0].data = tData;
    pChart.update(); tChart.update();
    document.getElementById('weekly-total').innerText = total.toFixed(1);
    document.getElementById('efficiency-score').innerText = Math.round((total/maxPossible)*100) + "%";
}

function renderCalendar() {
    const cal = document.getElementById('main-calendar');
    const history = JSON.parse(localStorage.getItem('daily_totals') || '{}');
    const now = new Date();
    document.getElementById('calendar-month-name').innerText = now.toLocaleString('default', { month: 'long', year: 'numeric' });
    
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    cal.innerHTML = '';
    for (let i = 1; i <= daysInMonth; i++) {
        const dateKey = `${now.getFullYear()}-${(now.getMonth()+1).toString().padStart(2,'0')}-${i.toString().padStart(2,'0')}`;
        const hasData = history[dateKey] ? 'cal-has-data' : '';
        cal.innerHTML += `<div class="cal-day ${hasData}">${i}${history[dateKey] ? '<div class="cal-dot"></div>' : ''}</div>`;
    }
}

// 5. CORE FEATURES (Night Dimmer, Strict Mode)
function applyNightDimmer(idx) {
    const body = document.body;
    const alert = document.getElementById('night-alert');
    if (shifts[idx].isNight) {
        body.classList.add('night-mode-active');
        alert.style.display = 'block';
        document.getElementById(`card-${idx}`).classList.add('active-night-card');
    } else {
        body.classList.remove('night-mode-active');
        alert.style.display = 'none';
        document.querySelectorAll('.shift-card').forEach(c => c.classList.remove('active-night-card'));
    }
}

function toggleStrictTimer() {
    const btn = document.getElementById('strict-btn');
    if (swInt) { 
        clearInterval(swInt); swInt = null; btn.innerText = "🔒 Start Strict Focus";
        document.querySelectorAll('.t-check').forEach(c => c.disabled = false);
    } else {
        document.querySelectorAll('.t-check').forEach(c => c.disabled = true);
        btn.innerText = "🔓 Stop (Strict Mode)";
        swInt = setInterval(() => {
            swSec++;
            let h=Math.floor(swSec/3600), m=Math.floor((swSec%3600)/60), s=swSec%60;
            document.getElementById('stopwatch').innerText = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
        }, 1000);
    }
}

// 6. PERSISTENCE & ROTA MANAGEMENT
function saveData() {
    const states = Array.from(document.querySelectorAll('.t-check')).map(c => c.checked);
    localStorage.setItem('study_progress', JSON.stringify(states));
    const today = new Date().toISOString().split('T')[0];
    const history = JSON.parse(localStorage.getItem('daily_totals') || '{}');
    history[today] = parseFloat(document.getElementById('weekly-total').innerText);
    localStorage.setItem('daily_totals', JSON.stringify(history));
    renderCalendar();
    alert("Backup saved to local storage!");
}

function startNewRota() {
    if(confirm("Archive Rota and start a fresh cycle?")) {
        const hist = JSON.parse(localStorage.getItem('rota_history') || '[]');
        hist.push({num: localStorage.getItem('rota_num')||1, hours: document.getElementById('weekly-total').innerText, date: new Date().toLocaleDateString()});
        localStorage.setItem('rota_history', JSON.stringify(hist));
        localStorage.setItem('rota_num', (parseInt(localStorage.getItem('rota_num')||1)+1));
        localStorage.removeItem('study_progress');
        location.reload();
    }
}

function initCharts() {
    pChart = new Chart(document.getElementById('progressChart'), { type: 'line', data: { labels: shifts.map(s=>s.n), datasets: [{ label: '% Done', data: [], borderColor: '#007bff', backgroundColor: 'rgba(0, 123, 255, 0.1)', fill: true, tension: 0.4 }] }, options: { maintainAspectRatio: false } });
    tChart = new Chart(document.getElementById('timeChart'), { type: 'bar', data: { labels: shifts.map(s=>s.n), datasets: [{ label: 'Hours', data: [], backgroundColor: shifts.map(s=>s.c) }] }, options: { maintainAspectRatio: false } });
}

function loadState() {
    const saved = JSON.parse(localStorage.getItem('study_progress'));
    if(saved) { document.querySelectorAll('.t-check').forEach((c, i) => c.checked = saved[i]); updateAnalytics(); }
    const hist = JSON.parse(localStorage.getItem('rota_history') || '[]');
    document.getElementById('history-list').innerHTML = hist.map(h => `<p>Rota ${h.num}: <b>${h.hours}h</b> (${h.date})</p>`).reverse().join('');
}

function toggleTheme() { document.body.classList.toggle('dark-theme'); }

function exportCSV() {
    let csv = "Shift,Hours_Completed\n";
    shifts.forEach((s, i) => csv += `${s.n},${tChart.data.datasets[0].data[i]}\n`);
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'StudyOS_Report.csv'; a.click();
}