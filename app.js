/* ============ 归物本 H5（彩色图标版） ============ */
const STORE_KEY = 'guiwuben_items_v1';
const PREF_KEY = 'guiwuben_pref_v1';
const FALLBACK_EMOJI = '📦';

// 分类 / 图标来自 icons.js（ICON_CATS：items 为 [名称, emoji, 文件名]）
const CATS = ICON_CATS.map(c => ({ id: c.id, name: c.name }));
const SORTS = [
  { id: 'date_desc', name: '最近购买优先' },
  { id: 'date_asc',  name: '最早购买优先' },
  { id: 'price_desc',name: '价格从高到低' },
  { id: 'price_asc', name: '价格从低到高' },
  { id: 'days_desc', name: '拥有天数多到少' },
  { id: 'daily_desc',name: '日均成本高到低' },
];

// emoji -> 文件名；中文名 -> emoji（用于旧数据精确迁移）
const EMOJI_FILE = {};
const NAME_EMOJI = {};
ICON_CATS.forEach(c => c.items.forEach(([n, e, f]) => {
  EMOJI_FILE[e] = f;
  NAME_EMOJI[n] = e;
}));

let items = loadItems();
let pref = loadPref();          // {filter, sort, hideMoney}
let editingId = null;
let formCat = 'digital';
let formIcon = '📱';
let pickerCat = 'all';
let pickerQuery = '';

/* ---------- 图标工具 ---------- */
function emojiToFile(e) {
  return [...e].filter(ch => ch.codePointAt(0) !== 0xFE0F)
    .map(ch => ch.codePointAt(0).toString(16)).join('-');
}
function fileOf(e) {
  return EMOJI_FILE[e] || emojiToFile(e);
}
function emojiImg(e, cls) {
  const f = fileOf(e || FALLBACK_EMOJI);
  return `<img class="emoji-img ${cls || ''}" src="assets/emoji/${f}.svg"
    alt="" loading="lazy" draggable="false" />`;
}
function defaultIconOfCat(cat) {
  const c = ICON_CATS.find(x => x.id === cat);
  return c && c.items.length ? c.items[0][1] : FALLBACK_EMOJI;
}
function normalizeCat(cat) {
  if (ICON_CATS.some(c => c.id === cat)) return cat;
  if (cat === 'furniture') return 'life';   // 旧版家具并入生活
  return 'other';
}
function normalizeIcon(icon, cat, name) {
  if (name && NAME_EMOJI[name]) return NAME_EMOJI[name];   // 旧数据按中文名精确匹配
  if (icon && EMOJI_FILE[icon]) return icon;               // 新数据本身就是 emoji
  return defaultIconOfCat(cat);
}
function iconBelongsTo(emoji, catId) {
  const c = ICON_CATS.find(x => x.id === catId);
  return c ? c.items.some(([, e]) => e === emoji) : false;
}

/* ---------- 存储 ---------- */
function loadItems() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(arr)) return [];
    return arr.map(i => {
      const cat = normalizeCat(i.cat);
      return {
        id: i.id || 'it_' + Math.random().toString(36).slice(2, 10),
        name: i.name, price: Number(i.price) || 0, date: i.date,
        cat, icon: normalizeIcon(i.icon, cat, i.name),
      };
    });
  } catch (e) { return []; }
}
function saveItems() { localStorage.setItem(STORE_KEY, JSON.stringify(items)); }
function loadPref() {
  try {
    return Object.assign({ filter: 'all', sort: 'date_desc', hideMoney: false },
      JSON.parse(localStorage.getItem(PREF_KEY) || '{}'));
  } catch (e) { return { filter: 'all', sort: 'date_desc', hideMoney: false }; }
}
function savePref() { localStorage.setItem(PREF_KEY, JSON.stringify(pref)); }

