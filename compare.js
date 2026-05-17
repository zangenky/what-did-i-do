const Compare = {
  compare(type, periodA, periodB) {
    const dataA = Storage.getDateRange(
      periodA.start instanceof Date ? periodA.start.toISOString().split('T')[0] : periodA.start,
      periodA.end instanceof Date ? periodA.end.toISOString().split('T')[0] : periodA.end
    );
    const dataB = Storage.getDateRange(
      periodB.start instanceof Date ? periodB.start.toISOString().split('T')[0] : periodB.start,
      periodB.end instanceof Date ? periodB.end.toISOString().split('T')[0] : periodB.end
    );

    const statA = this._stats(dataA);
    const statB = this._stats(dataB);

    let trend, trendClass;
    const scoreDiff = statB.avgRating - statA.avgRating;
    if (scoreDiff > 0.5) {
      trend = `进步了 🎉 (评分 +${scoreDiff.toFixed(1)})`;
      trendClass = 'up';
    } else if (scoreDiff < -0.5) {
      trend = `退步了 ⚠️ (评分 ${scoreDiff.toFixed(1)})`;
      trendClass = 'down';
    } else {
      trend = `基本持平 (评分 ${scoreDiff > 0 ? '+' : ''}${scoreDiff.toFixed(1)})`;
      trendClass = 'flat';
    }

    return { statA, statB, trend, trendClass, scoreDiff };
  },

  _stats(entries) {
    const dates = Object.keys(entries).sort();
    if (dates.length === 0) {
      return { days: 0, avgRating: 0, categories: {} };
    }
    let totalRating = 0;
    const cats = {};
    dates.forEach(date => {
      const e = entries[date];
      totalRating += e.rating;
      const lower = e.content.toLowerCase();
      for (const [cat, words] of Object.entries(KEYWORDS)) {
        for (const w of words) {
          const regex = new RegExp(w, 'gi');
          const matches = lower.match(regex);
          if (matches) cats[cat] = (cats[cat] || 0) + matches.length;
        }
      }
    });
    return {
      days: dates.length,
      avgRating: totalRating / dates.length,
      categories: cats
    };
  },

  getTrendData(type, count) {
    const now = new Date();
    const data = [];
    for (let i = count - 1; i >= 0; i--) {
      let start, end;
      if (type === 'week') {
        const d = new Date(now);
        d.setDate(d.getDate() - (now.getDay() || 7) + 1 + i * -7);
        end = new Date(d); end.setDate(d.getDate() + 6);
        start = d;
      } else if (type === 'month') {
        let m = now.getMonth() + 1 - i;
        let y = now.getFullYear();
        if (m <= 0) { m += 12; y--; }
        start = new Date(y, m - 1, 1);
        end = new Date(y, m, 0);
      } else {
        const y = now.getFullYear() - i;
        start = new Date(y, 0, 1);
        end = new Date(y, 11, 31);
      }
      const entries = Storage.getDateRange(
        start.toISOString().split('T')[0],
        end.toISOString().split('T')[0]
      );
      const stats = this._stats(entries);
      data.push({
        label: type === 'week' ? `W${Summary._getWeekNumber(start)}` :
               type === 'month' ? `${start.getMonth()+1}月` :
               `${start.getFullYear()}`,
        rating: stats.days > 0 ? +(stats.avgRating.toFixed(1)) : 0
      });
    }
    return data;
  }
};
