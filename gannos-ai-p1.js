/* Gannos AI pintar — bagian 1: tampilan robot dan jendela obrolan */
(function () {
  'use strict';
  try {
    if (window.__gannosAI) return;
    window.__gannosAI = true;
    var css = [
      '#gannos-root{position:fixed;inset:auto 0 0 auto;pointer-events:none;z-index:9998;font-family:inherit}',
      '#gannos-root *{box-sizing:border-box}',
      '#gannos-btn{pointer-events:auto;position:fixed;right:16px;bottom:84px;width:74px;height:74px;border:0;border-radius:50%;padding:0;cursor:grab;touch-action:none;user-select:none;-webkit-tap-highlight-color:transparent;background:radial-gradient(circle at 35% 28%,#7fe3ff 0%,#2f9cf4 48%,#1b6fd6 100%);box-shadow:0 10px 24px rgba(20,90,180,.45),0 0 0 4px rgba(255,255,255,.85);transition:transform .15s ease}',
      '#gannos-btn:hover{transform:translateY(-2px) scale(1.04)}',
      '#gannos-btn svg{width:100%;height:100%;display:block}',
      '#gannos-btn.gn-drag{cursor:grabbing;transition:none}',
      '#gannos-btn.gn-talking{animation:gnp .32s ease-in-out infinite}',
      '@keyframes gnp{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}',
      '#gannos-panel{pointer-events:auto;position:fixed;right:16px;bottom:16px;width:370px;max-width:calc(100vw - 24px);height:540px;max-height:calc(100vh - 100px);display:flex;flex-direction:column;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 20px 50px rgba(15,40,80,.32);border:1px solid #d7e6f7}',
      '#gannos-panel[hidden]{display:none!important}',
      '.gn-head{display:flex;align-items:center;gap:8px;padding:10px 12px;background:linear-gradient(135deg,#1b6fd6,#2f9cf4);color:#fff}',
      '.gn-head b{font-size:14px;display:block;line-height:1.2}',
      '.gn-head small{font-size:11px;opacity:.9;display:block}',
      '.gn-head>div{min-width:0;flex:1 1 auto}',
      '.gn-avatar{width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.22);padding:3px;flex:0 0 auto}',
      '.gn-avatar svg{width:100%;height:100%;display:block}',
      '#gannos-clear{margin-left:auto;flex:0 0 auto;background:rgba(255,255,255,.18);border:0;color:#fff;font-size:11px;line-height:1;cursor:pointer;padding:6px 8px;border-radius:8px;white-space:nowrap}',
      '#gannos-close{flex:0 0 auto;background:transparent;border:0;color:#fff;font-size:18px;line-height:1;cursor:pointer;padding:6px 8px;border-radius:8px}',
      '#gannos-msgs{flex:1 1 auto;overflow-y:auto;padding:12px;background:#f5f9ff;display:flex;flex-direction:column;gap:8px}',
      '.gn-msg{max-width:86%;padding:8px 11px;border-radius:14px;font-size:13px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}',
      '.gn-bot{align-self:flex-start;background:#fff;border:1px solid #dce9f8;color:#1b2b45;border-bottom-left-radius:5px}',
      '.gn-me{align-self:flex-end;background:#2f9cf4;color:#fff;border-bottom-right-radius:5px}',
      '.gn-typing{align-self:flex-start;background:#fff;border:1px solid #dce9f8;color:#5b7396;font-size:12px;padding:7px 12px;border-radius:14px;border-bottom-left-radius:5px}',
      '#gannos-form{display:flex;gap:6px;padding:9px;background:#fff;border-top:1px solid #e3eefb}',
      '#gannos-input{flex:1 1 auto;min-width:0;border:1px solid #cddff3;border-radius:12px;padding:9px 11px;font-size:13px;outline:none;background:#fff;color:#16263d}',
      '#gannos-input:focus{border-color:#2f9cf4;box-shadow:0 0 0 2px rgba(47,156,244,.18)}',
      '#gannos-send{border:0;border-radius:12px;padding:0 14px;background:#1b6fd6;color:#fff;font-size:13px;font-weight:600;cursor:pointer}',
      '.gn-tools{display:flex;gap:6px;padding:8px 9px 0;background:#fff;border-top:1px solid #e3eefb}',
      '#gannos-report{flex:1 1 auto;border:1px solid #cddff3;border-radius:10px;background:#eef6ff;color:#1b6fd6;font-size:12px;font-weight:600;padding:7px 8px;cursor:pointer}',
      '#gannos-report:hover{background:#e0efff}',
      '.gn-note{padding:5px 10px 8px;font-size:10px;color:#6b819e;background:#fff;text-align:center}',
      '@media (max-width:600px){#gannos-panel{right:8px;left:8px;bottom:8px;width:auto;height:72vh;max-height:calc(100vh - 80px)}#gannos-btn{right:12px;bottom:74px;width:66px;height:66px}}',
      '@media print{#gannos-root{display:none!important}}'
    ].join('\n');
    var style = document.createElement('style');
    style.id = 'gannos-style';
    style.textContent = css;
    document.head.appendChild(style);

    function robotSvg() {
      return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
        '<line x1="60" y1="30" x2="60" y2="14" stroke="#bfe6ff" stroke-width="4" stroke-linecap="round"/>' +
        '<circle cx="60" cy="11" r="6" fill="#ffd54a" stroke="#fff" stroke-width="2"/>' +
        '<rect x="22" y="32" width="76" height="62" rx="24" fill="#eaf8ff" stroke="#fff" stroke-width="4"/>' +
        '<rect x="30" y="42" width="60" height="42" rx="18" fill="#d6f1ff"/>' +
        '<ellipse cx="46" cy="60" rx="6.5" ry="8" fill="#16406e"/><circle cx="48" cy="57" r="2.2" fill="#fff"/>' +
        '<ellipse cx="74" cy="60" rx="6.5" ry="8" fill="#16406e"/><circle cx="76" cy="57" r="2.2" fill="#fff"/>' +
        '<circle cx="37" cy="72" r="4.5" fill="#ff9fc0" opacity=".75"/><circle cx="83" cy="72" r="4.5" fill="#ff9fc0" opacity=".75"/>' +
        '<rect x="52" y="72" width="16" height="7" rx="3.5" fill="#e0567a"/>' +
        '<rect x="10" y="52" width="12" height="26" rx="6" fill="#a9e2ff"/>' +
        '<rect x="98" y="48" width="12" height="28" rx="6" fill="#7fd2ff" stroke="#fff" stroke-width="2"/>' +
        '<rect x="42" y="95" width="36" height="8" rx="4" fill="#bfe6ff"/></svg>';
    }

    var root = document.createElement('div');
    root.id = 'gannos-root';
    root.innerHTML =
      '<div id="gannos-panel" role="dialog" aria-label="Obrolan Gannos AI" hidden>' +
        '<div class="gn-head">' +
          '<span class="gn-avatar">' + robotSvg() + '</span>' +
          '<div><b>Gannos AI</b><small>Robot pintar · hanya memberi saran</small></div>' +
          '<button id="gannos-clear" type="button" title="Hapus semua isi obrolan">Hapus chat</button>' +
          '<button id="gannos-close" type="button" aria-label="Tutup obrolan">✕</button>' +
        '</div>' +
        '<div id="gannos-msgs" aria-live="polite"></div>' +
        '<div class="gn-tools"><button id="gannos-report" type="button" title="Buat ringkasan keluhan untuk dilaporkan ke Faisal">Ringkas keluhan untuk Faisal</button></div>' +
        '<form id="gannos-form" autocomplete="off">' +
          '<input id="gannos-input" type="text" maxlength="500" placeholder="Tulis pesan atau keluhanmu…" aria-label="Tulis pesan">' +
          '<button id="gannos-send" type="submit">Kirim</button>' +
        '</form>' +
        '<div class="gn-note">Hanya memberi saran. Tidak mengubah data tanpa izin Ibu.</div>' +
      '</div>' +
      '<button id="gannos-btn" type="button" aria-label="Buka obrolan Gannos AI">' + robotSvg() + '</button>';
    document.body.appendChild(root);

    window.GNU = {
      btn: document.getElementById('gannos-btn'),
      panel: document.getElementById('gannos-panel'),
      msgs: document.getElementById('gannos-msgs'),
      form: document.getElementById('gannos-form'),
      input: document.getElementById('gannos-input'),
      closeBtn: document.getElementById('gannos-close'),
      clearBtn: document.getElementById('gannos-clear'),
      reportBtn: document.getElementById('gannos-report')
    };
  } catch (e) {}
})();