/* ---------- 计算 ---------- */
function todayMidnight() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
function daysOwned(dateStr) {
  if (!dateStr) return 1;
  const [y, m, d] = dateStr.split('-').map(Number);
  const bought = new Date(y, m - 1, d);
  const diff = Math.round((todayMidnight() - bought) / 86400000);
  return Math.max(diff + 1, 1);   // 购买当天算 1 天
}
function dailyCost(item) { return item.price / daysOwned(item.date); }
function fmtMoney(n) {
  return '¥' + Number(n).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function maskMoney(str) { return pref.hideMoney ? '¥****' : str; }

/* ---------- 筛选 + 排序 ---------- */
function visibleItems() {
  let list = items.slice();
  if (pref.filter !== 'all') list = list.filter(i => i.cat === pref.filter);
  const d = (it) => daysOwned(it.date);
  const cmp = {
    date_desc:  (a, b) => b.date.localeCompare(a.date),
    date_asc:   (a, b) => a.date.localeCompare(b.date),
    price_desc: (a, b) => b.price - a.price,
    price_asc:  (a, b) => a.price - b.price,
    days_desc:  (a, b) => d(b) - d(a),
    daily_desc: (a, b) => dailyCost(b) - dailyCost(a),
  };
  list.sort(cmp[pref.sort] || cmp.date_desc);
  return list;
}

/* ---------- 渲染 ---------- */
function render() {
  const list = visibleItems();
  const totalAssets = items.reduce((s, i) => s + Number(i.price || 0), 0);
  const totalDaily = items.reduce((s, i) => s + dailyCost(i), 0);
  document.getElementById('total-count').textContent = items.length;
  document.getElementById('total-assets').textContent = maskMoney(fmtMoney(totalAssets));
  document.getElementById('total-daily').textContent =
    maskMoney(fmtMoney(totalDaily)) + (pref.hideMoney ? '' : '/天');

  document.getElementById('me-count').textContent = items.length;
  document.getElementById('me-assets').textContent = maskMoney(fmtMoney(totalAssets));
  document.getElementById('me-daily').textContent = maskMoney(fmtMoney(totalDaily));

  const wrap = document.getElementById('item-list');
  const empty = document.getElementById('empty-state');
  wrap.innerHTML = '';
  if (items.length === 0) {
    empty.hidden = false;
  } else {
    empty.hidden = true;
    list.forEach(it => wrap.appendChild(itemCard(it)));
  }
}

function itemCard(it) {
  const days = daysOwned(it.date);
  const daily = dailyCost(it);
  const card = document.createElement('div');
  card.className = 'item-card cat-' + it.cat;
  card.innerHTML = `
    <div class="item-actions">
      <button class="item-mini-btn" data-act="edit" title="编辑">
        <svg viewBox="0 0 24 24" class="mini-ico"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
      </button>
      <button class="item-mini-btn" data-act="del" title="删除">
        <svg viewBox="0 0 24 24" class="mini-ico"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
      </button>
    </div>
    <div class="item-ico">${emojiImg(it.icon)}</div>
    <div class="item-main">
      <div class="item-name">${escapeHtml(it.name)}</div>
      <div class="item-meta">
        <span class="price">${maskMoney(fmtMoney(it.price))}</span>
        <span>${maskMoney(fmtMoney(daily))}/天</span>
      </div>
    </div>
    <div class="item-days"><b>${days}</b><span>天</span></div>`;
  card.classList.add('has-actions');
  card.querySelector('[data-act="edit"]').onclick = () => openEdit(it.id);
  card.querySelector('[data-act="del"]').onclick = () => askDelete(it.id);
  return card;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- 添加 / 编辑 ---------- */
const editModal = document.getElementById('edit-modal');
function openEdit(id) {
  editingId = id || null;
  document.getElementById('edit-title').textContent = id ? '编辑物品' : '添加物品';
  const nameEl = document.getElementById('f-name');
  const priceEl = document.getElementById('f-price');
  const dateEl = document.getElementById('f-date');
  if (id) {
    const it = items.find(x => x.id === id);
    nameEl.value = it.name; priceEl.value = it.price; dateEl.value = it.date;
    formCat = it.cat; formIcon = it.icon;
  } else {
    nameEl.value = ''; priceEl.value = '';
    const t = new Date();
    dateEl.value = `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
    formCat = 'digital'; formIcon = '📱';
  }
  buildCatGrid(); updateTrigger();
  editModal.hidden = false;
}
function closeEdit() { editModal.hidden = true; editingId = null; }

function buildCatGrid() {
  const g = document.getElementById('cat-grid');
  g.innerHTML = '';
  CATS.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cat-opt' + (c.id === formCat ? ' sel' : '');
    b.textContent = c.name;
    b.onclick = () => {
      formCat = c.id;
      if (!iconBelongsTo(formIcon, c.id)) formIcon = defaultIconOfCat(c.id);
      buildCatGrid(); updateTrigger();
    };
    g.appendChild(b);
  });
}
function updateTrigger() {
  document.getElementById('ipt-ico').innerHTML = emojiImg(formIcon);
}

/* ---------- 图标选择弹层 ---------- */
const iconModal = document.getElementById('icon-modal');
function openIconPicker() {
  pickerCat = formCat;
  pickerQuery = '';
  document.getElementById('icon-search').value = '';
  renderIconTabs(); renderIconGrid();
  iconModal.hidden = false;
}
function renderIconTabs() {
  const g = document.getElementById('icon-cat-tabs');
  g.innerHTML = '';
  const tabs = [{ id: 'all', name: '全部' }, ...CATS];
  tabs.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ict-tab' + (c.id === pickerCat ? ' sel' : '');
    b.textContent = c.name;
    b.onclick = () => { pickerCat = c.id; renderIconTabs(); renderIconGrid(); };
    g.appendChild(b);
  });
}
// 扁平收集当前要展示的物品 {n,e,cat}
function collectPickerRows() {
  const q = pickerQuery.trim();
  const rows = [];
  ICON_CATS.forEach(c => c.items.forEach(([n, e]) => {
    if (q) {
      if (n.includes(q)) rows.push({ n, e, cat: c.id });
    } else if (pickerCat === 'all' || pickerCat === c.id) {
      rows.push({ n, e, cat: c.id });
    }
  }));
  return rows;
}
function renderIconGrid() {
  const g = document.getElementById('icon-pick-grid');
  const noRes = document.getElementById('icon-no-result');
  const rows = collectPickerRows();
  g.innerHTML = '';
  noRes.hidden = rows.length !== 0;
  rows.forEach(({ n, e, cat }) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pick-cell' + (e === formIcon ? ' sel' : '');
    b.innerHTML = `<span class="pick-ico">${emojiImg(e)}</span><span class="pick-name">${n}</span>`;
    b.onclick = () => {
      formIcon = e;
      formCat = cat;
      const nameEl = document.getElementById('f-name');
      if (!nameEl.value.trim()) nameEl.value = n;   // 自动带出名称
      buildCatGrid(); updateTrigger();
      iconModal.hidden = true;
    };
    g.appendChild(b);
  });
}

function saveEdit() {
  const name = document.getElementById('f-name').value.trim();
  const price = parseFloat(document.getElementById('f-price').value);
  const date = document.getElementById('f-date').value;
  if (!name) return toast('请填写物品名称');
  if (isNaN(price) || price < 0) return toast('请填写正确的价格');
  if (!date) return toast('请选择购买日期');

  if (editingId) {
    const it = items.find(x => x.id === editingId);
    Object.assign(it, { name, price, date, cat: formCat, icon: formIcon });
  } else {
    items.push({
      id: 'it_' + Date.now() + Math.random().toString(36).slice(2, 6),
      name, price, date, cat: formCat, icon: formIcon,
    });
  }
  saveItems(); closeEdit(); render();
  toast(editingId ? '已保存' : '已添加');
}

/* ---------- 删除 ---------- */
function askDelete(id) {
  const it = items.find(x => x.id === id);
  confirmBox('删除物品', `确定删除「${it.name}」吗？此操作不可恢复。`, () => {
    items = items.filter(x => x.id !== id);
    saveItems(); render(); toast('已删除');
  });
}

/* ---------- 筛选 / 排序弹窗 ---------- */
const filterModal = document.getElementById('filter-modal');
const sortModal = document.getElementById('sort-modal');

function openFilter() {
  const box = document.getElementById('filter-options');
  box.innerHTML = '';
  const opts = [{ id: 'all', name: '全部分类' }, ...CATS.map(c => ({ id: c.id, name: c.name }))];
  opts.forEach(o => {
    const row = document.createElement('div');
    row.className = 'option-row' + (pref.filter === o.id ? ' sel' : '');
    row.innerHTML = `<span>${o.name}</span><span class="tick">${pref.filter === o.id ? '✓' : ''}</span>`;
    row.onclick = () => { pref.filter = o.id; savePref(); render(); filterModal.hidden = true; };
    box.appendChild(row);
  });
  filterModal.hidden = false;
}
function openSort() {
  const box = document.getElementById('sort-options');
  box.innerHTML = '';
  SORTS.forEach(o => {
    const row = document.createElement('div');
    row.className = 'option-row' + (pref.sort === o.id ? ' sel' : '');
    row.innerHTML = `<span>${o.name}</span><span class="tick">${pref.sort === o.id ? '✓' : ''}</span>`;
    row.onclick = () => { pref.sort = o.id; savePref(); render(); sortModal.hidden = true; };
    box.appendChild(row);
  });
  sortModal.hidden = false;
}

/* ---------- 通用确认弹窗 ---------- */
const confirmModal = document.getElementById('confirm-modal');
let confirmCb = null;
function confirmBox(title, text, cb) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-text').textContent = text;
  confirmCb = cb;
  confirmModal.hidden = false;
}

/* ---------- 导出 / 导入 / 清空 ---------- */
function exportData() {
  const blob = new Blob([JSON.stringify({ app: 'guiwuben', items }, null, 2)],
    { type: 'application/json' });
  const a = document.createElement('a');
  const t = new Date();
  a.href = URL.createObjectURL(blob);
  a.download = `归物本备份-${t.getFullYear()}${String(t.getMonth()+1).padStart(2,'0')}${String(t.getDate()).padStart(2,'0')}.json`;
  a.click(); URL.revokeObjectURL(a.href);
  toast('已导出备份');
}
function importData(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      const arr = Array.isArray(data) ? data : data.items;
      if (!Array.isArray(arr)) throw new Error('格式不正确');
      const valid = arr.filter(i => i && i.name && typeof Number(i.price) === 'number');
      confirmBox('恢复备份', `备份中有 ${valid.length} 件物品，将覆盖当前数据，确定导入？`, () => {
        items = valid.map(i => {
          const cat = normalizeCat(i.cat);
          return {
            id: i.id || 'it_' + Math.random().toString(36).slice(2, 10),
            name: i.name, price: Number(i.price), date: i.date,
            cat, icon: normalizeIcon(i.icon, cat, i.name),
          };
        });
        saveItems(); render(); toast('导入成功');
      });
    } catch (e) { toast('文件格式不正确'); }
  };
  reader.readAsText(file);
}

/* ---------- Toast ---------- */
let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}

/* ---------- 事件绑定 ---------- */
document.getElementById('add-fab').onclick = () => openEdit(null);
document.getElementById('edit-close').onclick = closeEdit;
document.getElementById('edit-cancel').onclick = closeEdit;
document.getElementById('edit-save').onclick = saveEdit;
document.getElementById('icon-pick-trigger').onclick = openIconPicker;
document.getElementById('icon-modal-close').onclick = () => { iconModal.hidden = true; };
document.getElementById('icon-search').addEventListener('input', e => {
  pickerQuery = e.target.value;
  renderIconGrid();
});
document.getElementById('filter-btn').onclick = openFilter;
document.getElementById('sort-btn').onclick = openSort;
document.getElementById('filter-close').onclick = () => { filterModal.hidden = true; };
document.getElementById('sort-close').onclick = () => { sortModal.hidden = true; };
document.getElementById('filter-reset').onclick = () => {
  pref.filter = 'all'; savePref(); render(); filterModal.hidden = true;
};
document.getElementById('filter-confirm').onclick = () => { filterModal.hidden = true; };
document.getElementById('confirm-cancel').onclick = () => { confirmModal.hidden = true; confirmCb = null; };
document.getElementById('confirm-ok').onclick = () => {
  confirmModal.hidden = true;
  if (confirmCb) confirmCb();
  confirmCb = null;
};
document.getElementById('toggle-visibility').onclick = () => {
  pref.hideMoney = !pref.hideMoney; savePref(); render();
};
document.getElementById('refresh-btn').onclick = () => { items = loadItems(); render(); toast('已刷新'); };
document.getElementById('recalc-hint').onclick = () => { render(); toast('已重新计算'); };

document.getElementById('export-btn').onclick = exportData;
document.getElementById('import-btn').onclick = () => document.getElementById('import-file').click();
document.getElementById('import-file').onchange = (e) => {
  if (e.target.files[0]) importData(e.target.files[0]);
  e.target.value = '';
};
document.getElementById('clear-btn').onclick = () => {
  if (items.length === 0) return toast('当前没有物品');
  confirmBox('清空所有物品', `将删除全部 ${items.length} 件物品且不可恢复，确定继续？`, () => {
    items = []; saveItems(); render(); toast('已清空');
  });
};

/* 底部 Tab 切换 */
document.querySelectorAll('.tab-item').forEach(btn => {
  btn.onclick = () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-item').forEach(b => b.classList.toggle('active', b === btn));
    document.getElementById('view-items').hidden = tab !== 'items';
    document.getElementById('view-me').hidden = tab !== 'me';
    document.getElementById('page-title').textContent = tab === 'me' ? '我的' : '归物本';
  };
});

/* 点击遮罩关闭弹窗 */
[editModal, filterModal, sortModal, confirmModal].forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) m.hidden = true; });
});

/* 空状态 / 我的头像注入彩色图标 */
document.getElementById('empty-emoji').innerHTML = emojiImg(FALLBACK_EMOJI, 'empty-img');
const meAvatar = document.getElementById('me-avatar');
meAvatar.innerHTML = emojiImg('😊', 'avatar-img');
meAvatar.classList.add('has-svg');

render();
