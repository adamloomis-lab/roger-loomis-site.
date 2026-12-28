/* Ask Roger: the site assistant, in Roger's own voice, grounded in his books
   and blog. Its styles are in src/styles/chat.css.

   Built for older visitors: a labeled pill launcher, 16px type, large tap
   targets, a Listen button that reads any answer aloud in Roger's ElevenLabs
   voice (/api/tts) with the browser voice as fallback, and a mic button for
   asking out loud. Any element with [data-ask-roger] opens the chat; a value
   on that attribute is sent as the question. window.askRoger(q) does the same.
*/
(function () {
  'use strict';
  if (window.__askRogerLoaded) return;
  window.__askRogerLoaded = true;

  var API = '/api/ask-roger';
  var TTS = '/api/tts';

  var STARTERS = [
    'How do I heal from past hurts?',
    'Why should I be part of a local church?',
    'What have you learned about parenting?'
  ];

  var ICON_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
  var ICON_SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>';
  var ICON_STOP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  var ICON_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
  var ICON_SEND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
  var ICON_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:13px;height:13px"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';

  /* ---------------- markup ---------------- */
  var root = document.createElement('div');
  root.id = 'ar-root';
  root.innerHTML =
    '<button id="ar-launch" type="button" aria-expanded="false" aria-controls="ar-panel">' +
      ICON_CHAT +
      '<span>Ask Roger</span>' +
    '</button>' +
    '<section id="ar-panel" role="dialog" aria-modal="false" aria-label="Ask Roger, automated assistant">' +
      '<header id="ar-head">' +
        '<span class="ar-av"><b aria-hidden="true">RL</b></span>' +
        '<div><h2>Ask Roger</h2><p>Answers drawn from his books and blog</p></div>' +
        '<button class="ar-x" type="button" aria-label="Close chat">&times;</button>' +
      '</header>' +
      '<div id="ar-msgs" role="log" aria-live="polite" aria-label="Conversation"></div>' +
      '<form id="ar-form">' +
        '<button id="ar-mic" type="button" hidden aria-pressed="false" aria-label="Ask your question out loud">' + ICON_MIC + '</button>' +
        '<input id="ar-input" type="text" autocomplete="off" placeholder="Type your question" aria-label="Your question" />' +
        '<button id="ar-send" type="submit" aria-label="Send">' + ICON_SEND + '</button>' +
      '</form>' +
      '<p id="ar-disc">This assistant is automated and answers only from Roger\'s published writing. It is encouragement, not counseling or medical advice.</p>' +
    '</section>';
  document.body.appendChild(root);

  var launch = root.querySelector('#ar-launch');
  var panel = root.querySelector('#ar-panel');
  var msgsEl = root.querySelector('#ar-msgs');
  var form = root.querySelector('#ar-form');
  var input = root.querySelector('#ar-input');
  var sendBtn = root.querySelector('#ar-send');
  var micBtn = root.querySelector('#ar-mic');

  var history = [];   // {role, content} sent to the function (opener excluded)
  var busy = false;
  var lastFocus = null;

  /* ---------------- read aloud ---------------- */
  // ONE persistent audio element, unlocked by the first tap. Reusing it keeps
  // iOS playing Roger's real voice instead of silently falling back.
  var audio = null;
  var speech = 'speechSynthesis' in window ? window.speechSynthesis : null;
  var speakingBtn = null;

  function pickVoice() {
    if (!speech) return null;
    var voices = speech.getVoices() || [];
    var preferred = ['Daniel', 'Alex', 'Google US English', 'Samantha'];
    for (var i = 0; i < preferred.length; i++) {
      for (var j = 0; j < voices.length; j++) {
        if (voices[j].name.indexOf(preferred[i]) !== -1) return voices[j];
      }
    }
    for (var k = 0; k < voices.length; k++) if (voices[k].lang === 'en-US') return voices[k];
    return voices[0] || null;
  }
  if (speech) speech.getVoices();

  function setListenState(btn, state) {
    if (!btn) return;
    btn.classList.toggle('loading', state === 'loading');
    btn.setAttribute('aria-pressed', state === 'playing' ? 'true' : 'false');
    if (state === 'loading') {
      btn.innerHTML = '<i></i><i></i><i></i><span class="ar-sr">Loading audio</span>';
    } else if (state === 'playing') {
      btn.innerHTML = ICON_STOP + ' Stop';
    } else {
      btn.innerHTML = ICON_SPK + ' Listen';
    }
  }

  function stopSpeaking() {
    if (audio) { audio.onended = null; audio.onerror = null; audio.onplaying = null; audio.pause(); }
    if (speech) speech.cancel();
    if (speakingBtn) setListenState(speakingBtn, 'idle');
    speakingBtn = null;
  }

  function speakBrowser(text, btn) {
    if (!speech) { setListenState(btn, 'idle'); return; }
    var u = new SpeechSynthesisUtterance(text);
    var v = pickVoice();
    if (v) u.voice = v;
    u.rate = 0.95;
    u.onend = u.onerror = function () { if (speakingBtn === btn) { setListenState(btn, 'idle'); speakingBtn = null; } };
    speakingBtn = btn;
    setListenState(btn, 'playing');
    speech.speak(u);
  }

  function toggleSpeak(text, btn) {
    if (speakingBtn === btn) { stopSpeaking(); return; }
    stopSpeaking();
    speakingBtn = btn;
    setListenState(btn, 'loading');
    if (!audio) audio = new Audio();
    var fellBack = false;
    var fallback = function () {
      if (fellBack || speakingBtn !== btn) return;
      fellBack = true;
      speakBrowser(text, btn);
    };
    audio.onended = function () { if (speakingBtn === btn) { setListenState(btn, 'idle'); speakingBtn = null; } };
    audio.onerror = fallback;
    audio.onplaying = function () { if (speakingBtn === btn) setListenState(btn, 'playing'); };
    // Direct GET src so playback begins inside the tap gesture (iOS requires it).
    audio.src = TTS + '?text=' + encodeURIComponent(text.slice(0, 800));
    var p = audio.play();
    if (p && p.catch) p.catch(fallback);
  }

  /* ---------------- rendering ---------------- */
  function scrollDown() { msgsEl.scrollTop = msgsEl.scrollHeight; }

  function splitChips(text) {
    var chips = [];
    var clean = text.replace(/\[\[link:([^\]|]+)\|([^\]]+)\]\]/g, function (_, href, label) {
      href = href.trim();
      if (href.charAt(0) === '/' && href.charAt(1) !== '/' && chips.length < 2) {
        chips.push({ href: href, label: label.trim() });
      }
      return '';
    }).replace(/\n{3,}/g, '\n\n').trim();
    return { text: clean, chips: chips };
  }

  function addRow(role) {
    var row = document.createElement('div');
    row.className = 'ar-row';
    var bubble = document.createElement('div');
    bubble.className = 'ar-b ' + (role === 'user' ? 'me' : 'roger');
    row.appendChild(bubble);
    msgsEl.appendChild(row);
    scrollDown();
    return { row: row, bubble: bubble };
  }

  function finishAssistant(row, bubble, full) {
    var parsed = splitChips(full);
    bubble.textContent = parsed.text;
    if (parsed.chips.length) {
      var wrap = document.createElement('div');
      wrap.className = 'ar-chips';
      parsed.chips.forEach(function (c) {
        var a = document.createElement('a');
        a.href = c.href;
        a.innerHTML = '';
        a.appendChild(document.createTextNode(c.label));
        a.insertAdjacentHTML('beforeend', ICON_ARROW);
        wrap.appendChild(a);
      });
      bubble.appendChild(wrap);
    }
    var listen = document.createElement('button');
    listen.type = 'button';
    listen.className = 'ar-listen';
    setListenState(listen, 'idle');
    listen.addEventListener('click', function () { toggleSpeak(parsed.text, listen); });
    row.appendChild(listen);
    scrollDown();
  }

  function showStarters() {
    var wrap = document.createElement('div');
    wrap.className = 'ar-starters';
    STARTERS.forEach(function (q) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = q;
      b.addEventListener('click', function () { wrap.remove(); send(q); });
      wrap.appendChild(b);
    });
    msgsEl.appendChild(wrap);
  }

  function opener() {
    var h = new Date().getHours();
    var greeting = h < 12
      ? 'Good morning! Glad you are here.'
      : h < 17
        ? 'Good afternoon! Glad you stopped by.'
        : 'Good evening! Thanks for spending a little time here.';
    var r = addRow('assistant');
    var text = greeting + " I'm Roger. Ask me about anything I've written on: faith, the local church, healing our broken places, parenting, or pastoral ministry. What's on your heart, my friend?";
    r.bubble.textContent = text;
    var listen = document.createElement('button');
    listen.type = 'button';
    listen.className = 'ar-listen';
    setListenState(listen, 'idle');
    listen.addEventListener('click', function () { toggleSpeak(text, listen); });
    r.row.appendChild(listen);
    showStarters();
  }

  /* ---------------- sending ---------------- */
  function send(text) {
    var content = (text != null ? text : input.value).trim();
    if (!content || busy) return;
    var starters = msgsEl.querySelector('.ar-starters');
    if (starters) starters.remove();

    var mine = addRow('user');
    mine.bubble.textContent = content;
    history.push({ role: 'user', content: content });
    input.value = '';
    busy = true;
    sendBtn.disabled = true;

    var typing = document.createElement('div');
    typing.className = 'ar-typing';
    typing.innerHTML = '<i></i><i></i><i></i>';
    msgsEl.appendChild(typing);
    scrollDown();

    fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: history })
    }).then(function (res) {
      typing.remove();
      if (res.headers.get('x-alm-stream') === '1' && res.body) {
        var out = addRow('assistant');
        var reader = res.body.getReader();
        var dec = new TextDecoder();
        var full = '';
        var pump = function () {
          return reader.read().then(function (r) {
            if (r.done) {
              history.push({ role: 'assistant', content: full });
              finishAssistant(out.row, out.bubble, full);
              return;
            }
            full += dec.decode(r.value, { stream: true });
            out.bubble.textContent = splitChips(full).text;
            scrollDown();
            return pump();
          });
        };
        return pump();
      }
      return res.json().then(function (d) {
        var out = addRow('assistant');
        var msg = d.error || d.answer || 'Something went wrong. Please try again in a moment.';
        finishAssistant(out.row, out.bubble, msg);
      });
    }).catch(function () {
      typing.remove();
      var out = addRow('assistant');
      finishAssistant(out.row, out.bubble, 'I could not connect just now, my friend. Please try again in a moment.');
    }).then(function () {
      busy = false;
      sendBtn.disabled = false;
      scrollDown();
    });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); send(); });

  /* ---------------- voice input ---------------- */
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  if (Rec) {
    micBtn.hidden = false;
    micBtn.addEventListener('click', function () {
      if (rec) { rec.stop(); return; }
      var r = new Rec();
      r.lang = 'en-US';
      r.interimResults = true;
      r.continuous = false;
      r.onresult = function (e) {
        var t = '';
        for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
        input.value = t;
      };
      r.onend = r.onerror = function () {
        rec = null;
        micBtn.classList.remove('on');
        micBtn.setAttribute('aria-pressed', 'false');
        input.placeholder = 'Type your question';
      };
      rec = r;
      micBtn.classList.add('on');
      micBtn.setAttribute('aria-pressed', 'true');
      input.placeholder = 'Listening...';
      r.start();
    });
  }

  /* ---------------- open / close ---------------- */
  var vv = window.visualViewport;
  function isMobile() { return window.innerWidth <= 600; }
  function clearFit() { panel.style.height = ''; panel.style.top = ''; panel.style.bottom = ''; }
  function fit() {
    if (!panel.classList.contains('open') || !isMobile() || !vv) { clearFit(); return; }
    panel.style.height = vv.height + 'px';
    panel.style.top = vv.offsetTop + 'px';
    panel.style.bottom = 'auto';
    scrollDown();
  }
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  window.addEventListener('orientationchange', function () { setTimeout(fit, 200); });

  function open(focus) {
    if (!msgsEl.children.length) opener();
    panel.classList.add('open');
    launch.setAttribute('aria-expanded', 'true');
    fit();
    scrollDown();
    lastFocus = document.activeElement;
    if (focus !== false && !isMobile()) input.focus();
    else root.querySelector('.ar-x').focus();
  }
  function close() {
    if (lastFocus && lastFocus.isConnected && panel.contains(document.activeElement)) lastFocus.focus();
    panel.classList.remove('open');
    launch.setAttribute('aria-expanded', 'false');
    clearFit();
    stopSpeaking();
    if (rec) rec.abort ? rec.abort() : rec.stop();
  }
  launch.addEventListener('click', function () {
    panel.classList.contains('open') ? close() : open();
  });
  root.querySelector('.ar-x').addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('open')) close();
  });

  /* External triggers anywhere on the site. */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-ask-roger]') : null;
    if (!t) return;
    e.preventDefault();
    open();
    var q = (t.getAttribute('data-ask-roger') || '').trim();
    if (q) { input.value = q; setTimeout(function () { send(q); }, 120); }
  });
  window.askRoger = function (q) {
    open();
    if (q) setTimeout(function () { send(q); }, 120);
  };

})();
