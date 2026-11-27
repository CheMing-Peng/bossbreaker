const agents = [
  { id: 'joule', name: '焦耳', rarity: 'R', role: '能量試車員', mark: '▰', art: 'joule',
    summary: '負責試車和記錄設備輸出。她用琥珀色能量罐比對熱耗，確認裝備能在戰鬥中穩定運作。',
    start: '開局提高攻擊力', burst: '短時間無敵' },
  { id: 'hertz', name: '赫茲', rarity: 'R', role: '回波聽守員', mark: '◔', art: 'hertz',
    summary: '以耳罩和折疊接收框辨識回波，協助隊友判斷訊號方向。',
    start: '開局提高防禦力', burst: '短時間無敵' },
  { id: 'ohm', name: '歐姆', rarity: 'R', role: '蓄能維修員', mark: 'ϟ', art: 'ohm',
    summary: '帶著分段量測盒巡查設備接點，找出蓄能不穩的位置。',
    start: '縮短蓄力時間', burst: '短時間無敵' },
  { id: 'volta', name: '伏特', rarity: 'R', role: '航線補給官', mark: '▤', art: 'volta',
    summary: '依各線回補時機分配疊片補給匣，讓隊友在移動中也能接手物資。',
    start: '縮短球槽回補時間', burst: '短時間無敵' },
  { id: 'doppler', name: '多普勒', rarity: 'R', role: '移頻巡線員', mark: '≋', art: 'doppler',
    summary: '以雙向拾音器辨別接近與遠離的訊號，在路線上通報變化。',
    start: '延長受擊後的無敵時間', burst: '短時間無敵' },
  { id: 'maxwell', name: '馬克士威', rarity: 'SR', role: '反射陣列工程師', mark: '▱', art: 'maxwell',
    summary: '以雙段反射板調整反射範圍，協助隊友維持球路。',
    start: '加寬擋板', burst: '大幅加寬擋板' },
  { id: 'heisenberg', name: '海森堡', rarity: 'SR', role: '不確定區定位員', mark: '□', art: 'heisenberg',
    summary: '用定位框標出可通過的區域，也替隊友保留估計誤差。',
    start: '縮小核心受擊範圍', burst: '無敵 5 秒' },
  { id: 'bohr', name: '波耳', rarity: 'SR', role: '軌道校準員', mark: '⦿', art: 'bohr',
    summary: '以重球和刻度環架示範軌道校準，讓隊友從不同角度對讀數。',
    start: '開局擁有較大的重球', burst: '大幅放大球體' },
  { id: 'schrodinger', name: '薛丁格', rarity: 'SR', role: '雙波觀測員', mark: '∿', art: 'schrodinger',
    summary: '以單路波形穩定觀測。她會把量測讀數和自己的解讀分開記下。',
    start: '提高爆裂蓄能效率', burst: '暫時提高攻擊與防禦' },
  { id: 'schrodinger-ssr', name: '薛丁格', rarity: 'SSR', role: '雙波觀測員', mark: '◎', art: 'schrodinger-ssr',
    summary: '帶著白貓和成對觀測環記錄共存軌跡。她會比對兩枚環之間看似獨立的變化。',
    start: '發球產生糾纏對', burst: '爆裂期間雙球共存' },
  { id: 'bohr-ssr', name: '波耳', rarity: 'SSR', role: '軌道校準員', mark: '⦿', art: 'bohr-ssr',
    summary: '用兩指校準浮空渾天儀，以環架和重球示範反彈節點。',
    start: '開局擁有較大的重球', burst: '擋板反彈後引發連擊爆炸' },
  { id: 'heisenberg-ssr', name: '海森堡', rarity: 'SSR', role: '不確定區定位員', mark: '▣', art: 'heisenberg-ssr',
    summary: '靠分段定位框標記可能區域，定位重新出現的球體。',
    start: '球體有機率在場地中央重生', burst: '球體跳躍攻擊敵人' },
  { id: 'newton', name: '牛頓', rarity: 'SSR', role: '引力前導員', mark: '◆', art: 'newton',
    summary: '帶領新人練習移動擋板、蓄力和發球，並示範多球的回收路徑。',
    start: '增加可用球槽', burst: '召喚額外球體' },
  { id: 'hawking', name: '霍金', rarity: 'SSR', role: '視界操作員', mark: '◉', art: 'hawking',
    summary: '透過操作椅上的面板量測視界與引力範圍。',
    start: '球體受引力牽引', burst: '將引力影響擴及全場' },
  { id: 'einstein', name: '愛因斯坦', rarity: 'SSR', role: '回程協調員', mark: '△', art: 'einstein',
    summary: '用雙面基準計時器與隊友對齊回程時機，確認折返路徑。',
    start: '擋板反彈球體可回復生命', burst: '讓敵方子彈折返' },
];

