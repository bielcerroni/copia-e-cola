'use strict';
const defaults = globalThis.CopiaColaUtils.DEFAULTS;
const form = document.getElementById('preferences');
const status = document.getElementById('status');
const saveButton = document.getElementById('saveButton');
const recentCount = document.getElementById('recentCount');
const maxFileMB = document.getElementById('maxFileMB');
const showClipboard = document.getElementById('showClipboard');
const excludedSites = document.getElementById('excludedSites');

function updatePreview() {
  const count = Number(recentCount.value);
  document.getElementById('previewRecent').textContent =
    Number.isInteger(count) && count >= 1 && count <= 20 ? `${count} ${count === 1 ? 'arquivo' : 'arquivos'}` : '—';
  document.getElementById('previewClipboardLabel').hidden = !showClipboard.checked;
  document.getElementById('previewClipboard').hidden = !showClipboard.checked;
}
function setStatus(message, state = '') {
  status.textContent = message;
  status.dataset.state = state;
}
chrome.storage.local.get(defaults).then(data => {
  const settings = {...defaults, ...data};
  recentCount.value = settings.recentCount;
  maxFileMB.value = settings.maxFileMB;
  showClipboard.checked = settings.showClipboard;
  excludedSites.value = (settings.excludedSites || []).join('\n');
  updatePreview();
}).catch(() => setStatus('Não foi possível carregar as preferências.', 'error'));

form.addEventListener('input', () => {updatePreview(); setStatus('Há alterações não salvas.');});
form.addEventListener('change', () => {updatePreview(); setStatus('Há alterações não salvas.');});
form.addEventListener('submit', async event => {
  event.preventDefault();
  const count = Number(recentCount.value);
  const limit = Number(maxFileMB.value);
  if (!Number.isInteger(count) || count < 1 || count > 20 ||
      !Number.isInteger(limit) || limit < 1 || limit > 40) {
    setStatus('Confira os limites informados antes de salvar.', 'error');
    return;
  }
  saveButton.disabled = true;
  setStatus('Salvando preferências…');
  try {
    await chrome.storage.local.set({
      recentCount: count,
      maxFileMB: limit,
      showClipboard: showClipboard.checked,
      excludedSites: excludedSites.value.split(/[\n,]/).map(site => site.trim()).filter(Boolean)
    });
    setStatus('Preferências salvas com sucesso.', 'saved');
  } catch (_) {
    setStatus('Não foi possível salvar. Tente novamente.', 'error');
  } finally {
    saveButton.disabled = false;
  }
});
