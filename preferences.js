// Read preferences before paint. Storage may be disabled or contain old values.
(() => {
  const read = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch (_) {} };
  // The languages of our games, in the order their settings show them.
  const languages = {
    en: 'English', cs: 'Čeština', da: 'Dansk', de: 'Deutsch', es: 'Español (España)', 'es-419': 'Español (Latinoamérica)',
    fr: 'Français', it: 'Italiano', hu: 'Magyar', nl: 'Nederlands', nb: 'Norsk', pl: 'Polski', 'pt-BR': 'Português (Brasil)',
    'pt-PT': 'Português (Portugal)', fi: 'Suomi', sv: 'Svenska', tr: 'Türkçe', ru: 'Русский', uk: 'Українська',
    th: 'ไทย', ko: '한국어', ja: '日本語', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文'
  };
  // Three languages have two each; the browser's region or script says which. Norwegian has three tags.
  function match(tag) {
    tag = tag.toLowerCase();
    const main = tag.split('-')[0];
    const code = main === 'zh' ? (/hant/.test(tag) || (!/hans/.test(tag) && /-(tw|hk|mo)$/.test(tag)) ? 'zh-Hant' : 'zh-Hans')
      : main === 'es' ? (/^es(-es)?$/.test(tag) ? 'es' : 'es-419')
      : main === 'pt' ? (tag === 'pt-br' ? 'pt-BR' : 'pt-PT')
      : main === 'no' || main === 'nn' ? 'nb' : main;
    return Object.hasOwn(languages, code) ? code : 'en';
  }
  const saved = read('lykta.language');
  let language = saved && Object.hasOwn(languages, saved) ? saved : match(navigator.language || '');
  const theme = read('lykta.appearance');
  document.documentElement.lang = language;
  document.documentElement.dataset.theme = ['light', 'warm', 'dark'].includes(theme) ? theme : 'dark';
  const t = (key, fallback = key, values = {}) => {
    const message = window.siteMessages?.[key];
    return (message?.[language] || message?.en || fallback).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '{' + name + '}');
  };
  function sizeDeveloperMenu() {
    const menu = document.querySelector('.developer-nav');
    const parent = document.querySelector('.navigation-group>nav:first-child a[href="/calendar/"]');
    if (!menu || !parent) return;
    const group = menu.parentElement.getBoundingClientRect();
    menu.style.width = Math.min(group.width, Math.max(0, parent.getBoundingClientRect().right - group.left)) + 'px';
  }
  window.addEventListener('resize', sizeDeveloperMenu);
  window.addEventListener('load', sizeDeveloperMenu);
  document.addEventListener('languagechange', sizeDeveloperMenu);
  function translate() {
    // Developer pages are only in English and Swedish; the saved choice stays for the other pages.
    const developer = document.querySelector('.developer-nav');
    if (developer && !['en', 'sv'].includes(language)) document.documentElement.lang = language = 'en';
    document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n, node.textContent); });
    for (const attribute of ['aria-label', 'title', 'alt']) {
      document.querySelectorAll('[data-i18n-' + attribute + ']').forEach(node => node.setAttribute(attribute, t(node.getAttribute('data-i18n-' + attribute))));
    }
    sizeDeveloperMenu();
    const picker = document.getElementById('language');
    if (picker) {
      if (!developer && picker.options.length < Object.keys(languages).length) {
        picker.replaceChildren(...Object.entries(languages).map(([code, name]) => new Option(name, code)));
      }
      picker.value = language;
      picker.title = languages[language];
      const flag = (node, code) => node.style.setProperty('--flag', Object.keys(languages).indexOf(code));
      flag(picker.parentElement, language);
      for (const option of picker.options) flag(option, option.value);
    }
    document.querySelectorAll('[data-theme-choice]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === document.documentElement.dataset.theme));
    });
  }
  window.SitePreferences = { t, translate, get language() { return language; } };
  document.addEventListener('DOMContentLoaded', () => {
    const video = document.querySelector('.welcome-logo video');
    if (video) {
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const updateMotion = () => {
        if (motion.matches) {
          video.pause();
          video.parentElement.classList.remove('is-playing');
        } else {
          video.play().then(() => {
            if (!motion.matches) video.parentElement.classList.add('is-playing');
          }).catch(() => {});
        }
      };
      motion.addEventListener('change', updateMotion);
      updateMotion();
    }
    translate();
    document.dispatchEvent(new Event('languagechange'));
    document.getElementById('language')?.addEventListener('change', event => {
      language = event.target.value;
      document.documentElement.lang = language;
      write('lykta.language', language);
      translate();
      document.dispatchEvent(new Event('languagechange'));
    });
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => {
      document.documentElement.dataset.theme = button.dataset.themeChoice;
      write('lykta.appearance', button.dataset.themeChoice);
      document.querySelectorAll('[data-theme-choice]').forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
    }));
  });
})();
