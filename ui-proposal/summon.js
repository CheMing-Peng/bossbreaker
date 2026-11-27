const summonNumber = new Intl.NumberFormat('zh-TW');
const summonPrices = { 1: 100, 10: 1000 };
const summonTrialAmount = 1200;
const summonCardLimit = 4;
const summonRefund = 20;

const summonAgents = {
  joule: { name: '焦耳', rank: 'R', art: 'joule.webp' },
  hertz: { name: '赫茲', rank: 'R', art: 'hertz.webp' },
  ohm: { name: '歐姆', rank: 'R', art: 'ohm.webp' },
  volta: { name: '伏特', rank: 'R', art: 'volta.webp' },
  doppler: { name: '多普勒', rank: 'R', art: 'doppler.webp' },
  maxwell: { name: '馬克士威', rank: 'SR', art: 'maxwell.webp' },
  bohr: { name: '波耳', rank: 'SR', art: 'bohr.webp' },
  schrodinger: { name: '薛丁格', rank: 'SR', art: 'schrodinger.webp' },
  'schrodinger-ssr': { name: '薛丁格・量子升級', rank: 'SSR', art: 'schrodinger-ssr.webp' },
  'bohr-ssr': { name: '波耳・量子升級', rank: 'SSR', art: 'bohr-ssr.webp' },
  'heisenberg-ssr': { name: '海森堡・量子升級', rank: 'SSR', art: 'heisenberg-ssr.webp' },
  newton: { name: '牛頓', rank: 'SSR', art: 'newton.webp' },
};

const summonPools = {
  standard: {
    title: '全域觀測',
    label: '標準觀測',
    description: '從常設代理人中進行觀測。',
    featured: 'newton',
    sample: ['newton', 'hertz', 'joule', 'ohm', 'volta', 'doppler', 'bohr', 'schrodinger', 'maxwell', 'joule'],
  },
  event: {
    title: '量子坍縮',
    label: '特異點觀測',
    description: '三位 SSR 量子升級代理人機率提升。',
    featured: 'schrodinger-ssr',
    sample: ['schrodinger-ssr', 'ohm', 'hertz', 'joule', 'volta', 'doppler', 'bohr', 'bohr-ssr', 'maxwell', 'heisenberg-ssr'],
  },
};

function summonPortrait(agent, className) {
  if (agent.art) {
    return `<img class="${className}" src="./assets/${agent.art}" alt="" decoding="async">`;
  }
  return `<span class="${className} summon-symbol" aria-hidden="true">${agent.mark}</span>`;
}

function summonAction(count, label) {
  const primary = count === 1 ? ' button--primary' : '';
  const price = summonNumber.format(summonPrices[count]);
  return `
    <div class="summon-action">
      <button type="button" class="button${primary} summon-draw" data-draw="${count}" aria-describedby="summon-shortage-${count}">
        <span>${label}</span>
        <span class="summon-price"><span aria-hidden="true">◇</span> ${price} 鑽石</span>
      </button>
      <p id="summon-shortage-${count}" class="summon-shortage" hidden></p>
    </div>`;
}