const views = [
  { key: 'profile', label: '簡介' },
  { key: 'combat', label: '戰鬥資料' },
  { key: 'art', label: '立繪' },
];

function artPath(agent) {
  return `./assets/${agent.art}.webp`;
}

function badge(agent) {
  return `<span class="roster-badge roster-badge--${agent.rarity.toLowerCase()}">${agent.rarity}</span>`;
}

function illustration(agent) {
  if (!agent.art) {
    return `<div class="roster-art-placeholder"><span aria-hidden="true">${agent.mark}</span><p>立繪尚未登錄</p></div>`;
  }

  const caption = `${agent.name} ${agent.rarity} 正式立繪`;
  return `<figure class="roster-art"><img src="${artPath(agent)}" alt="${caption}" loading="lazy"><figcaption>${caption}</figcaption></figure>`;
}

export function mountRoster(container, { onClose }) {
  const copies = new Map([
    ['joule', 2], ['hertz', 1], ['ohm', 1], ['schrodinger', 1],
    ['schrodinger-ssr', 2], ['bohr-ssr', 1], ['newton', 4],
  ]);
  const stars = new Map([['newton', 3]]);

  container.innerHTML = `
    <div class="roster-screen">
      <div class="roster-list">
        <header class="roster-head">
          <div>
            <h2 id="roster-title" tabindex="-1">代理人檔案庫</h2>
            <p>已解鎖 <strong>${copies.size}</strong> / ${agents.length} 個版本</p>
          </div>
          <button type="button" class="button button--quiet roster-close" aria-label="關閉角色檔案">關閉</button>
        </header>
        <ul class="roster-grid" aria-label="代理人版本">
          ${agents.map((agent) => {
            const unlocked = copies.has(agent.id);
            return `<li><button type="button" class="roster-card" data-agent="${agent.id}"
                aria-label="${agent.name} ${agent.rarity}${unlocked ? '' : '，未解鎖'}">
              <span class="roster-card-art" aria-hidden="true">
                ${agent.art && !agent.concept
                  ? `<img src="${artPath(agent)}" alt="" loading="lazy" decoding="async">`
                  : `<span class="roster-mark">${agent.mark}</span>`}
              </span>
              <span class="roster-card-info">
                ${badge(agent)}<strong>${agent.name}</strong>
                ${unlocked ? '' : '<span class="roster-locked"><i class="roster-lock" aria-hidden="true"></i>未解鎖</span>'}
              </span>
            </button></li>`;
          }).join('')}
        </ul>
      </div>
      <div class="roster-detail" hidden></div>
    </div>
  `;

  const list = container.querySelector('.roster-list');
  const detail = container.querySelector('.roster-detail');
  list.querySelector('.roster-close').addEventListener('click', onClose);

  function showDetail(agent, card) {
    const owned = copies.get(agent.id) ?? 0;
    detail.innerHTML = `
      <header class="roster-head roster-detail-head">
        <button type="button" class="button button--quiet roster-back">返回列表</button>
        <button type="button" class="button button--quiet roster-close" aria-label="關閉角色檔案">關閉</button>
      </header>
      <div class="roster-identity">
        <div class="roster-mark" aria-hidden="true">${agent.mark}</div>
        <div>
          <h2 tabindex="-1">${agent.name} ${badge(agent)}</h2>
          <p>${agent.role}${owned ? '' : '・未解鎖'}</p>
        </div>
      </div>
      <div class="roster-tabs" role="tablist" aria-label="角色檔案內容">
        ${views.map(({ key, label }, index) => `<button type="button" class="button button--quiet" id="roster-tab-${key}"
          role="tab" aria-controls="roster-panel-${key}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}">${label}</button>`).join('')}
      </div>
      <div class="roster-panel" id="roster-panel-profile" role="tabpanel" aria-labelledby="roster-tab-profile" tabindex="0">
        <p>${agent.summary}</p>
        ${owned ? '' : '<p class="roster-note">未解鎖，仍可查看簡介與戰鬥資料。</p>'}
      </div>
      <div class="roster-panel" id="roster-panel-combat" role="tabpanel" aria-labelledby="roster-tab-combat" tabindex="0" hidden>
        <dl class="roster-data">
          <div><dt>起手效果</dt><dd>${agent.start}</dd></div>
          <div><dt>量子爆裂</dt><dd>${agent.burst}</dd></div>
        </dl>
        <div class="roster-upgrade">
          <h3>極限突破</h3>
          <p class="roster-upgrade-status" aria-live="polite"></p>
          <button type="button" class="button button--primary roster-upgrade-button">預覽突破</button>
        </div>
      </div>
      <div class="roster-panel roster-art-panel" id="roster-panel-art" role="tabpanel" aria-labelledby="roster-tab-art" tabindex="0" hidden>
        ${illustration(agent)}
      </div>
    `;
    list.hidden = true;
    detail.hidden = false;
    detail.querySelector('h2').focus();

    detail.querySelector('.roster-back').addEventListener('click', () => {
      detail.hidden = true;
      list.hidden = false;
      card.focus();
    });
    detail.querySelector('.roster-close').addEventListener('click', () => {
      detail.hidden = true;
      list.hidden = false;
      onClose();
    });

    const tabs = [...detail.querySelectorAll('[role="tab"]')];
    const panels = [...detail.querySelectorAll('[role="tabpanel"]')];
    function selectTab(index) {
      tabs.forEach((tab, tabIndex) => {
        const selected = tabIndex === index;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        panels[tabIndex].hidden = !selected;
      });
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => selectTab(index));
      tab.addEventListener('keydown', (event) => {
        const nextByKey = {
          ArrowLeft: (index + tabs.length - 1) % tabs.length,
          ArrowRight: (index + 1) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        };
        const next = nextByKey[event.key];
        if (next === undefined) return;
        event.preventDefault();
        selectTab(next);
        tabs[next].focus();
      });
    });

    const upgradeButton = detail.querySelector('.roster-upgrade-button');
    const upgradeStatus = detail.querySelector('.roster-upgrade-status');
    function renderUpgrade() {
      const level = stars.get(agent.id) ?? 0;
      const required = level + 2;
      const full = level >= 3;
      const label = full ? '已達最高等級' : owned < required ? '資料不足' : '可突破';
      upgradeStatus.textContent = full
        ? `${level} / 3 星・${label}`
        : `${level} / 3 星・持有 ${owned} / 需要 ${required}・${label}`;
      upgradeButton.disabled = full || owned < required;
    }

    upgradeButton.addEventListener('click', () => {
      stars.set(agent.id, (stars.get(agent.id) ?? 0) + 1);
      renderUpgrade();
      if (upgradeButton.disabled) {
        upgradeStatus.tabIndex = -1;
        upgradeStatus.focus();
      }
    });
    renderUpgrade();
  }

  list.querySelectorAll('[data-agent]').forEach((card) => {
    const agent = agents.find(({ id }) => id === card.dataset.agent);
    card.addEventListener('click', () => showDetail(agent, card));
  });

  return {
    reset() {
      detail.hidden = true;
      list.hidden = false;
    },
  };
}
