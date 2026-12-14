import { CA, CREATOR_WALLET, LINKS, DONATION, STEPS, ROADMAP, SEASONS } from './content.js';

const ext = 'target="_blank" rel="noopener"';
const btn = (label, href, cls = '') => `<a class="btn ${cls}" href="${href}" ${ext}>${label}</a>`;
const copyRow = (label, value) => `
  <div class="copy">
    <span class="copy__label">${label}</span>
    <code class="copy__value">${value}</code>
    <button class="btn btn--small" data-copy="${value}">Copy</button>
  </div>`;

function nextChristmas() {
  const now = new Date();
  let target = new Date(now.getFullYear(), 11, 25);
  const isDay = now.getMonth() === 11 && now.getDate() === 25;
  if (!isDay && now > target) target = new Date(now.getFullYear() + 1, 11, 25);
  return { target, isDay };
}

export const PANELS = {
  signpost: () => ({
    kicker: 'Trust & transparency',
    title: 'How it works',
    html: `
      <ol class="steps">
        ${STEPS.map(([n, t], i) => `<li><span class="steps__n">0${i + 1}</span><div><b>${n}</b><p>${t}</p></div></li>`).join('')}
      </ol>
      <h3>Where the money goes</h3>
      <p>Funds support The Salvation Army’s work helping families in need, including its Christmas programs.</p>
      ${btn('View our donations on donate.gg', LINKS.donatePage)}
      <p class="fine">Opens The Salvation Army’s page on donate.gg, where our creator fees are sent.</p>`,
  }),

  tree: (ctx) => ({
    kicker: 'Just for fun',
    title: 'Deck the tree',
    html: `
      <p>Tap anywhere on the tree to hang an ornament.</p>
      <p class="count" data-count></p>
      <div class="row">
        <button class="btn" data-lit></button>
        <button class="btn btn--ghost" data-clear>Take them down</button>
      </div>`,
    mount(el) {
      const count = el.querySelector('[data-count]'), lit = el.querySelector('[data-lit]');
      const refresh = () => {
        const n = ctx.tree.list.length;
        count.textContent = n ? `${n} ornament${n > 1 ? 's' : ''} hung.` : 'No ornaments yet.';
        lit.textContent = ctx.tree.lit ? 'Dim the lights' : 'Light it up';
      };
      lit.onclick = () => { ctx.tree.setLit(!ctx.tree.lit); ctx.saveTree(); ctx.chime(); refresh(); };
      el.querySelector('[data-clear]').onclick = () => { ctx.tree.clear(); ctx.saveTree(); refresh(); };
      ctx.onTreeChange = refresh;
      refresh();
    },
  }),

  sleigh: (ctx) => ({
    kicker: 'Draw it. Ride it.',
    title: 'Sal’s Sleigh Ride',
    html: `
      <p>Draw snowy lines, press Play, and watch Sal ride his sleigh down your hill, catching presents and tossing them into the stocking on the back.</p>
      <ul class="legend">
        <li><i style="background:#f4f8ff"></i><b>Snow</b> lines to ride on</li>
        <li><i style="background:repeating-linear-gradient(45deg,#b3261e 0 4px,#fff 4px 8px)"></i><b>Candy Cane</b> lines for a burst of speed</li>
        <li><i style="background:#e8b84a"></i><b>Tinsel</b> just to decorate</li>
        <li><i style="background:#1f6b46"></i><b>Golden Present</b> worth 5, and a cozy house to reach</li>
      </ul>
      <p class="fine">Five levels. Sal checks every score. Only your best ride on each level counts. Free Ride is for fun and does not count on the leaderboard.</p>
      <p class="fine">Your best rides are saved on this device. Click Sal or the reindeer to say hello.</p>
      <button class="btn btn--big" data-play>Play Sal’s Sleigh Ride <i>→</i></button>`,
    mount(el) { el.querySelector('[data-play]').onclick = () => ctx.playSleigh(); },
  }),

  stocking: (ctx) => ({
    kicker: 'Christmas 2026 · Solana',
    title: 'Memes with <em>a mission.</em>',
    html: `
      <p>Turning creator fees into Christmas magic. $STOCKING’s creator says 100% of creator fees will go to The Salvation Army via @donatedotgg.</p>
      <p class="fine">This is the creator’s stated mission. $STOCKING is an independent community project, not affiliated with The Salvation Army.</p>
      ${copyRow('Contract address', CA)}
      <div class="row">
        ${btn('Buy on Pump.fun', LINKS.pump)}
        ${btn('Visit donate.gg', LINKS.donate, 'btn--ghost')}
      </div>
      <button class="secret" data-secret>Psst… this stocking has a little secret. Give it a tug.</button>
      <div class="unwrapped" data-unwrapped hidden>
        <span class="kicker">Secret unwrapped</span>
        <h3>Every season is giving season.</h3>
        <dl class="seasons">${SEASONS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <p>Winter, spring, summer, autumn: this stocking never comes down. One community, one sleigh, everybody pulling. When the kids win, we all win.</p>
        <p class="wagmi"><b>WAGMI</b> We’re All Gonna Make It… merry.</p>
      </div>`,
    mount(el) {
      const reveal = () => { el.querySelector('[data-unwrapped]').hidden = false; el.querySelector('[data-secret]').hidden = true; ctx.tugStocking(); };
      el.querySelector('[data-secret]').onclick = reveal;
      ctx.onStockingClick = reveal;
    },
  }),

  meter: () => {
    const into = DONATION.totalSol % DONATION.milestoneSol;
    const next = (Math.floor(DONATION.totalSol / DONATION.milestoneSol) + 1) * DONATION.milestoneSol;
    const pct = Math.round((into / DONATION.milestoneSol) * 100);
    return {
      kicker: 'Donation meter',
      title: `${DONATION.totalSol} <em>SOL</em> donated`,
      html: `
        <div class="meter"><div class="meter__fill" style="width:${pct}%"></div></div>
        <p class="meter__cap"><span>${into.toFixed(2)} / ${DONATION.milestoneSol} SOL</span><span>${pct}% to the next milestone</span></p>
        <p>A milestone every ${DONATION.milestoneSol} SOL. Next one: ${next} SOL.</p>
        <ul class="notes">
          <li>Totals are posted by the $STOCKING team.</li>
          <li>Includes ${DONATION.creatorPersonalSol} SOL personally donated by the creator, not creator fees.</li>
          <li>$${DONATION.toysUsd} of toys and gifts already bought and dropped off by the creator. More to come soon!</li>
        </ul>
        ${btn('Verify on donate.gg', LINKS.donatePage)}`,
    };
  },

  gifts: (ctx) => ({
    kicker: 'Unwrap what’s next',
    title: 'Open a gift: <em>our roadmap</em>',
    html: `
      <p>Five presents, five stops on our roadmap. Tap one to pop the lid. <span data-opened></span></p>
      <div class="giftlist" data-list></div>
      <div class="giftdetail" data-detail><p class="fine">Pick a present to see what’s inside.</p></div>
      <p class="fine">Plans, not promises. Dates are shared on X as they firm up.</p>
      <div class="row">
        ${btn('Full roadmap on X', LINKS.x, 'btn--ghost')}
        <button class="btn btn--ghost" data-rewrap>Wrap them back up</button>
      </div>`,
    mount(el) {
      const list = el.querySelector('[data-list]'), detail = el.querySelector('[data-detail]'), opened = el.querySelector('[data-opened]');
      const refresh = (focus) => {
        const n = ctx.giftState.filter(Boolean).length;
        opened.textContent = `${n} of 5 opened.`;
        list.innerHTML = ROADMAP.map((r, i) => `<button class="gift ${ctx.giftState[i] ? 'is-open' : ''} ${focus === i ? 'is-focus' : ''}" data-i="${i}"><span>${i + 1}</span>${ctx.giftState[i] ? r.title : 'Gift ' + (i + 1)}</button>`).join('');
        list.querySelectorAll('button').forEach((b) => (b.onclick = () => ctx.openGift(+b.dataset.i)));
        if (focus !== undefined && focus !== null) {
          const r = ROADMAP[focus];
          detail.innerHTML = `<span class="status status--${r.status === 'Done' ? 'done' : 'soon'}">${r.status}</span><h3>${r.title}</h3><p>${r.body}</p>${focus === 3 ? '<button class="btn btn--small" data-practice>Practice on Sal’s Sleigh Ride</button>' : ''}`;
          const pr = detail.querySelector('[data-practice]'); if (pr) pr.onclick = () => ctx.playSleigh();
        } else if (!n) detail.innerHTML = '<p class="fine">Pick a present to see what’s inside.</p>';
      };
      el.querySelector('[data-rewrap]').onclick = () => { ctx.rewrapGifts(); refresh(null); };
      ctx.onGiftChange = refresh;
      refresh();
    },
  }),

  clock: () => ({
    kicker: 'Counting down to',
    title: 'Christmas Day',
    html: `
      <div class="countdown" data-cd></div>
      <p class="fine">To midnight on December 25, in your own time zone.</p>`,
    mount(el) {
      const cd = el.querySelector('[data-cd]');
      const tick = () => {
        const { target, isDay } = nextChristmas();
        if (isDay) { cd.innerHTML = '<p class="merry">It’s Christmas Day. Merry Christmas!</p>'; return; }
        let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
        const parts = [['Days', Math.floor(s / 86400)], ['Hours', Math.floor((s % 86400) / 3600)], ['Minutes', Math.floor((s % 3600) / 60)], ['Seconds', s % 60]];
        cd.innerHTML = parts.map(([l, v]) => `<div><b>${String(v).padStart(2, '0')}</b><span>${l}</span></div>`).join('');
      };
      tick();
      const id = setInterval(tick, 1000);
      return () => clearInterval(id);
    },
  }),

  ledger: () => ({
    kicker: 'Check the receipts',
    title: 'The ledger',
    html: `
      <p>Stocking is an independent community project donating 100% of creator fees through donate.gg to The Salvation Army.</p>
      ${copyRow('Coin creator wallet', CREATOR_WALLET)}
      <p class="fine">Creator fees are linked directly to donate.gg; they do not pass through this wallet.</p>
      <div class="row">
        ${btn('Track donations on donate.gg', LINKS.donatePage)}
        ${btn('View on Solscan', LINKS.solscan, 'btn--ghost')}
      </div>`,
  }),

  window: () => ({
    kicker: 'Small trades. Real Christmas energy.',
    title: 'Let’s fill <em>the stocking.</em>',
    html: `
      <p>Follow the mission, check the receipts, and help spread a little magic.</p>
      <div class="col">
        ${btn('Buy $STOCKING', LINKS.pump)}
        ${btn('Share the cheer', LINKS.share, 'btn--ghost')}
        ${btn('Join on X', LINKS.x, 'btn--ghost')}
      </div>
      <p class="fine">$STOCKING is an independent community project, not affiliated with The Salvation Army.</p>`,
  }),
};
