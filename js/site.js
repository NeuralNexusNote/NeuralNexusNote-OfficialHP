// NeuralNexusNote — site.js
// Mobile navigation toggle and the screenshot zoom dialog. No dependencies.
(function () {
  'use strict';

  // --- Mobile navigation ---
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // --- Copy button next to each email address ---
  // Clicking a mailto link does nothing when the visitor has no mail app set up,
  // so each address also gets a button that copies it. The address is read from
  // the link when the button is pressed: the CDN may serve the link in an
  // encoded form (/cdn-cgi/l/email-protection#...) and decode it on load.
  function decodeCfEmail(hex) {
    var key = parseInt(hex.substr(0, 2), 16);
    var out = '';
    for (var i = 2; i < hex.length; i += 2) {
      out += String.fromCharCode(parseInt(hex.substr(i, 2), 16) ^ key);
    }
    return out;
  }
  function addressOf(link) {
    var href = link.getAttribute('href') || '';
    if (href.indexOf('mailto:') === 0) return href.slice(7).split('?')[0];
    var m = href.match(/email-protection#([0-9a-f]+)/i);
    return m ? decodeCfEmail(m[1]) : link.textContent.trim();
  }
  // Older copy method: select the text in a hidden textarea and copy it.
  // It must run inside the click handler, so it is tried before the
  // Clipboard API's promise settles.
  function copyWithSelection(text) {
    var active = document.activeElement;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(ta);
    if (active && typeof active.focus === 'function') active.focus();
    return ok;
  }
  // Use the Clipboard API when the browser allows it. If the API is missing
  // or the browser refuses the write, fall back to the older method.
  function copyText(text) {
    var copiedBySelection = copyWithSelection(text);
    if (!(navigator.clipboard && window.isSecureContext)) {
      return copiedBySelection ? Promise.resolve() : Promise.reject(new Error('copy failed'));
    }
    return navigator.clipboard.writeText(text).catch(function (err) {
      if (copiedBySelection) return;
      throw err;
    });
  }
  var mailLinks = document.querySelectorAll('a[href^="mailto:"], a[href*="/cdn-cgi/l/email-protection"]');
  // Pages written in English (lang="en" on <html>) get English labels.
  var copyLabels = document.documentElement.lang === 'en'
    ? { copy: 'Copy', aria: 'Copy the email address', done: 'Copied', fail: 'Could not copy' }
    : { copy: 'コピー', aria: 'メールアドレスをコピー', done: 'コピーしました', fail: 'コピーできませんでした' };
  Array.prototype.forEach.call(mailLinks, function (link) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'copy-btn';
    btn.textContent = copyLabels.copy;
    btn.setAttribute('aria-label', copyLabels.aria);
    btn.addEventListener('click', function () {
      copyText(addressOf(link)).then(function () {
        btn.textContent = copyLabels.done;
      }, function () {
        btn.textContent = copyLabels.fail;
      });
      clearTimeout(btn._timer);
      btn._timer = setTimeout(function () { btn.textContent = copyLabels.copy; }, 2000);
    });
    link.insertAdjacentElement('afterend', btn);
  });

  // --- Screenshot zoom ---
  var box = document.getElementById('lightbox');
  if (!box || typeof box.showModal !== 'function') return;
  var img = box.querySelector('img');
  var cap = box.querySelector('.lightbox-bar p');

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest('[data-zoom]');
    if (!trigger) return;
    img.src = trigger.getAttribute('data-zoom');
    img.alt = trigger.getAttribute('data-alt') || '';
    cap.textContent = trigger.getAttribute('data-caption') || '';
    box.showModal();
  });
  box.addEventListener('click', function (e) {
    // Close on the close button or on the backdrop (the dialog element itself).
    if (e.target === box || e.target.closest('.lightbox-close')) box.close();
  });
  box.addEventListener('close', function () { img.removeAttribute('src'); });
})();
