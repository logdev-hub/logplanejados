const $$ = selector => [...document.querySelectorAll(selector)];
const STORAGE_KEY = 'logn35-orientacao-checklist';

function showTeam(team) {
  $$('.team-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.team === team));
  $$('.team-panel').forEach(panel => panel.classList.toggle('active', panel.dataset.panel === team));
}

function readChecks() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch { return {}; }
}

function updateProgress() {
  const checks = $$('.area-checklist input[type="checkbox"]'); const done = checks.filter(input => input.checked).length; const total = checks.length; const percent = total ? done / total * 100 : 0;
  document.getElementById('progress-label').textContent = `${done} de ${total} itens concluídos`; document.getElementById('progress-bar').style.width = `${percent}%`;
  const state = {}; checks.forEach((input, index) => { state[index] = input.checked; }); localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function restoreChecks() { const state = readChecks(); $$('.area-checklist input[type="checkbox"]').forEach((input, index) => { input.checked = Boolean(state[index]); input.addEventListener('change', updateProgress); }); updateProgress(); }

$$('.team-tab').forEach(tab => tab.addEventListener('click', () => showTeam(tab.dataset.team)));
document.getElementById('print-page').addEventListener('click', () => window.print());
restoreChecks();
