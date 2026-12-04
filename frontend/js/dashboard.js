document.addEventListener('DOMContentLoaded', async () => {
await loadKPIs();
await loadEnrolmentChart();
await loadGradeChart();
await loadRecentEnrolments();
});
// ■■ KPI Cards ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
async function loadKPIs() {
try {
const stats = await api.get('/students/stats');
document.getElementById('kpiStudents').textContent = stats.totalStudents;
document.getElementById('kpiCourses').textContent = stats.activeCourses;
document.getElementById('kpiEnrolments').textContent = stats.totalEnrolments;
document.getElementById('kpiAtRisk').textContent = stats.atRiskCount;
} catch (e) {
console.error('KPI load failed', e);
}
}

// ■■ Enrolment Bar Chart ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
async function loadEnrolmentChart() {
const data = await api.get('/enrolments/by-department');
const ctx = document.getElementById('enrolmentChart').getContext('2d');

new Chart(ctx, {
type: 'bar',
data: {
labels: data.map(d => d.DeptCode),
datasets: [{
label: 'Enrolments',
data: data.map(d => d.Count),
backgroundColor: '#1E5FA8',
borderRadius: 6,
}],
},
options: {
responsive: true,
plugins: { legend: { display: false } },
scales: {
y: { beginAtZero: true, grid: { color: '#EFF4FA' } },
x: { grid: { display: false } },
},
},
});
}

// ■■ Grade Doughnut Chart ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
async function loadGradeChart() {
const data = await api.get('/grades/distribution');
const ctx = document.getElementById('gradeChart').getContext('2d');

new Chart(ctx, {
type: 'doughnut',
data: {
labels: data.map(d => d.GradeBand),
datasets: [{
data: data.map(d => d.Count),
backgroundColor: ['#2E7D32','#1E5FA8','#F4A261','#C62828'],
borderWidth: 0,
}],
},
options: {
responsive: true,
cutout: '65%',
plugins: {
legend: { position: 'bottom', labels: { padding: 12, font: { size: 11 } } },
},
},
});
}

// ■■ Recent Enrolments Table ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
async function loadRecentEnrolments() {
const rows = await api.get('/enrolments?limit=8&order=desc');
const container = document.getElementById('recentTable');

container.innerHTML = `
<table class="data-table">
<thead>
<tr>
<th>Student</th><th>Course</th>
<th>Enrolled</th><th>Status</th>
</tr>
</thead>
<tbody>
${rows.map(r => `
<tr>
<td>${r.StudentName}</td>
<td>${r.CourseCode} — ${r.CourseName}</td>
<td>${new Date(r.EnrolmentDate).toLocaleDateString('en-GB')}</td>
<td><span class="badge badge--${r.Status==='Active'?'success':'warning'}">
${r.Status}</span></td>
</tr>`).join('')}
</tbody>
</table>`;
}

// ■■ Sidebar toggle ■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■■
function toggleSidebar() {
document.getElementById('sidebar').classList.toggle('open');
102 }
