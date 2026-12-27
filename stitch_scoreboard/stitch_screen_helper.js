/**
 * STITCH SCREEN HELPER (Arena Telemetry OS)
 * Provides Menu Back Button, Live Status Badge, and Mockup Intercept Toast for all 86 secondary screens.
 */
(function() {
  function initHelper() {
    // 1. Create floating top navigation bar
    const bar = document.createElement('div');
    bar.id = 'stitch-screen-nav-bar';
    bar.style.cssText = `
      position: fixed;
      top: 10px;
      right: 14px;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 10px;
      background: rgba(10, 14, 20, 0.88);
      border: 1px solid rgba(0, 242, 254, 0.4);
      border-radius: 999px;
      padding: 6px 14px;
      backdrop-filter: blur(12px);
      box-shadow: 0 8px 32px rgba(0,0,0,0.7), 0 0 15px rgba(0,242,254,0.15);
      font-family: 'Space Grotesk', Inter, sans-serif;
      font-size: 11.5px;
      color: #dfe2eb;
      user-select: none;
      transition: all 0.2s ease;
    `;

    // Live Badge
    const badge = document.createElement('div');
    badge.style.cssText = 'display:flex; align-items:center; gap:6px; font-weight:700; color:#54ffaa; letter-spacing:0.04em;';
    badge.innerHTML = `<span style="width:7px; height:7px; border-radius:50%; background:#0affa1; box-shadow:0 0 8px #0affa1; display:inline-block; animation: pulse 2s infinite;"></span><span>MOCKUP PREVIEW</span>`;

    // Separator
    const sep = document.createElement('span');
    sep.style.cssText = 'color:rgba(255,255,255,0.2);';
    sep.textContent = '|';

    // Back to Menu Button
    const backBtn = document.createElement('a');
    backBtn.href = '/scoreboard/';
    backBtn.style.cssText = `
      display: flex;
      align-items: center;
      gap: 5px;
      color: #00f2fe;
      text-decoration: none;
      font-weight: 700;
      transition: color 0.15s;
    `;
    backBtn.innerHTML = `<span>⬅</span><span>Menu Score Board</span>`;
    backBtn.onmouseover = () => backBtn.style.color = '#fff';
    backBtn.onmouseout = () => backBtn.style.color = '#00f2fe';

    bar.appendChild(badge);
    bar.appendChild(sep);
    bar.appendChild(backBtn);
    document.body.appendChild(bar);

    // 2. Toast container
    const toastBox = document.createElement('div');
    toastBox.id = 'stitch-toast-box';
    toastBox.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999999;
      display: flex;
      flex-direction: column;
      gap: 8px;
      pointer-events: none;
    `;
    document.body.appendChild(toastBox);

    function showToast(msg) {
      const t = document.createElement('div');
      t.style.cssText = `
        background: rgba(16, 20, 26, 0.95);
        border: 1px solid #00f2fe;
        color: #e0fdff;
        padding: 10px 16px;
        border-radius: 8px;
        font-family: 'Space Grotesk', Inter, sans-serif;
        font-size: 12px;
        font-weight: 600;
        box-shadow: 0 10px 30px rgba(0,0,0,0.8), 0 0 12px rgba(0,242,254,0.3);
        transform: translateY(10px);
        opacity: 0;
        transition: all 0.25s ease;
        pointer-events: auto;
        max-width: 380px;
        line-height: 1.4;
      `;
      t.textContent = msg;
      toastBox.appendChild(t);
      setTimeout(() => {
        t.style.transform = 'translateY(0)';
        t.style.opacity = '1';
      }, 10);
      setTimeout(() => {
        t.style.opacity = '0';
        t.style.transform = 'translateX(20px)';
        setTimeout(() => t.remove(), 300);
      }, 4000);
    }

    // 3. Intercept all href="#" links to prevent jumping and show toast
    document.addEventListener('click', function(e) {
      const a = e.target.closest('a');
      if (a) {
        const href = a.getAttribute('href');
        if (href === '#' || href === '' || href === 'javascript:void(0)') {
          e.preventDefault();
          showToast('ℹ️ Layar ini adalah mockup desain interaktif Google Stitch. Buka Suite Utama atau Suite Sepak Bola untuk kontrol live end-to-end.');
        }
      }
    }, true);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHelper);
  } else {
    initHelper();
  }
})();
