const agents = [
  ['焦耳 (Joule)', '🔥', 'R', '能量之源。初始獲得攻擊強化。', '../img/joule.webp'],
  ['赫茲 (Hertz)', '📡', 'R', '頻率大師。初始獲得防禦強化。'],
  ['歐姆 (Ohm)', '⚡', 'R', '蓄能工匠。初始獲得快速蓄能。'],
  ['伏特 (Volta)', '🔋', 'R', '電位先驅。初始獲得冷卻縮減。'],
  ['多普勒 (Doppler)', '🔊', 'R', '頻移幻影。初始獲得相位偏移。'],
  ['馬克士威 (Maxwell)', '🌌', 'SR'],
  ['海森堡 (Heisenberg)', '⚛️', 'SR'],
  ['波耳 (Bohr)', '🪐', 'SR'],
  ['薛丁格 (Schrödinger)', '🐈', 'SR'],
  ['薛丁格 (量子升級)', '🌀', 'SSR', '波函數收束。發球時產生糾纏對。爆裂期間雙球共存。', '../img/schrodinger_ssr.webp'],
  ['波耳 (量子升級)', '🪐', 'SSR'],
  ['海森堡 (量子升級)', '⚛️', 'SSR'],
  ['牛頓 (Newton)', '🍎', 'SSR'],
  ['霍金 (Hawking)', '🕳️', 'SSR'],
  ['愛因斯坦 (Einstein)', '🧠', 'SSR'],
];

const screens = document.querySelectorAll('.screen');
const nav = document.querySelectorAll('nav [data-page]');
const carousel = document.querySelector('.carousel');
const menuArt = document.querySelector('#menu-art');
const roster = document.querySelector('.roster-grid');
const detail = document.querySelector('.roster-detail');
const detailScroll = document.querySelector('.detail-scroll');
const notice = document.querySelector('#notice');
const noticeConfirm = document.querySelector('#notice-confirm');
const poolButtons = document.querySelectorAll('[data-pool]');
const bannerArt = document.querySelector('.banner-art');
let detailTrigger;

function showPage(page) {
  for (const screen of screens) screen.hidden = screen.id !== page;
  for (const button of nav) {
    button.toggleAttribute('aria-current', button.dataset.page === page);
    if (button.hasAttribute('aria-current')) button.setAttribute('aria-current', 'page');
  }
  detail.hidden = true;
  document.querySelector(`nav [data-page="${page}"]`).focus({ preventScroll: true });
}

function selectAgent(index, center = false) {
  const [name, , rarity, description, art] = agents[index];
  document.querySelector('#menu-rarity').textContent = rarity;
  document.querySelector('#menu-name').textContent = name;
  document.querySelector('#menu-description').textContent = description;
  menuArt.hidden = !art;
  if (art) menuArt.src = art;
  menuArt.classList.toggle('cutout', index === 0);
  for (const button of carousel.children) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.agent) === index));
  }
  if (center) {
    const button = carousel.querySelector(`[data-agent="${index}"]`);
    button.scrollIntoView({ block: 'nearest' });
  }
}

function openDetail(index, trigger) {
  const [name, icon, rarity, description, art] = agents[index];
  // The template interpolates only the fixed sample data above.
  detailScroll.innerHTML = `
    ${rarity === 'SSR' && art ? `<section class="detail-pane"><img src="${art}" alt="${name}立繪"><p>向下滑動查看身分中心</p></section>` : ''}
    <section class="detail-pane identity">
      ${art ? `<img class="identity-portrait" src="${art}" alt="${name}立繪">` : `<span class="emblem" aria-hidden="true">${icon}</span>`}
      <span class="rarity">${rarity}</span><h2>${name}</h2>
      <p>${description || '權限不足。無法讀取代理人詳細背景資料。'}</p><p>向下滑動查看數據檔案</p>
    </section>
    <section class="detail-pane">
      <h2>數據檔案</h2>
      <div class="pair record-row"><div class="plate">最高關卡<br>LV.0</div><div class="plate">最高分數<br>0</div></div>
      <div class="plate breakthrough">同步狀態　◇ ◇ ◇</div>
      <button disabled>極限突破 · 資料不足</button>
    </section>`;
  detailTrigger = trigger;
  detail.hidden = false;
  detailScroll.scrollTop = detailScroll.querySelector('.identity').offsetTop;
  detail.querySelector('.detail-close').focus({ preventScroll: true });
}

function openNotice(title, description, confirm = false) {
  document.querySelector('#notice-title').textContent = title;
  document.querySelector('#notice-copy').textContent = description;
  noticeConfirm.hidden = !confirm;
  notice.returnValue = '';
  notice.showModal();
}

for (const [index, [name, icon, rarity, description, art]] of agents.entries()) {
  const unlocked = Boolean(description);
  const displayName = name.split(' ')[0];
  if (unlocked) {
    const button = document.createElement('button');
    button.dataset.agent = index;
    button.setAttribute('aria-label', name);
    button.innerHTML = `${art ? `<img src="${art}" alt="">` : `<span aria-hidden="true">${icon}</span>`}<small>${displayName}</small>`;
    button.addEventListener('click', () => selectAgent(index, true));
    carousel.append(button);
  }
  const card = document.createElement('button');
  card.classList.toggle('locked', !unlocked);
  card.setAttribute('aria-label', `${name}，${rarity}${unlocked ? '' : '，尚未解鎖'}`);
  card.innerHTML = `${art ? `<img src="${art}" alt="">` : `<span aria-hidden="true">${unlocked ? icon : '◇'}</span>`}
    <span class="card-rarity">${rarity}</span><small>${unlocked ? displayName : '未解鎖'}</small>`;
  card.addEventListener('click', () => openDetail(index, card));
  roster.append(card);
}
selectAgent(0);

for (const button of document.querySelectorAll('[data-page]')) {
  button.addEventListener('click', () => showPage(button.dataset.page));
}
for (const button of poolButtons) {
  button.addEventListener('click', () => {
    const eventPool = button.dataset.pool === 'event';
    for (const pool of poolButtons) pool.setAttribute('aria-pressed', String(pool === button));
    bannerArt.hidden = !eventPool;
    document.querySelector('#pool-featured').hidden = !eventPool;
    document.querySelector('.summon-banner').classList.toggle('standard-pool', !eventPool);
    document.querySelector('#pool-title').textContent = eventPool ? '量子坍縮：特異點觀測' : '全域觀測';
    document.querySelector('#pool-description').textContent = eventPool ? '觀測目標：量子實體 A, B, C' : '標準觀測';
  });
}

document.querySelector('.detail-close').addEventListener('click', () => {
  detail.hidden = true;
  detailTrigger.focus();
});
document.querySelector('[data-exit]').addEventListener('click', () => openNotice('中斷任務？', '返回主選單。', true));
document.querySelector('[data-observe]').addEventListener('click', () => openNotice('單次觀測', '這是 UI 預覽，未執行抽卡或扣除鑽石。'));
document.querySelector('[data-story]').addEventListener('click', () => openNotice('回顧劇情', '劇情播放可在正式遊戲中體驗。'));
notice.addEventListener('close', () => {
  if (notice.returnValue === 'confirm') showPage('menu');
});
