const KEYWORDS = {
  '工作': ['review', '开会', '项目', '代码', '需求', '方案', '汇报', '文档', '任务', 'deadline', '评审', 'bug', '上线', '部署', '迭代', '产品'],
  '学习': ['阅读', '学习', '课程', '看书', '笔记', '研究', '教程', '练习', '读书', '论文', '复习', '备考', '知识'],
  '运动': ['跑步', '健身', '游泳', '打球', '瑜伽', '散步', '锻炼', '骑行', '爬山', '运动', '深蹲'],
  '社交': ['聚会', '见面', '吃饭', '聊天', '约', '朋友', '家人', '聚餐', '约会', '拜访', '社交', '团建'],
  '生活': ['做饭', '打扫', '购物', '整理', '休息', '电影', '游戏', '买菜', '睡觉', '理发', '家务']
};

const Summary = {
  _matchCategory(content) {
    const lower = content.toLowerCase();
    const counts = {};
    for (const [cat, words] of Object.entries(KEYWORDS)) {
      let count = 0;
      for (const w of words) {
        const regex = new RegExp(w, 'gi');
        const matches = lower.match(regex);
        if (matches) count += matches.length;
      }
      if (count > 0) counts[cat] = count;
    }
    return counts;
  },

  _getPeriodLabel(type, index) {
    const now = new Date();
    if (type === 'week') {
      const d = new Date(now);
      d.setDate(d.getDate() - (now.getDay() || 7) + 1 + index * -7);
      const weekEnd = new Date(d);
      weekEnd.setDate(d.getDate() + 6);
      return { start: d, end: weekEnd, label: `第${Summary._getWeekNumber(d)}周 (${Summary._fmt(d)} - ${Summary._fmt(weekEnd)})` };
    }
    if (type === 'month') {
      let m = now.getMonth() + 1 + index;
      let y = now.getFullYear();
      if (m <= 0) { m += 12; y--; }
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0);
      return { start, end, label: `${y}年${m}月` };
    }
    if (type === 'year') {
      const y = now.getFullYear() + index;
      return { start: new Date(y, 0, 1), end: new Date(y, 11, 31), label: `${y}年` };
    }
  },

  _getWeekNumber(d) {
    const startOfYear = new Date(d.getFullYear(), 0, 1);
    const diff = d - startOfYear + (startOfYear.getTimezoneOffset() - d.getTimezoneOffset()) * 60000;
    return Math.ceil((diff / 86400000 + startOfYear.getDay() + 1) / 7);
  },

  _fmt(d) {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  },

  getPeriods(type) {
    const periods = [];
    for (let i = 0; i < 12; i++) {
      const p = this._getPeriodLabel(type, i);
      if (!p) continue;
      periods.push({ start: p.start, end: p.end, label: p.label });
    }
    return periods;
  },

  generate(type, startDate, endDate) {
    const s = startDate instanceof Date ? startDate.toISOString().split('T')[0] : startDate;
    const e = endDate instanceof Date ? endDate.toISOString().split('T')[0] : endDate;
    const entries = Storage.getDateRange(s, e);
    const dates = Object.keys(entries).sort();
    if (dates.length === 0) return '该时间段内没有日记记录。';

    let totalRating = 0;
    const cats = {};
    const details = [];

    dates.forEach(date => {
      const entry = entries[date];
      totalRating += entry.rating;
      const matched = this._matchCategory(entry.content);
      for (const [cat, count] of Object.entries(matched)) {
        cats[cat] = (cats[cat] || 0) + count;
      }
      const snippet = entry.content.substring(0, 40) + (entry.content.length > 40 ? '...' : '');
      details.push(`${date}: ${snippet}`);
    });

    const avgRating = (totalRating / dates.length).toFixed(1);
    const sortedCats = Object.entries(cats).sort((a, b) => b[1] - a[1]);

    const typeNames = { week: '周', month: '月', year: '年' };
    let output = `📊 ${typeNames[type] || ''}总结\n`;
    output += `📅 ${Summary._fmt(startDate instanceof Date ? startDate : new Date(startDate))} - ${Summary._fmt(endDate instanceof Date ? endDate : new Date(endDate))}\n\n`;
    output += `📋 记录天数: ${dates.length} 天\n`;
    output += `⭐ 平均评分: ${avgRating}/10\n\n`;

    if (sortedCats.length > 0) {
      output += `📋 核心事项:\n`;
      sortedCats.forEach(([cat, count]) => {
        const bar = '█'.repeat(Math.min(count, 10));
        output += `   ${cat}: ${bar} ${count}次\n`;
      });
    }

    output += `\n📝 每日记录:\n`;
    details.forEach(d => { output += `   ${d}\n`; });

    return output;
  }
};
