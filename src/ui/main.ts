import './style.css';
import { renderAbout } from './pages/about';
import { renderConsole } from './pages/console';
import { renderFrame } from './pages/frame';
import { renderEvidence } from './pages/evidence';
import { renderDocs } from './pages/doc';

type Route = 'console' | 'frame' | 'evidence' | 'docs' | 'about';

const ROUTES: Route[] = ['console', 'frame', 'evidence', 'docs', 'about'];
const DEFAULT_ROUTE: Route = 'console';

const ROUTE_META: Record<Route, { label: string; shortcut: string }> = {
  console: { label: 'Console', shortcut: '1' },
  frame: { label: 'Lever Frame', shortcut: '2' },
  evidence: { label: 'Evidence Room', shortcut: '3' },
  docs: { label: 'Documentation', shortcut: '4' },
  about: { label: 'About', shortcut: '5' },
};

const app = document.getElementById('app')!;

function currentRoute(): Route {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return (ROUTES as string[]).includes(hash) ? (hash as Route) : DEFAULT_ROUTE;
}

function renderNav(active: Route): string {
  return `
    <nav class="nav" id="nav">
      <a class="nav-brand" href="#/console">
        <img src="/qumcad-icon.png" alt="" class="nav-logo" />
        Qum<span>cad</span>
      </a>
      <button class="nav-toggle" id="nav-toggle" aria-label="Toggle menu" aria-expanded="false">
        <span class="nav-toggle-bar"></span>
        <span class="nav-toggle-bar"></span>
        <span class="nav-toggle-bar"></span>
      </button>
      <div class="nav-links" id="nav-links">
        ${ROUTES.map(
          (route) =>
            `<a href="#/${route}" data-route="${route}" class="${route === active ? 'active' : ''}" title="${ROUTE_META[route].label} (${ROUTE_META[route].shortcut})">${ROUTE_META[route].label}</a>`
        ).join('')}
      </div>
      <div class="nav-status" id="nav-status">${ROUTE_META[active].label}</div>
    </nav>
    <div class="page-progress" id="page-progress"></div>
  `;
}

function renderPage(route: Route): string {
  switch (route) {
    case 'console':
      return renderConsole();
    case 'frame':
      return renderFrame();
    case 'evidence':
      return renderEvidence();
    case 'docs':
      return renderDocs();
    case 'about':
      return renderAbout();
  }
}

function showProgress(): void {
  const bar = document.getElementById('page-progress');
  if (!bar) return;
  bar.classList.remove('done');
  bar.classList.add('loading');
  window.setTimeout(() => {
    bar.classList.remove('loading');
    bar.classList.add('done');
  }, 380);
}

function updateNavStatus(route: Route): void {
  const status = document.getElementById('nav-status');
  if (status) status.textContent = ROUTE_META[route].label;
}

function updateNavShadow(): void {
  const nav = document.getElementById('nav');
  if (!nav) return;
  nav.classList.toggle('scrolled', window.scrollY > 8);
}

function attachNavToggle(): void {
  const toggle = document.getElementById('nav-toggle');
  const links = document.getElementById('nav-links');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Close the menu after navigating
  links.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function render(): void {
  const route = currentRoute();
  showProgress();
  app.innerHTML = renderNav(route) + renderPage(route);
  updateNavStatus(route);
  updateNavShadow();
  attachNavToggle();
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  window.dispatchEvent(new CustomEvent('qumcad:page-rendered', { detail: { route } }));
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {
  render();
  updateNavShadow();
});
window.addEventListener('scroll', updateNavShadow, { passive: true });

/* Global keyboard shortcuts: 1–5 switch routes, G+H goes home. */
document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement | null;
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
  const routeIndex = ROUTES.findIndex((r) => ROUTE_META[r].shortcut === e.key);
  if (routeIndex >= 0) {
    e.preventDefault();
    window.location.hash = `#/${ROUTES[routeIndex]}`;
  }
});

render();

/* Button ripple + replay running state */
document.addEventListener('pointerdown', (e) => {
  const btn = (e.target as HTMLElement)?.closest('.btn') as HTMLElement | null;
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  btn.style.setProperty('--ripple-x', `${((e as PointerEvent).clientX - rect.left) / rect.width * 100}%`);
  btn.style.setProperty('--ripple-y', `${((e as PointerEvent).clientY - rect.top) / rect.height * 100}%`);
  btn.classList.add('ripple');
  window.setTimeout(() => btn.classList.remove('ripple'), 500);
});