const Storage = {
  _key: 'what-did-i-do-diaries',

  getAll() {
    const data = localStorage.getItem(this._key);
    return data ? JSON.parse(data) : {};
  },

  getByDate(dateStr) {
    const all = this.getAll();
    return all[dateStr] || null;
  },

  save(dateStr, entry) {
    const all = this.getAll();
    all[dateStr] = entry;
    localStorage.setItem(this._key, JSON.stringify(all));
  },

  getDateRange(startDate, endDate) {
    const all = this.getAll();
    const result = {};
    const start = new Date(startDate);
    const end = new Date(endDate);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const key = d.toISOString().split('T')[0];
      if (all[key]) {
        result[key] = all[key];
      }
    }
    return result;
  },

  getAllDates() {
    return Object.keys(this.getAll()).sort();
  }
};

function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
