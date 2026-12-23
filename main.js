(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const {copy, essays, levels, subscribeUrl} = site;
  const header = $('.site-header'), nav = $('#nav'), menu = $('.mobile-menu');
  const dialog = $('dialog'), cards = all('.entry');
  const audio = $('audio'), seek = $('.wave input'), play = $('.play-control');
  let language = 'en', selected = -1, fromCard = null;
  try { if (localStorage.getItem('lib.language') === 'zh') language = 'zh'; } catch {}
  $('#year').textContent = String(new Date().getFullYear());
  $('.join').href = subscribeUrl;

  function showMenu(visible) {
    menu.setAttribute('aria-expanded', String(visible));
    nav.classList.toggle('open', visible);
    $('.mobile-menu path').setAttribute('d', visible ? 'M3 1L19 17M3 17L19 1' : 'M0 5h22M0 13h22');
    $('.mobile-menu span').textContent = copy[language][visible ? 'close' : 'menu'];
    menu.setAttribute('aria-label', $('.mobile-menu span').textContent);
  }
  menu.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) showMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!header.contains(e.target)) showMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });

  // Fragment links work on the brand site, a project subpath and local files.
  function story() {
    if (selected === -1) {
      document.title = 'Life in Beta';
      return;
    }
    const entry = essays[selected], content = entry[language], t = copy[language];
    document.title = content.title + ' — Life in Beta';
    $('article .essay-object').style.backgroundPosition = entry.position;
    $('.category').textContent = t.sample + '  /  ' + content.theme;
    $('#story-heading').textContent = content.title;
    $('.story').replaceChildren(...content.paragraphs.map(text => {
      const node = document.createElement('p');
      node.textContent = text;
      return node;
    }));
    $('.next').textContent = t.next + '  /  ' + essays[(selected+1)%essays.length][language].title;
  }
  function route() {
    selected = essays.findIndex(e => '#essay/' + e.slug === location.hash);
    story();
    if (selected !== -1) {
      showMenu(false);
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      $('#story-heading').focus({preventScroll:true});
    } else if (dialog.open) {
      dialog.close();
      if (fromCard) fromCard.focus({preventScroll:true});
      fromCard = null;
    }
  }
  function closeStory() {
    if (fromCard) history.back();
    else location.hash = 'essays';
  }
  cards.forEach(card => card.addEventListener('click', e => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) fromCard = card;
  }));
  window.addEventListener('hashchange', route);
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeStory(); });
  all('[data-close]').forEach(node => node.addEventListener('click', closeStory));
  $('.next').addEventListener('click', () => {
    const following = essays[(selected+1)%essays.length];
    history.replaceState(null, '', '#essay/' + following.slug);
    route();
  });

  // The audio stays in place through language switches.
  const bars = levels.map(level => {
    const bar = document.createElement('i');
    bar.setAttribute('aria-hidden','true');
    bar.style.height = (3+level*30)+'px';
    seek.before(bar);
    return bar;
  });
  function drawProgress(seconds) {
    const time = Math.min(seconds, 32);
    const shown = '0:' + String(Math.floor(time)).padStart(2,'0');
    seek.value = String(time);
    seek.setAttribute('aria-valuetext', shown);
    $('.timer').textContent = shown + ' / 0:32';
    bars.forEach((bar,i)=>bar.classList.toggle('played', i/bars.length < time/32));
  }
  function updateButton() {
    play.setAttribute('aria-label', copy[language][audio.paused ? 'play' : 'pause']);
    $('.play-control path').setAttribute('d', audio.paused ? 'M6 3.4L21 12 6 20.6z' : 'M5 4h5v16H5zM14 4h5v16h-5z');
  }
  play.addEventListener('click', async () => {
    if (!audio.paused) { audio.pause(); return; }
    $('.player [role=alert]').hidden = true;
    if (audio.error) audio.load();
    try { await audio.play(); }
    catch (e) {
      if (e.name !== 'AbortError') $('.player [role=alert]').hidden = false;
      updateButton();
    }
  });
  function setProgress() {
    audio.currentTime = Number(seek.value);
    drawProgress(Number(seek.value));
  }
  seek.addEventListener('input', setProgress);
  audio.addEventListener('timeupdate', () => drawProgress(audio.currentTime));
  audio.addEventListener('play', updateButton);
  audio.addEventListener('pause', updateButton);
  audio.addEventListener('ended', () => {
    audio.currentTime = 0;
    drawProgress(0);
    updateButton();
  });
  audio.controls = false;
  $('.transport').hidden = false;

  function render() {
    const t = copy[language];
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
    all('[data-copy]').forEach(el => el.textContent = t[el.dataset.copy]);
    all('[data-locale]').forEach(el => el.setAttribute('aria-pressed', String(el.dataset.locale === language)));
    all('.language').forEach(el => el.setAttribute('aria-label', t.lang));
    $('.bloom img').alt = t.flower;
    cards.forEach((el,i) => {
      const text = essays[i][language];
      el.querySelector('h3').textContent = text.title;
      el.querySelector('p').textContent = text.theme;
    });
    all('.statement p').forEach((el,i)=>el.textContent = t.statement[i]);
    const question = $('.podcast-copy h3');
    if (language === 'zh') {
      const [start,end] = t.question.split('，');
      question.replaceChildren(start+'，',document.createElement('br'),end);
    } else question.textContent = t.question;
    seek.setAttribute('aria-label',t.seek);
    updateButton();
    showMenu(false);
    story();
  }
  all('[data-locale]').forEach(el => el.addEventListener('click', () => {
    language = el.dataset.locale;
    try {localStorage.setItem('lib.language', language);} catch {}
    render();
  }));
  render();
  route();
})();