export function mountSummon(container, { onClose, onBalanceChange }) {
  let poolId = 'event';
  let balance = 100;
  const collection = { joule: summonCardLimit, hertz: 1, 'bohr-ssr': 1 };
  const sequencePosition = { standard: 0, event: 0 };
  let results = [];
  let resultIndex = 0;
  let drawTrigger;

  container.innerHTML = `
    <div class="summon-view">
      <header class="summon-top">
        <h2 class="summon-title" tabindex="-1">召喚</h2>
        <div class="summon-wallet">
          <span>試用鑽石</span>
          <strong class="summon-balance" role="status"></strong>
        </div>
        <button type="button" class="button button--quiet summon-close" aria-label="關閉召喚">×</button>
      </header>

      <div class="summon-pools" role="group" aria-label="選擇觀測池">
        <button type="button" class="button button--quiet summon-pool" data-pool="standard">標準觀測</button>
        <button type="button" class="button button--quiet summon-pool" data-pool="event">特異點觀測 <span class="summon-up">UP</span></button>
      </div>

      <div class="summon-banner">
        <div class="summon-art" aria-hidden="true"></div>
        <div class="summon-banner-copy">
          <h3 class="summon-pool-title"></h3>
          <p class="summon-pool-description"></p>
        </div>
      </div>
      <ul class="summon-featured" aria-label="本期機率提升代理人" hidden>
        <li>薛丁格</li><li>波耳</li><li>海森堡</li>
      </ul>

      <div class="summon-actions">
        ${summonAction(1, '單次觀測')}
        ${summonAction(10, '十連觀測')}
      </div>
      <div class="summon-trial">
        <button type="button" class="button button--quiet summon-fund">補充至 ${summonNumber.format(summonTrialAmount)} 鑽石</button>
        <details class="summon-odds">
          <summary>觀測機率</summary>
          <p>一般抽取的稀有度機率為 SSR 5%、SR 20%、R 75%。十連前九次皆為 R 時，第十次固定為 SR。</p>
          <p class="summon-event-odds">特異點觀測的三位 UP 角色，在一般抽取各為 1.5%，合計 4.5%。</p>
        </details>
        <p class="summon-demo-note">試用鑽石與固定抽取結果供介面演示。</p>
      </div>

      <dialog class="summon-dialog" aria-labelledby="summon-result-title">
        <div class="summon-dialog-inner">
          <div class="summon-dialog-top">
            <h3 id="summon-result-title" tabindex="-1">觀測結果</h3>
            <button type="button" class="button button--quiet summon-result-close" aria-label="關閉觀測結果">×</button>
          </div>
          <div class="summon-result-content" aria-live="polite"></div>
          <div class="summon-dialog-actions">
            <button type="button" class="button button--quiet summon-show-all">查看全部結果</button>
            <button type="button" class="button button--primary summon-next">下一位</button>
            <button type="button" class="button button--primary summon-done" hidden>完成</button>
          </div>
        </div>
      </dialog>
    </div>`;

  const balanceValue = container.querySelector('.summon-balance');
  const fund = container.querySelector('.summon-fund');
  const poolButtons = [...container.querySelectorAll('[data-pool]')];
  const drawButtons = [...container.querySelectorAll('[data-draw]')];
  const dialog = container.querySelector('.summon-dialog');
  const dialogTitle = container.querySelector('#summon-result-title');
  const resultContent = container.querySelector('.summon-result-content');
  const next = container.querySelector('.summon-next');
  const showAll = container.querySelector('.summon-show-all');
  const done = container.querySelector('.summon-done');

  function updateWallet() {
    balanceValue.innerHTML = `<span aria-hidden="true">◇</span> ${summonNumber.format(balance)}`;
    fund.disabled = balance >= summonTrialAmount;

    for (const button of drawButtons) {
      const shortfall = summonPrices[button.dataset.draw] - balance;
      const reason = container.querySelector(`#summon-shortage-${button.dataset.draw}`);
      button.disabled = shortfall > 0;
      reason.hidden = shortfall <= 0;
      reason.textContent = shortfall > 0 ? `還差 ${summonNumber.format(shortfall)} 鑽石` : '';
    }
    onBalanceChange?.(balance);
  }

  function selectPool(id) {
    poolId = id;
    const pool = summonPools[id];
    for (const button of poolButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.pool === id));
    }
    container.querySelector('.summon-pool-title').textContent = pool.title;
    container.querySelector('.summon-pool-description').textContent = pool.description;
    container.querySelector('.summon-art').innerHTML = summonPortrait(summonAgents[pool.featured], 'summon-banner-portrait');
    container.querySelector('.summon-featured').hidden = id !== 'event';
    container.querySelector('.summon-event-odds').hidden = id !== 'event';
  }

  function collect(agentId) {
    const previous = collection[agentId] ?? 0;
    const refund = previous >= summonCardLimit ? summonRefund : 0;
    if (refund) balance += refund;
    else collection[agentId] = previous + 1;

    return {
      ...summonAgents[agentId],
      refund,
      status: refund ? `已滿，退還 ${refund} 鑽石` : previous ? '重複取得' : '首次取得',
    };
  }

  function showResult(index) {
    resultIndex = index;
    const agent = results[index];
    resultContent.innerHTML = `
      <p class="summon-result-count">${summonPools[poolId].label} · 第 ${index + 1}／${results.length} 位</p>
      <div class="summon-result-art">${summonPortrait(agent, 'summon-result-portrait')}</div>
      <p class="summon-result-agent"><span class="summon-rank">${agent.rank}</span> ${agent.name}</p>
      <p class="summon-result-status">${agent.status}</p>`;
    const more = index + 1 < results.length;
    next.hidden = results.length === 1;
    next.textContent = more ? '下一位' : '查看結果總覽';
    showAll.hidden = !more;
    done.hidden = results.length !== 1;
  }

  function showSummary() {
    const refund = results.reduce((total, agent) => total + agent.refund, 0);
    resultContent.innerHTML = `
      <p class="summon-result-count">${summonPools[poolId].label} · 共 ${results.length} 位</p>
      <ol class="summon-result-list">${results.map(agent => `
        <li><span class="summon-rank">${agent.rank}</span><span>${agent.name}</span><span class="summon-list-status">${agent.status}</span></li>`).join('')}</ol>
      ${refund ? `<p class="summon-refund">本次共退還 ${refund} 鑽石</p>` : ''}`;
    showAll.hidden = true;
    next.hidden = true;
    done.hidden = false;
    dialogTitle.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }

  function draw(button) {
    const count = Number(button.dataset.draw);
    const cost = summonPrices[count];
    if (balance < cost || dialog.open) return;

    drawTrigger = button;
    balance -= cost;
    const sample = summonPools[poolId].sample;
    results = Array.from({ length: count }, () => {
      const agentId = sample[sequencePosition[poolId] % sample.length];
      sequencePosition[poolId] += 1;
      return collect(agentId);
    });
    updateWallet();
    showResult(0);
    dialog.showModal();
    dialogTitle.focus();
    dialog.scrollTop = 0;
  }

  for (const button of poolButtons) button.addEventListener('click', () => selectPool(button.dataset.pool));
  for (const button of drawButtons) button.addEventListener('click', () => draw(button));
  fund.addEventListener('click', () => {
    balance = summonTrialAmount;
    updateWallet();
    drawButtons[1].focus();
  });
  container.querySelector('.summon-close').addEventListener('click', onClose);
  container.querySelector('.summon-result-close').addEventListener('click', () => dialog.close());
  done.addEventListener('click', () => dialog.close());
  next.addEventListener('click', () => {
    if (resultIndex + 1 < results.length) showResult(resultIndex + 1);
    else showSummary();
  });
  showAll.addEventListener('click', showSummary);
  dialog.addEventListener('close', () => {
    if (drawTrigger && !drawTrigger.disabled) drawTrigger.focus();
    else fund.focus();
  });

  selectPool(poolId);
  updateWallet();
}
