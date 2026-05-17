(function() {
  const $ = id => document.getElementById(id);

  function init() {
    renderDate();
    renderRatingStars();
    loadTodayDiary();
    bindEvents();
    document.querySelector('.nav-btn[data-page="diary"]').classList.add('active');
  }

  function renderDate() {
    const now = new Date();
    const weekdays = ['日','一','二','三','四','五','六'];
    $('current-date').textContent =
      `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日 星期${weekdays[now.getDay()]}`;
  }

  function renderRatingStars() {
    const container = $('rating-stars');
    container.innerHTML = '';
    for (let i = 1; i <= 10; i++) {
      const star = document.createElement('div');
      star.className = 'rating-star';
      star.textContent = i;
      star.dataset.value = i;
      star.addEventListener('click', function() {
        document.querySelectorAll('.rating-star').forEach(s => s.classList.remove('active'));
        this.classList.add('active');
      });
      container.appendChild(star);
    }
  }

  function loadTodayDiary() {
    const today = getTodayStr();
    const entry = Storage.getByDate(today);
    if (entry) {
      $('diary-input').value = entry.content;
      document.querySelectorAll('.rating-star').forEach(s => {
        if (parseInt(s.dataset.value) === entry.rating) s.classList.add('active');
      });
      $('save-status').textContent = '✅ 今日已记录';
    }
  }

  function bindEvents() {
    $('save-btn').addEventListener('click', saveDiary);

    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.page));
    });

    $('back-from-summary').addEventListener('click', () => navigate('diary'));
    $('back-from-compare').addEventListener('click', () => navigate('diary'));

    $('go-compare-btn').addEventListener('click', () => navigate('compare'));

    $('summary-period-select').addEventListener('change', refreshSummary);
    $('compare-a-select').addEventListener('change', refreshCompare);
    $('compare-b-select').addEventListener('change', refreshCompare);
  }

  function saveDiary() {
    const content = $('diary-input').value.trim();
    if (!content) {
      $('save-status').textContent = '⚠️ 请写点内容再保存';
      return;
    }
    const activeStar = document.querySelector('.rating-star.active');
    const rating = activeStar ? parseInt(activeStar.dataset.value) : 5;
    const today = getTodayStr();
    Storage.save(today, { content, rating });
    $('save-status').textContent = '✅ 保存成功！';
  }

  function navigate(page) {
    if (page === 'diary') {
      showPage('page-diary');
      loadTodayDiary();
    } else if (page.startsWith('summary-')) {
      const type = page.replace('summary-', '');
      showPage('page-summary');
      setupSummaryPage(type);
    } else if (page === 'compare') {
      showPage('page-compare');
      setupComparePage();
    }
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    const activeBtn = document.querySelector(`.nav-btn[data-page="${page}"]`);
    if (activeBtn) activeBtn.classList.add('active');
  }

  function showPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    $(id).classList.add('active');
  }

  // === 总结页面 ===
  function setupSummaryPage(type) {
    const periods = Summary.getPeriods(type);
    const select = $('summary-period-select');
    select.innerHTML = '';
    periods.forEach((p, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = p.label;
      if (i === 0) opt.selected = true;
      select.appendChild(opt);
    });
    select.dataset.type = type;
    refreshSummary();
  }

  function refreshSummary() {
    const select = $('summary-period-select');
    const type = select.dataset.type;
    const idx = parseInt(select.value);
    const periods = Summary.getPeriods(type);
    const p = periods[idx];
    if (!p) return;
    const content = Summary.generate(type, p.start, p.end);
    $('summary-content').textContent = content;
  }

  // === 对比页面 ===
  function setupComparePage() {
    const activeNav = document.querySelector('.nav-btn.active');
    let type = 'week';
    if (activeNav) {
      const page = activeNav.dataset.page;
      if (page === 'summary-month') type = 'month';
      else if (page === 'summary-year') type = 'year';
    }
    const periods = Summary.getPeriods(type);

    ['compare-a-select', 'compare-b-select'].forEach(id => {
      const sel = $(id);
      sel.innerHTML = '';
      periods.forEach((p, i) => {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = p.label;
        sel.appendChild(opt);
      });
    });
    $('compare-a-select').value = Math.min(1, periods.length - 1);
    $('compare-b-select').value = 0;
    $( 'compare-a-select').dataset.type = type;

    refreshCompare();
  }

  function refreshCompare() {
    const select = $('compare-a-select');
    const type = select.dataset.type || 'week';
    const idxA = parseInt($('compare-a-select').value);
    const idxB = parseInt($('compare-b-select').value);
    const periods = Summary.getPeriods(type);
    const pA = periods[idxA];
    const pB = periods[idxB];
    if (!pA || !pB) return;

    const result = Compare.compare(type, pA, pB);
    renderCompareResult(result, pA, pB);
    renderTrendChart(type);
  }

  function renderCompareResult(result, pA, pB) {
    const container = $('compare-content');
    const fmt = d => `${d.getMonth()+1}/${d.getDate()}`;

    container.innerHTML =
      '<div class="compare-block">' +
        '<div class="compare-col">' +
          `<h3>${fmt(pA.start)}-${fmt(pA.end)}</h3>` +
          `<div class="score">${result.statA.avgRating.toFixed(1)}</div>` +
          `<div style="font-size:13px;color:#666;">记录 ${result.statA.days} 天</div>` +
          '<ul>' +
            Object.entries(result.statA.categories).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c,n]) =>
              `<li>${c}: ${n}次</li>`
            ).join('') +
          '</ul>' +
        '</div>' +
        '<div class="compare-col">' +
          `<h3>${fmt(pB.start)}-${fmt(pB.end)}</h3>` +
          `<div class="score">${result.statB.avgRating.toFixed(1)}</div>` +
          `<div style="font-size:13px;color:#666;">记录 ${result.statB.days} 天</div>` +
          '<ul>' +
            Object.entries(result.statB.categories).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c,n]) =>
              `<li>${c}: ${n}次</li>`
            ).join('') +
          '</ul>' +
        '</div>' +
      '</div>' +
      `<div class="trend-result ${result.trendClass}">${result.trend}</div>`;
  }

  function renderTrendChart(type) {
    const data = Compare.getTrendData(type, 8);
    const maxRating = 10;
    const minHeight = 8;

    const container = $('trend-chart');
    if (!data.some(d => d.rating > 0)) {
      container.innerHTML = '<div class="chart-title">📈 趋势图</div><div style="color:#999;padding:20px;text-align:center;">暂无足够数据</div>';
      return;
    }

    container.innerHTML =
      `<div class="chart-title">📈 评分趋势 (近${data.length}期)</div>` +
      '<div class="chart-bars">' +
        data.map(d => {
          const h = d.rating > 0 ? Math.max((d.rating / maxRating) * 100, minHeight) : minHeight;
          const color = d.rating >= 7 ? '#4CAF50' : d.rating >= 4 ? '#FF9800' : '#f44336';
          return `<div class="chart-bar" style="height:${h}px;background:${color};">
            <span class="bar-value">${d.rating > 0 ? d.rating : '-'}</span>
            <span class="bar-label">${d.label}</span>
          </div>`;
        }).join('') +
      '</div>';
  }

  document.addEventListener('DOMContentLoaded', init);
})();
