// Notificações Toast e Clipboard seguro (iframe-friendly)
export function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  const colors = {
    info: 'bg-slate-900 border-emerald-400 text-emerald-100',
    success: 'bg-emerald-950 border-emerald-400 text-emerald-200',
    warn: 'bg-amber-950 border-amber-400 text-amber-200',
    error: 'bg-rose-950 border-rose-400 text-rose-200'
  };
  el.className = `px-3.5 py-2.5 rounded-xl border-2 shadow-xl font-arcade text-xs ${colors[type] || colors.info}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.style.transition = 'opacity 0.3s, transform 0.3s';
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    setTimeout(() => el.remove(), 320);
  }, 2800);
}

export function copyTextSafe(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(`Código ${text} copiado!`, 'success');
  } catch (e) {
    showToast(`Código da sala: ${text}`, 'info');
  }
}
