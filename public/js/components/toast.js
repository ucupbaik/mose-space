// Toast Notification Helper
(function() {
  if (window.Toast) return;
  window.Toast = {
    container: null,

    init() {
      if (!this.container) {
        this.container = document.querySelector('.toast-container');
        if (!this.container) {
          this.container = document.createElement('div');
          this.container.className = 'toast-container';
          this.container.style.cssText = 'position:fixed; bottom:20px; right:20px; z-index:999999; display:flex; flex-direction:column; gap:8px; pointer-events:none;';
          document.body.appendChild(this.container);
        }
      }
    },

    show(message, type = 'amber', duration = 3500) {
      this.init();
      if (!this.container) return;
      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.style.cssText = 'background:#161922; border:1px solid #282c3d; color:#ffffff; padding:10px 16px; border-radius:6px; font-size:13px; font-weight:600; display:flex; align-items:center; gap:8px; box-shadow:0 8px 24px rgba(0,0,0,0.5); pointer-events:auto; transition:all 0.3s ease;';
      
      let icon = 'info';
      let iconColor = '#f59e0b';
      if (type === 'success') { icon = 'check_circle'; iconColor = '#22c55e'; }
      else if (type === 'danger') { icon = 'error'; iconColor = '#ef4444'; }
      else if (type === 'cyan') { icon = 'cell_tower'; iconColor = '#38bdf8'; }

      toast.innerHTML = `
        <span class="material-symbols-outlined" style="font-size:18px; color:${iconColor};">${icon}</span>
        <div style="flex:1;">${message}</div>
      `;

      this.container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }
  };
})();
