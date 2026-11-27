import { mountBattle } from './battle.js';
import { mountSummon } from './summon.js';
import { mountRoster } from './roster.js';

const agents = {
  joule: { name: '焦耳', rarity: 'R', role: '能量試車員', effect: '開局攻擊強化', file: 'joule' },
  schrodinger: { name: '薛丁格', rarity: 'SR', role: '雙波觀測員', effect: '提升爆裂效率，爆裂時強化攻防', file: 'schrodinger' },
  bohr: { name: '波耳', rarity: 'SSR', role: '軌道校準員', effect: '重球起手，爆裂期間反彈引發連鎖爆炸', file: 'bohr-ssr' },
  newton: { name: '牛頓', rarity: 'SSR', role: '引力前導員', effect: '開局增加球槽，爆裂召喚額外球體', file: 'newton' },
};

const notes = {
  menu: '選角可直接點按，底部突出「出擊」。用角色立繪和清楚的戰鬥摘要協助選擇。',
  battle: '生命、球槽與爆裂固定在場地下方。試試按住蓄力發球、觸發爆裂，再從離開確認返回戰局。',
  summon: '每個卡池用真實角色姓名與價格呈現。可試用不同鑽石額度，查看停用原因和觀測結果。',
  roster: '每張卡可辨認稀有度與解鎖狀態。進入詳情後可以直接切換簡介、戰鬥資料與立繪。',
};

const nav = [...document.querySelectorAll('.proposal-navigation a')];
const screens = Object.fromEntries(nav.map(link => [link.dataset.view, document.getElementById(link.dataset.view)]));
const menu = screens.menu;
const agentButtons = [...menu.querySelectorAll('.menu-agent')];
const portrait = menu.querySelector('.menu-portrait');
const balance = menu.querySelector('.menu-balance');
const agentName = document.getElementById('menu-name');
const rarity = document.getElementById('menu-rarity');
const role = document.getElementById('menu-role');
const effect = document.getElementById('menu-effect');
let selectedAgent = agents.joule;
let currentView;

for (const button of agentButtons) {
  button.addEventListener('click', () => {
    selectedAgent = agents[button.dataset.agent];
    for (const item of agentButtons) item.setAttribute('aria-pressed', String(item === button));
    portrait.src = `./assets/${selectedAgent.file}.webp`;
    agentName.textContent = selectedAgent.name;
    rarity.textContent = selectedAgent.rarity;
    role.textContent = selectedAgent.role;
    effect.textContent = selectedAgent.effect;
  });
}

const goToMenu = () => { window.location.hash = 'menu'; };
const battle = mountBattle(screens.battle, { onExit: goToMenu });
mountSummon(screens.summon, {
  onClose: goToMenu,
  onBalanceChange(amount) {
    const formatted = amount.toLocaleString('zh-TW');
    balance.querySelector('strong').textContent = formatted;
    balance.setAttribute('aria-label', `試玩鑽石 ${formatted}`);
  },
});
const roster = mountRoster(screens.roster, { onClose: goToMenu });

function showView(moveFocus) {
  const requested = location.hash.slice(1);
  const view = Object.hasOwn(screens, requested) ? requested : 'menu';
  if (currentView === view) return;

  if (currentView === 'battle') battle.stop();
  if (currentView === 'roster') roster.reset();
  for (const [id, screen] of Object.entries(screens)) screen.hidden = id !== view;
  for (const link of nav) {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  document.getElementById('design-note').textContent = notes[view];
  currentView = view;
  if (view === 'battle') battle.start(selectedAgent);
  if (moveFocus) {
    const heading = screens[view].querySelector('h2') || screens[view];
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

window.addEventListener('hashchange', () => showView(true));
showView(false);
