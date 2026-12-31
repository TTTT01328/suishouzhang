(() => {
  "use strict";

  const STORE_KEY = "suishouzhang_v1";
  const SYNC_STORE_KEY = "suishouzhang_sync_v1";
  const SYNC_API_URL = "https://suishouzhang-api.pages.dev";
  const EPOCH_ISO = "1970-01-01T00:00:00.000Z";
  const categorySvg = (id) => `<svg class="cat-svg" viewBox="0 0 64 64" aria-hidden="true"><use href="#cat-${id}"></use></svg>`;
  const CATEGORIES = {
    expense: [
      { name: "餐饮", icon: categorySvg("food"), color: "#ef9a68", bg: "#fbe9dd" },
      { name: "交通", icon: categorySvg("traffic"), color: "#6da6c2", bg: "#e3f0f6" },
      { name: "购物", icon: categorySvg("shopping"), color: "#9d88c3", bg: "#eee9f7" },
      { name: "居住", icon: categorySvg("home"), color: "#d4a652", bg: "#f7edd8" },
      { name: "娱乐", icon: categorySvg("fun"), color: "#df7580", bg: "#f9e4e7" },
      { name: "医疗", icon: categorySvg("medical"), color: "#5fae91", bg: "#e1f1ea" },
      { name: "学习", icon: categorySvg("study"), color: "#6980b9", bg: "#e5e9f4" },
      { name: "通讯", icon: categorySvg("phone"), color: "#52a9a5", bg: "#def1ef" },
      { name: "人情", icon: categorySvg("gift"), color: "#e58496", bg: "#f9e5ea" },
      { name: "其他", icon: categorySvg("other"), color: "#96a09b", bg: "#ebeeec" }
    ],
    income: [
      { name: "工资", icon: categorySvg("salary"), color: "#4b9d78", bg: "#dff0e7" },
      { name: "退款", icon: categorySvg("refund"), color: "#6da6c2", bg: "#e3f0f6" },
      { name: "兼职", icon: categorySvg("parttime"), color: "#9d88c3", bg: "#eee9f7" },
      { name: "理财", icon: categorySvg("finance"), color: "#d4a652", bg: "#f7edd8" },
      { name: "红包", icon: categorySvg("redpacket"), color: "#df7580", bg: "#f9e4e7" },
      { name: "其他", icon: categorySvg("other"), color: "#96a09b", bg: "#ebeeec" }
    ]
  };

  const CATEGORY_MAP = {};
  Object.values(CATEGORIES).flat().forEach((item) => { CATEGORY_MAP[item.name] = item; });

  const CATEGORY_RULES = [
    { type: "income", category: "退款", words: ["退款", "退回", "退货款"] },
    { type: "income", category: "工资", words: ["工资", "薪资", "薪酬", "发薪"] },
    { type: "income", category: "红包", words: ["微信红包", "领取红包", "拼手气红包"] },
    { type: "income", category: "兼职", words: ["兼职", "稿费", "佣金", "劳务费"] },
    { type: "income", category: "理财", words: ["利息", "收益", "分红", "基金赎回"] },
    { category: "餐饮", words: ["瑞幸", "星巴克", "库迪", "幸运咖", "咖啡", "奶茶", "蜜雪", "喜茶", "霸王茶姬", "茶百道", "餐", "饭", "面馆", "火锅", "烧烤", "小吃", "外卖", "美团外卖", "饿了么", "麦当劳", "肯德基", "汉堡", "烘焙", "面包", "蛋糕", "食堂"] },
    { category: "交通", words: ["地铁", "公交", "滴滴", "高德打车", "出租车", "打车", "铁路", "12306", "火车", "机票", "航空", "加油", "充电", "安悦充电", "中国石化", "中国石油", "停车", "ETC", "高速", "单车", "哈啰"] },
    { category: "购物", words: ["淘宝", "天猫", "京东", "拼多多", "唯品会", "超市", "便利店", "盒马", "永辉", "山姆", "沃尔玛", "全家", "罗森", "7-ELEVEN", "商场", "百货", "名创优品", "优衣库", "服饰", "眼镜"] },
    { category: "居住", words: ["房租", "租金", "水费", "电费", "燃气", "物业", "宽带", "家政", "保洁", "维修", "家具", "家居"] },
    { category: "娱乐", words: ["电影", "影城", "影院", "游戏", "KTV", "会员", "网易云", "QQ音乐", "腾讯视频", "爱奇艺", "优酷", "哔哩哔哩", "演出", "门票", "景点", "旅游", "剧本杀"] },
    { category: "医疗", words: ["医院", "药店", "药房", "诊所", "体检", "挂号", "医保", "口腔", "牙科"] },
    { category: "学习", words: ["书店", "图书", "课程", "教育", "培训", "考试", "学费", "得到", "知识付费", "文具"] },
    { category: "通讯", words: ["话费", "流量", "中国移动", "中国联通", "中国电信", "宽带费"] },
    { category: "人情", words: ["红包", "礼金", "礼物", "份子钱", "转账给"] }
  ];

  const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';

  const state = {
    transactions: [],
    deletions: [],
    settings: { monthlyBudget: 0, cycleStartDay: 1, updatedAt: EPOCH_ISO },
    sync: { token: "", lastSyncAt: null, lastError: null, syncing: false, timer: null, account: null, invite: null },
    selectedMonth: startOfMonth(new Date()),
    currentView: "home",
    ledgerFilter: "all",
    ledgerSearch: "",
    formType: "expense",
    modalFromPreview: false,
    pendingOcr: null,
    billImport: null,
    swipeGesture: null,
    suppressClickUntil: 0,
    imageObjectUrl: null,
    ocrWorker: null
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1, 12, 0, 0, 0);
  }

  function periodStartForAnchor(anchor, startDay = state.settings.cycleStartDay) {
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    return new Date(year, month, Math.min(Math.max(Number(startDay) || 1, 1), lastDay), 12, 0, 0, 0);
  }

  function billingPeriod(anchor = state.selectedMonth) {
    const start = periodStartForAnchor(anchor);
    const nextAnchor = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1, 12, 0, 0, 0);
    const endExclusive = periodStartForAnchor(nextAnchor);
    return { start, endExclusive };
  }

  function currentPeriodAnchor(date = new Date(), startDay = state.settings.cycleStartDay) {
    const day = Math.max(1, Math.min(31, Number(startDay) || 1));
    if (day === 1) return startOfMonth(date);
    const currentMonthStart = periodStartForAnchor(date, day);
    return date >= currentMonthStart
      ? startOfMonth(date)
      : new Date(date.getFullYear(), date.getMonth() - 1, 1, 12, 0, 0, 0);
  }

  function periodLabel(anchor = state.selectedMonth) {
    if (Number(state.settings.cycleStartDay) === 1) {
      return `${anchor.getFullYear()}年${anchor.getMonth() + 1}月`;
    }
    const { start, endExclusive } = billingPeriod(anchor);
    const end = new Date(endExclusive.getTime() - 86400000);
    return `${start.getMonth() + 1}月${start.getDate()}日–${end.getMonth() + 1}月${end.getDate()}日`;
  }

  function transactionsForPeriod(anchor = state.selectedMonth) {
    const { start, endExclusive } = billingPeriod(anchor);
    return state.transactions.filter((tx) => {
      const time = toDate(tx.occurredAt).getTime();
      return time >= start.getTime() && time < endExclusive.getTime();
    });
  }

  function budgetMetricsForAnchor(anchor = state.selectedMonth, now = new Date()) {
    const period = billingPeriod(anchor);
    const list = transactionsForPeriod(anchor);
    const total = totals(list);
    const budget = Number(state.settings.monthlyBudget) || 0;
    const remaining = Math.round((budget - total.expense) * 100) / 100;
    const startMidnight = new Date(period.start.getFullYear(), period.start.getMonth(), period.start.getDate());
    const endMidnight = new Date(period.endExclusive.getFullYear(), period.endExclusive.getMonth(), period.endExclusive.getDate());
    const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const totalDays = Math.max(1, Math.round((endMidnight - startMidnight) / 86400000));
    const isCurrent = nowMidnight >= startMidnight && nowMidnight < endMidnight;
    const isFuture = nowMidnight < startMidnight;
    const remainingDays = isCurrent ? Math.max(1, Math.floor((endMidnight - nowMidnight) / 86400000)) : isFuture ? totalDays : 0;
    let dailyAvailable = null;
    let futureDailyAvailable = null;
    let todaySpent = 0;
    let todayAllowance = null;
    let todayOverspent = false;
    let todaySpendPercent = 0;
    if (isCurrent) {
      const todayKey = dateKey(now);
      todaySpent = list
        .filter((tx) => tx.type === "expense" && dateKey(tx.occurredAt) === todayKey)
        .reduce((sum, tx) => sum + tx.amount, 0);
      todaySpent = Math.round(todaySpent * 100) / 100;
      if (budget > 0) {
        todayAllowance = Math.max(0, remaining + todaySpent) / Math.max(1, remainingDays);
        dailyAvailable = Math.max(0, todayAllowance - todaySpent);
        todayOverspent = remaining < 0 || todaySpent > todayAllowance + 0.005;
        todaySpendPercent = todayAllowance > 0 ? todaySpent / todayAllowance * 100 : todayOverspent ? 100 : 0;
        if (remainingDays > 1) futureDailyAvailable = Math.max(0, remaining - dailyAvailable) / (remainingDays - 1);
        else futureDailyAvailable = dailyAvailable;
      }
    } else if (isFuture && budget > 0) {
      dailyAvailable = Math.max(0, remaining) / Math.max(1, totalDays);
      futureDailyAvailable = dailyAvailable;
    }
    return {
      period, list, total, budget, remaining, remainingDays, totalDays, isCurrent, isFuture,
      spentPercent: budget > 0 ? Math.round((total.expense / budget) * 100) : 0,
      remainingPercent: budget > 0 ? Math.max(0, Math.min(100, Math.round((remaining / budget) * 100))) : 0,
      dailyAvailable, futureDailyAvailable, todaySpent, todayAllowance, todayOverspent, todaySpendPercent
    };
  }

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function toDate(value) {
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? new Date() : date;
  }

  function toDatetimeLocal(date) {
    const d = toDate(date);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function dateKey(date) {
    const d = toDate(date);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
    return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function money(value, digits = 2) {
    const number = Number(value) || 0;
    return `¥${number.toLocaleString("zh-CN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  }

  function moneyCompact(value) {
    const number = Number(value) || 0;
    if (Math.abs(number) >= 10000) return `¥${(number / 10000).toFixed(number >= 100000 ? 0 : 1)}万`;
    if (Math.abs(number) >= 1000) return `¥${Math.round(number).toLocaleString("zh-CN")}`;
    return `¥${Math.round(number)}`;
  }

  function normalizeForSearch(value) {
    return String(value || "").trim().toLowerCase().replace(/\s+/g, "");
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        state.transactions = data;
      } else {
        state.transactions = Array.isArray(data.transactions) ? data.transactions : [];
        state.deletions = Array.isArray(data.deletions) ? data.deletions.filter((item) => item && item.id) : [];
        const settingsUpdatedAt = Number.isNaN(new Date(data.settings?.updatedAt).getTime()) ? EPOCH_ISO : new Date(data.settings.updatedAt).toISOString();
        state.settings = {
          monthlyBudget: Number(data.settings?.monthlyBudget) || 0,
          cycleStartDay: Math.max(1, Math.min(31, Number(data.settings?.cycleStartDay) || 1)),
          updatedAt: settingsUpdatedAt
        };
      }
      state.transactions = state.transactions
        .filter((tx) => tx && Number(tx.amount) > 0 && tx.merchant)
        .map(normalizeTransaction);
    } catch (error) {
      console.warn("读取账本失败", error);
    }
  }

  function loadSyncConfig() {
    try {
      const data = JSON.parse(localStorage.getItem(SYNC_STORE_KEY) || "{}");
      state.sync.token = typeof data.token === "string" ? data.token : "";
      state.sync.lastSyncAt = data.lastSyncAt || null;
      state.sync.account = data.account && typeof data.account === "object" ? data.account : null;
    } catch (error) {
      console.warn("读取同步配置失败", error);
    }
  }

  function saveSyncConfig() {
    try {
      localStorage.setItem(SYNC_STORE_KEY, JSON.stringify({
        token: state.sync.token,
        lastSyncAt: state.sync.lastSyncAt,
        account: state.sync.account
      }));
    } catch (error) {
      console.warn("保存同步配置失败", error);
    }
  }

  function normalizeTransaction(tx) {
    const type = tx.type === "income" ? "income" : "expense";
    const fallbackCategory = type === "income" ? "其他" : "其他";
    const category = CATEGORY_MAP[tx.category] ? tx.category : fallbackCategory;
    return {
      id: tx.id || uid(),
      type,
      amount: Math.round((Number(tx.amount) || 0) * 100) / 100,
      merchant: String(tx.merchant || "未命名").slice(0, 60),
      category,
      account: String(tx.account || "其他"),
      occurredAt: toDate(tx.occurredAt).toISOString(),
      note: String(tx.note || "").slice(0, 200),
      source: ["manual", "ocr", "shortcut", "import"].includes(tx.source) ? tx.source : "manual",
      createdAt: tx.createdAt || new Date().toISOString(),
      updatedAt: tx.updatedAt || null
    };
  }

  function saveData() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        version: 2,
        updatedAt: new Date().toISOString(),
        transactions: state.transactions,
        deletions: state.deletions,
        settings: state.settings
      }));
      return true;
    } catch (error) {
      console.error(error);
      toast("保存失败：浏览器存储空间不足或被禁用");
      return false;
    }
  }

  function selectedTransactions() {
    return transactionsForPeriod(state.selectedMonth);
  }

  function totals(list) {
    let expense = 0;
    let income = 0;
    list.forEach((tx) => {
      if (tx.type === "income") income += tx.amount;
      else expense += tx.amount;
    });
    return {
      expense: Math.round(expense * 100) / 100,
      income: Math.round(income * 100) / 100,
      balance: Math.round((income - expense) * 100) / 100
    };
  }

  function renderSyncSettings() {
    const input = $("#syncTokenInput");
    const badge = $("#syncStatusBadge");
    const status = $("#syncStatusText");
    const syncNow = $("#syncNowBtn");
    const disconnect = $("#disconnectSyncBtn");
    if (!input || !badge || !status) return;
    if (document.activeElement !== input) input.value = state.sync.token;
    const connected = Boolean(state.sync.token);
    badge.className = "sync-status";
    if (state.sync.syncing) {
      badge.classList.add("syncing");
      status.textContent = "正在与云端同步…";
    } else if (state.sync.lastError) {
      badge.classList.add("error");
      status.textContent = state.sync.lastError;
    } else if (connected && state.sync.lastSyncAt) {
      badge.classList.add("connected");
      const date = toDate(state.sync.lastSyncAt);
      const accountLabel = state.sync.account?.name ? `${state.sync.account.name} · ` : "";
      status.textContent = `${accountLabel}已同步 · ${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    } else if (connected) {
      badge.classList.add("connected");
      status.textContent = "已连接，等待首次同步";
    } else {
      status.textContent = "尚未连接云端";
    }
    const saveButton = $("#saveSyncBtn");
    saveButton.disabled = state.sync.syncing;
    saveButton.textContent = state.sync.syncing ? "正在连接…" : connected && state.sync.lastSyncAt ? "更新并同步" : "连接并同步";
    syncNow.disabled = !connected || state.sync.syncing;
    disconnect.disabled = !connected || state.sync.syncing;
    syncNow.textContent = state.sync.syncing ? "同步中…" : "立即同步";
    $("#accountAdminArea").classList.toggle("hidden", !(connected && state.sync.account?.isAdmin));
  }

  function scheduleCloudSync(delay = 550) {
    if (!state.sync.token) return;
    if (state.sync.timer) clearTimeout(state.sync.timer);
    state.sync.timer = setTimeout(() => {
      state.sync.timer = null;
      syncWithCloud({ silent: true });
    }, delay);
  }

  async function syncWithCloud(options = {}) {
    const silent = options.silent !== false;
    if (!state.sync.token) {
      if (!silent) toast("请先输入并保存同步密钥");
      return false;
    }
    if (state.sync.syncing) return false;
    state.sync.syncing = true;
    state.sync.lastError = null;
    renderSyncSettings();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(`${SYNC_API_URL}/api/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Sync-Token": state.sync.token
        },
        body: JSON.stringify({
          transactions: state.transactions,
          deletions: state.deletions,
          settings: state.settings
        }),
        signal: controller.signal
      });
      clearTimeout(timeout);
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `同步失败（${response.status}）`);
      const deletions = Array.isArray(data.deletions) ? data.deletions.filter((item) => item && item.id) : [];
      const deletedIds = new Set(deletions.map((item) => item.id));
      state.deletions = deletions;
      state.transactions = (Array.isArray(data.transactions) ? data.transactions : [])
        .map(normalizeTransaction)
        .filter((tx) => !deletedIds.has(tx.id));
      const serverSettings = data.settings || {};
      const settingsUpdatedAt = Number.isNaN(new Date(serverSettings.updatedAt).getTime()) ? EPOCH_ISO : new Date(serverSettings.updatedAt).toISOString();
      const previousCycleStart = Number(state.settings.cycleStartDay) || 1;
      state.settings = {
        monthlyBudget: Number(serverSettings.monthlyBudget) || 0,
        cycleStartDay: Math.max(1, Math.min(31, Number(serverSettings.cycleStartDay) || 1)),
        updatedAt: settingsUpdatedAt
      };
      if (previousCycleStart !== state.settings.cycleStartDay) state.selectedMonth = currentPeriodAnchor();
      state.sync.account = data.account && typeof data.account === "object" ? data.account : null;
      state.sync.lastSyncAt = data.syncedAt || new Date().toISOString();
      state.sync.lastError = null;
      saveSyncConfig();
      saveData();
      renderAll();
      if (!silent) toast(`云同步完成 · ${state.transactions.length} 笔`);
      return true;
    } catch (error) {
      console.warn("云同步失败", error);
      state.sync.lastError = window.navigator.onLine === false
        ? "当前离线，联网后会自动重试"
        : error?.name === "AbortError"
          ? "连接超时，请检查网络后重试"
          : "同步失败，请检查网络或同步密钥";
      renderSyncSettings();
      if (!silent) toast(state.sync.lastError);
      return false;
    } finally {
      state.sync.syncing = false;
      renderSyncSettings();
    }
  }

  function markDeleted(id) {
    const deletedAt = new Date().toISOString();
    const index = state.deletions.findIndex((item) => item.id === id);
    if (index >= 0) state.deletions.splice(index, 1, { id, deletedAt });
    else state.deletions.push({ id, deletedAt });
  }

  async function adminApi(path, options = {}) {
    if (!state.sync.token || !state.sync.account?.isAdmin) throw new Error("需要管理员权限");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const headers = { "X-Sync-Token": state.sync.token };
      if (options.body) headers["Content-Type"] = "application/json";
      const response = await fetch(`${SYNC_API_URL}${path}`, {
        method: options.method || "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error || `请求失败（${response.status}）`);
      return data;
    } finally {
      clearTimeout(timeout);
    }
  }

  function showAccountInvite(name, token) {
    state.sync.invite = { name, token };
    $("#newAccountTokenTitle").textContent = `${name} 的同步密钥`;
    $("#newAccountTokenValue").textContent = token;
    $("#newAccountTokenBox").classList.remove("hidden");
    $("#newAccountTokenBox").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderAccountList(accounts) {
    $("#accountCountLabel").textContent = `${accounts.length} 个账号`;
    $("#accountList").innerHTML = accounts.map((account) => {
      const initial = (account.name || "账").trim().charAt(0).toUpperCase() || "账";
      const stateLabel = account.enabled ? "启用" : "已停用";
      let actions = '<span class="account-self">管理员</span>';
      if (account.id !== "owner") {
        actions = `
          <button class="account-action" type="button" data-account-action="rotate" data-account-id="${escapeHtml(account.id)}" data-account-name="${escapeHtml(account.name)}">重置密钥</button>
          <button class="account-action" type="button" data-account-action="${account.enabled ? "disable" : "enable"}" data-account-id="${escapeHtml(account.id)}" data-account-name="${escapeHtml(account.name)}">${account.enabled ? "停用" : "启用"}</button>
          <button class="account-action danger" type="button" data-account-action="delete" data-account-id="${escapeHtml(account.id)}" data-account-name="${escapeHtml(account.name)}">删除</button>`;
      }
      return `
        <div class="account-item">
          <span class="account-avatar">${escapeHtml(initial)}</span>
          <div class="account-meta">
            <strong>${escapeHtml(account.name)}${account.isAdmin ? " · 管理员" : ""}</strong>
            <span><i class="account-state ${account.enabled ? "" : "disabled"}"></i>${stateLabel} · ${account.transactionCount || 0} 笔记录</span>
          </div>
          <div class="account-actions">${actions}</div>
        </div>`;
    }).join("");
  }

  async function loadAdminAccounts() {
    const list = $("#accountList");
    list.innerHTML = '<div class="list-empty">正在加载账号…</div>';
    try {
      const data = await adminApi("/api/admin/accounts");
      renderAccountList(data.accounts || []);
    } catch (error) {
      console.warn("加载账号失败", error);
      list.innerHTML = `<div class="list-empty">${escapeHtml(error.message || "加载失败")}</div>`;
      toast(error.message || "加载账号失败");
    }
  }

  function openAccountManager() {
    state.sync.invite = null;
    $("#newAccountTokenBox").classList.add("hidden");
    $("#createAccountForm").reset();
    openModal("#accountModal");
    loadAdminAccounts();
  }

  async function handleAccountAction(button) {
    const id = button.dataset.accountId;
    const action = button.dataset.accountAction;
    const name = button.dataset.accountName || "朋友";
    if (!id || !action) return;
    const messages = {
      rotate: `重置“${name}”的同步密钥？旧密钥会立即失效，朋友需要用新密钥重新连接。`,
      disable: `停用“${name}”？该账号的同步密钥会立即失效，数据仍会保留。`,
      enable: `重新启用“${name}”？`,
      delete: `永久删除“${name}”及其全部账目？此操作无法撤销。`
    };
    if (!window.confirm(messages[action] || "确定继续吗？")) return;
    button.disabled = true;
    try {
      const data = await adminApi(`/api/admin/accounts/${encodeURIComponent(id)}/${action}`, { method: "POST", body: {} });
      if (data.token) showAccountInvite(name, data.token);
      toast(action === "rotate" ? "新密钥已生成，请立即保存" : action === "delete" ? "账号已永久删除" : action === "disable" ? "账号已停用" : "账号已启用");
      await loadAdminAccounts();
    } catch (error) {
      console.warn("账号操作失败", error);
      toast(error.message || "账号操作失败");
    } finally {
      button.disabled = false;
    }
  }

  const USD_TO_CNY_APPROX = 7.2;

  function formatUsd(value) {
    const number = Number(value) || 0;
    if (number === 0) return "$0.0000";
    if (Math.abs(number) < 0.01) return `$${number.toFixed(6)}`;
    return `$${number.toFixed(4)}`;
  }

  function formatApproxCny(usd) {
    const cny = (Number(usd) || 0) * USD_TO_CNY_APPROX;
    if (cny === 0) return "¥0.0000";
    if (cny < 0.01) return `¥${cny.toFixed(4)}`;
    return `¥${cny.toFixed(2)}`;
  }

  function renderUsageDashboard(usage, accounts) {
    const accountNames = new Map((accounts || []).map((account) => [account.id, account.name]));
    const cloudflare = usage.cloudflare;
    const cf = cloudflare.currentQuotaWindow;
    const deepseek = usage.deepseek.today;
    const deepseekMonth = usage.deepseek.month;
    const trackedNeurons = Number(cf.neurons) || 0;
    const trackedRemaining = cloudflare.quotaBlocked ? 0 : Math.max(0, 10000 - trackedNeurons);
    const trackedPercent = cloudflare.quotaBlocked ? 100 : Math.min(100, trackedNeurons / 10000 * 100);
    const billableNeurons = Math.max(0, trackedNeurons - 10000);
    const cfOverageCost = billableNeurons / 1000 * 0.011;
    const recent = usage.recent || [];
    const banner = cloudflare.quotaBlocked
      ? `<div class="usage-banner blocked"><i></i><span>Cloudflare Workers AI 今日额度已耗尽，识图请求会直接切换到 DeepSeek，直到 ${new Date(cloudflare.quotaUntil).toLocaleString("zh-CN")}。</span></div>`
      : `<div class="usage-banner"><i></i><span>当前优先使用 Cloudflare Workers AI；额度耗尽后会自动切换到 DeepSeek。</span></div>`;
    const eventsHtml = recent.length ? recent.map((event) => {
      const accountName = accountNames.get(event.accountId) || "已删除账号/系统";
      const providerName = event.provider === "cloudflare" ? "Cloudflare Workers AI" : event.provider === "deepseek" ? "DeepSeek" : event.provider;
      const ok = event.status === "success";
      const detail = event.provider === "deepseek"
        ? `${event.promptTokens + event.completionTokens} tokens · ${event.latencyMs}ms · ${event.pricingPeriod === "peak" ? "高峰" : "空闲"}`
        : `${Number(event.neurons).toFixed(1)} Neurons · ${event.promptTokens + event.completionTokens} tokens · ${event.latencyMs}ms`;
      return `
        <div class="usage-event">
          <div class="usage-event-main"><strong>${escapeHtml(providerName)} · ${escapeHtml(accountName)}</strong><span>${new Date(event.createdAt).toLocaleString("zh-CN")} · ${escapeHtml(detail)}</span></div>
          <div class="usage-event-cost">${formatUsd(event.costUsd)}<br><span>${formatApproxCny(event.costUsd)}</span></div>
          <span class="usage-event-status ${ok ? "" : "error"}">${ok ? escapeHtml(event.model || "成功") : escapeHtml(event.errorCode || event.status)}</span>
        </div>`;
    }).join("") : '<div class="usage-empty">新的 AI 请求产生后会显示在这里</div>';

    $("#usageBody").innerHTML = `
      ${banner}
      <div class="usage-provider-grid">
        <section class="usage-provider-card">
          <div class="usage-provider-head"><div><h3>Cloudflare Workers AI</h3><span>@cf/qwen/qwen3.8-27b</span></div><span class="usage-provider-tag ${cloudflare.quotaBlocked ? "danger" : ""}">${cloudflare.quotaBlocked ? "额度耗尽" : "优先使用"}</span></div>
          <div class="usage-stat-grid">
            <div class="usage-stat"><span>本配额窗口请求</span><strong>${cf.requests} 次</strong></div>
            <div class="usage-stat"><span>已追踪 Neurons</span><strong>${trackedNeurons.toFixed(1)}</strong></div>
            <div class="usage-stat"><span>输入 / 输出 tokens</span><strong>${cf.promptTokens} / ${cf.completionTokens}</strong></div>
            <div class="usage-stat"><span>估算超额费用</span><strong>${formatUsd(cfOverageCost)}</strong></div>
          </div>
          <div class="usage-quota-track"><i class="${cloudflare.quotaBlocked ? "exhausted" : ""}" style="width:${trackedPercent}%"></i></div>
          <div class="usage-quota-copy"><span>${cloudflare.quotaBlocked ? "免费额度已耗尽" : `追踪剩余 ${trackedRemaining.toFixed(0)} Neurons`}</span><span>每日免费 10,000</span></div>
        </section>
        <section class="usage-provider-card">
          <div class="usage-provider-head"><div><h3>DeepSeek</h3><span>${escapeHtml(recent.find((event) => event.provider === "deepseek")?.model || "deepseek-flash")}</span></div><span class="usage-provider-tag external">备用 AI</span></div>
          <div class="usage-stat-grid">
            <div class="usage-stat"><span>今日请求</span><strong>${deepseek.requests} 次</strong></div>
            <div class="usage-stat"><span>今日 tokens</span><strong>${deepseek.totalTokens}</strong></div>
            <div class="usage-stat"><span>今日费用</span><strong>${formatUsd(deepseek.costUsd)}</strong></div>
            <div class="usage-stat"><span>本月费用</span><strong>${formatUsd(deepseekMonth.costUsd)}</strong></div>
          </div>
          <div class="usage-quota-copy" style="margin-top:11px"><span>今日约 ${formatApproxCny(deepseek.costUsd)}</span><span>平均 ${deepseek.averageLatencyMs}ms</span></div>
        </section>
      </div>
      <div class="usage-note">费用为估算值：Cloudflare 按 Workers Paid 超额价 $0.011 / 1,000 Neurons 计算；DeepSeek 按官方 deepseek-flash 峰谷 token 单价计算，尚未单独排除中国法定节假日。页面从 2.5.0 部署后开始记录新请求，之前的历史调用无法补录。</div>
      <div class="usage-recent-heading"><strong>最近请求</strong><span>${recent.length} 条记录</span></div>
      <div class="usage-recent-list">${eventsHtml}</div>`;
  }

  async function loadUsageDashboard() {
    const body = $("#usageBody");
    body.innerHTML = '<div class="usage-empty">正在读取用量与费用…</div>';
    try {
      const [usage, accounts] = await Promise.all([
        adminApi("/api/admin/usage"),
        adminApi("/api/admin/accounts")
      ]);
      renderUsageDashboard(usage, accounts.accounts || []);
    } catch (error) {
      console.warn("加载 AI 用量失败", error);
      body.innerHTML = `<div class="usage-banner blocked"><i></i><span>${escapeHtml(error.message || "无法读取用量信息")}</span></div>`;
      toast(error.message || "无法读取用量信息");
    }
  }

  function openUsageDashboard() {
    openModal("#usageModal");
    loadUsageDashboard();
  }

  function categoryTotals(list, type = "expense") {
    const totalsMap = {};
    list.filter((tx) => tx.type === type).forEach((tx) => {
      totalsMap[tx.category] = (totalsMap[tx.category] || 0) + tx.amount;
    });
    return Object.entries(totalsMap)
      .map(([name, amount]) => ({ ...(CATEGORY_MAP[name] || CATEGORY_MAP["其他"]), name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }

  function renderAll() {
    renderHeader();
    renderHome();
    renderBudgetManagement();
    renderLedger();
    renderStats();
    renderSettings();
  }

  function renderHeader() {
    $("#monthLabel").textContent = periodLabel();
    $("#storageHint").textContent = state.sync.token
      ? `云同步已连接 · ${state.transactions.length} 笔`
      : `只保存在这台设备 · ${state.transactions.length} 笔`;
  }

  function renderHome() {
    const list = selectedTransactions();
    const total = totals(list);
    const budget = Number(state.settings.monthlyBudget) || 0;
    $("#monthExpense").textContent = money(total.expense);
    $("#monthIncome").textContent = money(total.income);
    $("#monthBalance").textContent = money(total.balance);
    $("#monthCount").textContent = `${list.length} 笔`;

    if (budget > 0) {
      const remaining = budget - total.expense;
      const used = budget > 0 ? Math.round((total.expense / budget) * 100) : 0;
      $("#budgetStatus").textContent = remaining >= 0 ? `预算还剩 ${money(remaining)}` : `已超支 ${money(Math.abs(remaining))}`;
      $("#budgetPercent").textContent = `已用 ${used}%`;
      const progress = $("#budgetProgress");
      progress.style.width = `${Math.min(100, Math.max(total.expense > 0 ? 2 : 0, used))}%`;
      progress.classList.toggle("over", used > 100);
    } else {
      $("#budgetStatus").textContent = "还没有设置月预算";
      $("#budgetPercent").textContent = "去设置";
      $("#budgetProgress").style.width = "0%";
      $("#budgetProgress").classList.remove("over");
    }

    renderTodayAvailable();
    renderCategoryOverview(list);
    renderHomeDetails(list);
  }

  function renderTodayAvailable() {
    const metrics = budgetMetricsForAnchor(currentPeriodAnchor());
    const button = $("#todayAvailableBtn");
    const amount = $("#todayAvailableAmount");
    const detail = $("#todayAvailableDetail");
    const ringValue = $("#todayRingValue");
    const ringLabel = $("#todayRingLabel");
    if (!button || !amount) return;
    const progress = Math.max(0, Math.min(100, metrics.todaySpendPercent || 0));
    button.classList.toggle("overspent", metrics.todayOverspent);
    button.classList.toggle("near-limit", !metrics.todayOverspent && metrics.budget > 0 && progress >= 85);
    ringValue.style.strokeDashoffset = String(100 - progress);
    if (!metrics.budget) {
      amount.textContent = "设置预算";
      detail.textContent = "点击配置账期预算";
      ringLabel.textContent = "未设";
      button.title = "点击进入预算管理";
    } else if (metrics.todayOverspent) {
      amount.textContent = "¥0.00";
      const over = Math.max(0, metrics.todaySpent - (metrics.todayAllowance || 0));
      detail.textContent = over > 0 ? `今日已花 ${money(metrics.todaySpent)} · 超出 ${money(over)}` : `本期预算已超支 ${money(Math.abs(metrics.remaining))}`;
      ringLabel.textContent = "超支";
      button.title = `今日已花 ${money(metrics.todaySpent)}，日额度 ${money(metrics.todayAllowance || 0)}`;
    } else {
      amount.textContent = money(metrics.dailyAvailable || 0);
      detail.textContent = `日额度 ${money(metrics.todayAllowance || 0)} · 已花 ${money(metrics.todaySpent)}`;
      ringLabel.textContent = `${Math.round(progress)}%`;
      button.title = `今日日额度 ${money(metrics.todayAllowance || 0)} - 今日已花 ${money(metrics.todaySpent)} = ${money(metrics.dailyAvailable || 0)}`;
    }
  }

  function renderInsight(list, total) {
    const panel = $("#insightPanel");
    const budget = Number(state.settings.monthlyBudget) || 0;
    const categories = categoryTotals(list, "expense");
    let icon = "✦";
    let title = "从第一笔开始";
    let text = "记下几笔后，这里会告诉你主要花销和消费节奏。";
    if (budget > 0 && total.expense > budget) {
      icon = "!";
      title = `本月已超出预算 ${money(total.expense - budget)}`;
      text = "可以看看非必要支出，后面的记录会继续计入本月预算。";
    } else if (categories.length) {
      const top = categories[0];
      const percent = total.expense > 0 ? Math.round((top.amount / total.expense) * 100) : 0;
      const largest = list.filter((tx) => tx.type === "expense").sort((a, b) => b.amount - a.amount)[0];
      icon = "↗";
      title = `${top.name}占本月支出的 ${percent}%`;
      text = largest ? `最大的一笔是 ${largest.merchant} ${money(largest.amount)}，本月共记录 ${list.length} 笔。` : "继续保持记录，月底就能看见完整趋势。";
    }
    panel.innerHTML = `<span class="insight-icon">${icon}</span><div class="insight-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(text)}</span></div>`;
  }

  function renderCategoryOverview(list) {
    const container = $("#categoryOverview");
    const categories = categoryTotals(list, "expense");
    if (!categories.length) {
      container.innerHTML = '<div class="category-empty" style="grid-column:1/-1">本月还没有支出记录</div>';
      return;
    }

    const grouped = categories.slice(0, 5);
    if (categories.length > 5) {
      const rest = categories.slice(5).reduce((sum, item) => sum + item.amount, 0);
      grouped.push({ ...CATEGORY_MAP["其他"], name: "其他", amount: rest });
    }
    const total = grouped.reduce((sum, item) => sum + item.amount, 0);
    let cursor = 0;
    const stops = grouped.map((item, index) => {
      const start = cursor;
      cursor += (item.amount / total) * 100;
      return `${item.color} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
    });
    const legend = grouped.slice(0, 4).map((item) => `
      <div class="legend-row">
        <span class="legend-avatar" style="background:${item.bg}">${item.icon}</span>
        <span class="legend-label">${escapeHtml(item.name)} · ${Math.round((item.amount / total) * 100)}%</span>
        <strong>${money(item.amount)}</strong>
      </div>`).join("");

    container.innerHTML = `
      <div class="donut-wrap">
        <div class="donut" style="background:conic-gradient(${stops.join(",")})"></div>
        <div class="donut-center"><strong>${moneyCompact(total)}</strong><span>总支出</span></div>
      </div>
      <div class="category-legend">${legend}</div>`;
  }

  function transactionRowHtml(tx) {
    const category = CATEGORY_MAP[tx.category] || CATEGORY_MAP["其他"];
    const date = toDate(tx.occurredAt);
    const meta = `${tx.category} · ${tx.account} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    const sourceMark = tx.source === "shortcut" || tx.source === "ocr" ? " · 识别" : tx.source === "import" ? " · 导入" : "";
    return `
      <div class="swipe-row" data-swipe-id="${escapeHtml(tx.id)}">
        <button class="swipe-delete" type="button" data-delete-tx-id="${escapeHtml(tx.id)}">删除</button>
        <button class="transaction-row" type="button" data-tx-id="${escapeHtml(tx.id)}">
          <span class="category-icon" style="background:${category.bg}">${category.icon}</span>
          <span class="tx-main"><strong>${escapeHtml(tx.merchant)}</strong><span>${escapeHtml(meta + sourceMark)}</span></span>
          <span class="tx-amount ${tx.type}">${tx.type === "income" ? "+" : "−"}${money(tx.amount)}</span>
        </button>
      </div>`;
  }

  function renderRecent(list) {
    const recent = [...list].sort((a, b) => toDate(b.occurredAt) - toDate(a.occurredAt)).slice(0, 5);
    $("#recentList").innerHTML = recent.length
      ? recent.map(transactionRowHtml).join("")
      : '<div class="list-empty">还没有记录。点“记一笔”或载入演示数据试试。</div>';
  }

  function periodWeekData(list) {
    const { start, endExclusive } = billingPeriod();
    const startMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const endMidnight = new Date(endExclusive.getFullYear(), endExclusive.getMonth(), endExclusive.getDate());
    const totalDays = Math.max(1, Math.round((endMidnight - startMidnight) / 86400000));
    const count = Math.ceil(totalDays / 7);
    const bins = Array(count).fill(0);
    list.filter((tx) => tx.type === "expense").forEach((tx) => {
      const date = toDate(tx.occurredAt);
      const txMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayOffset = Math.floor((txMidnight - startMidnight) / 86400000);
      if (dayOffset >= 0 && dayOffset < totalDays) bins[Math.floor(dayOffset / 7)] += tx.amount;
    });
    const now = new Date();
    let currentIndex = -1;
    if (now >= start && now < endExclusive) {
      const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      currentIndex = Math.floor((nowMidnight - startMidnight) / 86400000 / 7);
    }
    return { bins, count, totalDays, currentIndex };
  }

  function renderWeekChart(list) {
    const { bins, totalDays, currentIndex } = periodWeekData(list);
    const max = Math.max(...bins, 1);
    const container = $("#weekChart");
    container.style.gridTemplateColumns = `repeat(${bins.length}, 1fr)`;
    container.innerHTML = bins.map((amount, index) => {
      const start = index * 7 + 1;
      const end = Math.min(totalDays, (index + 1) * 7);
      const height = amount > 0 ? Math.max(7, Math.round((amount / max) * 76)) : 4;
      return `
        <div class="week-col">
          <div class="week-bar-wrap"><i class="week-bar ${index === currentIndex ? "current" : ""}" style="height:${height}px"></i></div>
          <strong>${amount ? moneyCompact(amount) : "—"}</strong>
          <span>${start}–${end}日</span>
        </div>`;
    }).join("");
  }

  function getLedgerTransactions() {
    const query = normalizeForSearch(state.ledgerSearch);
    return selectedTransactions()
      .filter((tx) => state.ledgerFilter === "all" || tx.type === state.ledgerFilter)
      .filter((tx) => !query || normalizeForSearch([tx.merchant, tx.note, tx.category, tx.account].join(" ")).includes(query))
      .sort((a, b) => toDate(b.occurredAt) - toDate(a.occurredAt));
  }

  function transactionGroupsHtml(list) {
    const groups = new Map();
    list.forEach((tx) => {
      const key = dateKey(tx.occurredAt);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(tx);
    });
    const todayKey = dateKey(new Date());
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = dateKey(yesterday);
    const weekday = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    return Array.from(groups.entries()).map(([key, items]) => {
      const date = toDate(`${key}T12:00:00`);
      const dayName = key === todayKey ? "今天" : key === yesterdayKey ? "昨天" : `${date.getMonth() + 1}月${date.getDate()}日`;
      const groupTotal = totals(items);
      const totalLabel = [groupTotal.expense ? `支 ${money(groupTotal.expense)}` : "", groupTotal.income ? `收 ${money(groupTotal.income)}` : ""].filter(Boolean).join(" · ");
      return `
        <section class="ledger-group">
          <div class="ledger-group-head"><strong>${dayName} · ${weekday[date.getDay()]}</strong><span>${totalLabel}</span></div>
          <div class="transaction-list">${items.map(transactionRowHtml).join("")}</div>
        </section>`;
    }).join("");
  }

  function renderHomeDetails(list) {
    $("#homeDetailsCount").textContent = `${list.length} 笔`;
    if (!list.length) {
      $("#homeDetailsList").innerHTML = '<div class="list-empty">本期还没有收支记录</div>';
      return;
    }
    const sorted = [...list].sort((a, b) => toDate(b.occurredAt) - toDate(a.occurredAt));
    $("#homeDetailsList").innerHTML = transactionGroupsHtml(sorted);
  }

  function renderBudgetManagement() {
    const container = $("#budgetManagement");
    if (!container) return;
    const metrics = budgetMetricsForAnchor(state.selectedMonth);
    const { period, list, total, budget, remaining } = metrics;
    const availableTitle = metrics.isCurrent ? "今日可用" : metrics.isFuture ? "未来日均可用" : "账期日均预算";
    const futureDaily = metrics.futureDailyAvailable ?? metrics.dailyAvailable;
    const availableText = metrics.dailyAvailable == null ? (metrics.isFuture ? "未设置预算" : "—") : money(metrics.dailyAvailable);
    const remainingDisplay = budget <= 0 ? "未设置预算" : remaining >= 0 ? money(remaining) : `超支 ${money(Math.abs(remaining))}`;
    const periodEnd = new Date(period.endExclusive.getTime() - 86400000);
    const dailyExpense = new Map();
    list.filter((tx) => tx.type === "expense").forEach((tx) => {
      const key = dateKey(tx.occurredAt);
      dailyExpense.set(key, (dailyExpense.get(key) || 0) + tx.amount);
    });

    const startMidnight = new Date(period.start.getFullYear(), period.start.getMonth(), period.start.getDate());
    const endMidnight = new Date(period.endExclusive.getFullYear(), period.endExclusive.getMonth(), period.endExclusive.getDate());
    const today = new Date();
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayKey = dateKey(todayMidnight);
    const monthKeys = [];
    for (let cursor = new Date(startMidnight); cursor < endMidnight; cursor.setDate(cursor.getDate() + 1)) {
      const key = `${cursor.getFullYear()}-${cursor.getMonth()}`;
      if (!monthKeys.includes(key)) monthKeys.push(key);
    }
    const weekdayHeader = ["一", "二", "三", "四", "五", "六", "日"].map((day) => `<span>${day}</span>`).join("");
    const calendars = monthKeys.map((monthKey) => {
      const [year, month] = monthKey.split("-").map(Number);
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const leading = (new Date(year, month, 1).getDay() + 6) % 7;
      const blanks = Array.from({ length: leading }, () => '<div class="calendar-day outside"></div>').join("");
      let cells = "";
      for (let day = 1; day <= daysInMonth; day += 1) {
        const date = new Date(year, month, day);
        const inPeriod = date >= startMidnight && date < endMidnight;
        const key = dateKey(date);
        const expense = Math.round((dailyExpense.get(key) || 0) * 100) / 100;
        const isToday = key === todayKey;
        const isFutureDate = date > todayMidnight;
        let content = "";
        let title = `${month + 1}月${day}日`;
        if (inPeriod) {
          if (isFutureDate) {
            const futureText = futureDaily == null ? "未设预算" : `可用 ${moneyCompact(futureDaily)}`;
            content += `<span class="calendar-future-amount">${escapeHtml(futureText)}</span>`;
            title += futureDaily == null ? " · 未设置预算" : ` · 当日可用预算 ${money(futureDaily)}`;
            if (expense > 0) {
              content += `<span class="calendar-day-spend">已排 ${moneyCompact(expense)}</span>`;
              title += ` · 已排支出 ${money(expense)}`;
            }
          } else {
            content += `<span class="calendar-day-spend">${moneyCompact(expense)}</span>`;
            title += ` · 实际支出 ${money(expense)}`;
          }
        }
        const classes = ["calendar-day", inPeriod ? "in-period" : "outside", isToday ? "today" : "", inPeriod && isFutureDate ? "future" : ""].filter(Boolean).join(" ");
        cells += `
          <div class="${classes}" title="${escapeHtml(title)}">
            <span class="calendar-date">${day}${isToday && inPeriod ? "<i>今</i>" : ""}</span>
            ${content}
          </div>`;
      }
      return `
        <section class="calendar-month">
          <div class="calendar-month-title"><strong>${year}年${month + 1}月</strong><span>${periodLabel()}</span></div>
          <div class="calendar-weekdays">${weekdayHeader}</div>
          <div class="calendar-grid">${blanks}${cells}</div>
        </section>`;
    }).join("");

    const daysLabel = metrics.isCurrent ? `${metrics.remainingDays} 天` : `${metrics.totalDays} 天`;
    container.innerHTML = `
      <section class="budget-hero-card">
        <div class="budget-hero-top">
          <div>
            <p class="eyebrow light">${escapeHtml(periodLabel())} · 预算剩余</p>
            <div class="budget-remaining-amount">${escapeHtml(remainingDisplay)}</div>
            <p class="budget-period-range">${period.start.getMonth() + 1}月${period.start.getDate()}日 — ${periodEnd.getMonth() + 1}月${periodEnd.getDate()}日</p>
          </div>
          <div class="budget-available-badge"><small>${escapeHtml(availableTitle)}</small><strong>${escapeHtml(availableText)}</strong></div>
        </div>
        <div class="budget-remaining-track"><i style="width:${metrics.remainingPercent}%"></i></div>
        <div class="budget-remaining-copy"><span>预算剩余 ${metrics.remainingPercent}%</span><span>已用 ${metrics.spentPercent}%</span></div>
        <div class="budget-summary-grid">
          <div><span>账期预算</span><strong>${money(budget)}</strong></div>
          <div><span>已支出</span><strong>${money(total.expense)}</strong></div>
          <div><span>剩余</span><strong>${budget > 0 ? money(Math.max(0, remaining)) : "—"}</strong></div>
          <div><span>${metrics.isCurrent ? "剩余天数" : "账期天数"}</span><strong>${daysLabel}</strong></div>
        </div>
      </section>
      <section class="panel budget-calendar-panel">
        <div class="panel-heading calendar-panel-heading">
          <div><p class="eyebrow">每日预算日历</p><h2>花销与未来可用额度</h2></div>
          <div class="calendar-legend"><span><i class="actual"></i>实际花销</span><span><i class="future"></i>未来可用</span></div>
        </div>
        <p class="calendar-formula">${futureDaily == null ? (metrics.isFuture ? "设置账期预算后，未来日期会显示当日可用额度。" : "该账期已经结束，日历显示每天的实际花销。") : metrics.isCurrent ? (metrics.remainingDays > 1 ? `未来可用 = 剩余预算 ${money(Math.max(0, remaining))} 扣除今日可用 ${money(metrics.dailyAvailable)} 后，再除以未来 ${metrics.remainingDays - 1} 天` : "今天已是账期最后一天，没有后续未来日期") : metrics.isFuture ? `未来可用 = 账期预算 ${money(Math.max(0, remaining))} ÷ 账期 ${metrics.totalDays} 天` : "该账期已经结束，日历显示每天的实际花销。"}</p>
        <div class="calendar-months">${calendars}</div>
      </section>`;
  }

  function renderLedger() {
    const list = getLedgerTransactions();
    const total = totals(list);
    $("#ledgerSummary").innerHTML = `
      <div class="ledger-stat"><span>筛选后支出</span><strong>${money(total.expense)}</strong></div>
      <div class="ledger-stat"><span>筛选后收入</span><strong>${money(total.income)}</strong></div>
      <div class="ledger-stat"><span>记录数量</span><strong>${list.length} 笔</strong></div>`;

    if (!list.length) {
      $("#ledgerList").innerHTML = '<div class="panel list-empty">没有符合条件的记录</div>';
      return;
    }

    $("#ledgerList").innerHTML = transactionGroupsHtml(list);
  }

  function renderStats() {
    const container = $("#statsGrid");
    const list = selectedTransactions();
    const total = totals(list);
    const expenseList = list.filter((tx) => tx.type === "expense");
    const categories = categoryTotals(list, "expense");
    const accounts = {};
    expenseList.forEach((tx) => { accounts[tx.account] = (accounts[tx.account] || 0) + tx.amount; });
    const accountRows = Object.entries(accounts).sort((a, b) => b[1] - a[1]);
    const largest = expenseList.sort((a, b) => b.amount - a.amount)[0];
    const now = new Date();
    const { start, endExclusive } = billingPeriod();
    const totalPeriodDays = Math.max(1, Math.round((endExclusive - start) / 86400000));
    let daysToAverage = totalPeriodDays;
    if (now >= start && now < endExclusive) {
      const startMidnight = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      daysToAverage = Math.max(1, Math.floor((nowMidnight - startMidnight) / 86400000) + 1);
    }
    const dailyAverage = total.expense / Math.max(daysToAverage, 1);
    const averageTransaction = expenseList.length ? total.expense / expenseList.length : 0;

    if (!list.length) {
      container.innerHTML = '<section class="panel list-empty">这个月还没有数据。记下几笔后，这里会生成分类、账户和消费节奏分析。</section>';
      return;
    }

    const maxCategory = categories[0]?.amount || 1;
    const breakdown = categories.map((item) => `
      <div class="breakdown-row">
        <span class="category-icon" style="background:${item.bg}">${item.icon}</span>
        <div class="bar-copy">
          <div class="bar-label"><strong>${escapeHtml(item.name)}</strong><span>${Math.round((item.amount / Math.max(total.expense, 1)) * 100)}%</span></div>
          <div class="bar-track"><i style="width:${Math.max(4, (item.amount / maxCategory) * 100)}%;background:${item.color}"></i></div>
        </div>
        <strong>${money(item.amount)}</strong>
      </div>`).join("");

    const maxAccount = accountRows[0]?.[1] || 1;
    const accountBreakdown = accountRows.length ? accountRows.map(([name, amount]) => `
      <div class="breakdown-row">
        <span class="category-icon" style="background:#e8efe0">◈</span>
        <div class="bar-copy">
          <div class="bar-label"><strong>${escapeHtml(name)}</strong><span>${Math.round((amount / Math.max(total.expense, 1)) * 100)}%</span></div>
          <div class="bar-track"><i style="width:${Math.max(4, (amount / maxAccount) * 100)}%;background:#4b806e"></i></div>
        </div>
        <strong>${money(amount)}</strong>
      </div>`).join("") : '<div class="list-empty">暂无支出账户数据</div>';

    container.innerHTML = `
      <section class="stat-card-large">
        <p class="eyebrow light">日均支出</p>
        <div class="stat-number">${money(dailyAverage)}</div>
        <div class="stat-pair">
          <div class="stat-mini" style="background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.12);color:#fff"><span style="color:rgba(255,255,255,.58)">本月总支出</span><strong>${money(total.expense)}</strong></div>
          <div class="stat-mini" style="background:rgba(255,255,255,.09);border-color:rgba(255,255,255,.12);color:#fff"><span style="color:rgba(255,255,255,.58)">本月结余</span><strong>${money(total.balance)}</strong></div>
        </div>
      </section>
      <section class="panel">
        <p class="eyebrow">消费洞察</p>
        <h2>关键数字</h2>
        <div class="stat-pair" style="margin-top:15px">
          <div class="stat-mini"><span>最大单笔支出</span><strong>${largest ? money(largest.amount) : "—"}</strong><small class="muted">${largest ? escapeHtml(largest.merchant) : "暂无支出"}</small></div>
          <div class="stat-mini"><span>平均每笔支出</span><strong>${money(averageTransaction)}</strong><small class="muted">共 ${expenseList.length} 笔支出</small></div>
          <div class="stat-mini"><span>支出最频繁分类</span><strong>${categories.length ? categories.slice().sort((a,b) => expenseList.filter(t => t.category === b.name).length - expenseList.filter(t => t.category === a.name).length)[0].name : "—"}</strong><small class="muted">按记录次数统计</small></div>
          <div class="stat-mini"><span>收支记录</span><strong>${list.length} 笔</strong><small class="muted">其中收入 ${list.length - expenseList.length} 笔</small></div>
        </div>
      </section>
      <section class="panel" style="grid-column:1/-1">
        <p class="eyebrow">分类占比</p>
        <h2>分类支出排行</h2>
        <div style="margin-top:12px">${breakdown}</div>
      </section>
      <section class="panel">
        <p class="eyebrow">支付方式</p>
        <h2>账户支出</h2>
        <div style="margin-top:12px">${accountBreakdown}</div>
      </section>
      <section class="panel">
        <p class="eyebrow">时间节奏</p>
        <h2>每周支出</h2>
        <div class="week-chart" id="statsWeekChart" style="margin-top:12px"></div>
      </section>`;

    const statsChart = $("#statsWeekChart");
    if (statsChart) renderWeekChartInto(statsChart, list);
  }

  function renderWeekChartInto(container, list) {
    const { bins, totalDays } = periodWeekData(list);
    const max = Math.max(...bins, 1);
    container.style.gridTemplateColumns = `repeat(${bins.length}, 1fr)`;
    container.innerHTML = bins.map((amount, index) => {
      const start = index * 7 + 1;
      const end = Math.min(totalDays, (index + 1) * 7);
      return `
        <div class="week-col">
          <div class="week-bar-wrap"><i class="week-bar ${amount === max && amount > 0 ? "current" : ""}" style="height:${amount ? Math.max(7, Math.round((amount / max) * 76)) : 4}px"></i></div>
          <strong>${amount ? moneyCompact(amount) : "—"}</strong>
          <span>${start}–${end}日</span>
        </div>`;
    }).join("");
  }

  function renderSettings() {
    const input = $("#budgetInput");
    if (document.activeElement !== input) {
      input.value = state.settings.monthlyBudget > 0 ? state.settings.monthlyBudget : "";
    }
    const cycleSelect = $("#cycleStartInput");
    if (cycleSelect && !cycleSelect.options.length) {
      for (let day = 1; day <= 31; day += 1) {
        const option = document.createElement("option");
        option.value = String(day);
        option.textContent = `${day} 日`;
        cycleSelect.appendChild(option);
      }
    }
    if (cycleSelect && document.activeElement !== cycleSelect) {
      cycleSelect.value = String(state.settings.cycleStartDay || 1);
    }
    if ($("#cyclePreview")) $("#cyclePreview").textContent = `当前账期：${periodLabel()}`;
    renderSyncSettings();
  }

  function showView(view, updateHash = true) {
    const allowed = ["home", "budget", "ledger", "import", "stats", "settings"];
    const target = allowed.includes(view) ? view : "home";
    state.currentView = target;
    $$(".view").forEach((el) => el.classList.toggle("active", el.dataset.view === target));
    $$(".nav-item").forEach((el) => el.classList.toggle("active", el.dataset.viewLink === target));
    $("#settingsBtn").classList.toggle("active", target === "settings");
    if (updateHash) {
      const next = target === "home" ? "" : `#${target}`;
      if (location.hash !== next) history.replaceState(null, "", `${location.pathname}${location.search}${next}`);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openModal(id) {
    const modal = typeof id === "string" ? $(id) : id;
    if (!modal) return;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }

  function closeModal(modal) {
    modal = modal || $(".modal-backdrop.open");
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (!$(".modal-backdrop.open")) document.body.classList.remove("modal-open");
    if (modal.id === "transactionModal") state.modalFromPreview = false;
    if (modal.id === "accountModal") {
      state.sync.invite = null;
      $("#newAccountTokenBox").classList.add("hidden");
    }
    if (modal.id === "billImportModal") state.billImport = null;
  }

  function renderCategoryPicker(type, selected) {
    const categories = CATEGORIES[type] || CATEGORIES.expense;
    const current = categories.some((item) => item.name === selected) ? selected : categories[0].name;
    $("#txCategory").value = current;
    $("#categoryPicker").innerHTML = categories.map((item) => `
      <button class="category-option ${item.name === current ? "active" : ""}" type="button" data-category="${escapeHtml(item.name)}">
        <span class="category-option-avatar">${item.icon}</span>${escapeHtml(item.name)}
      </button>`).join("");
  }

  function setFormType(type, selectedCategory) {
    state.formType = type === "income" ? "income" : "expense";
    $$("#typeSegment button").forEach((btn) => btn.classList.toggle("active", btn.dataset.type === state.formType));
    renderCategoryPicker(state.formType, selectedCategory);
  }

  function openTransactionModal(prefill = null, options = {}) {
    const tx = prefill ? normalizeTransaction(prefill) : null;
    state.modalFromPreview = Boolean(options.fromPreview);
    $("#txId").value = options.editing && tx ? tx.id : "";
    $("#txSource").value = tx?.source || options.source || "manual";
    $("#txAmount").value = tx ? Number(tx.amount).toFixed(2).replace(/\.00$/, "") : "";
    $("#txMerchant").value = tx?.merchant || "";
    $("#txAccount").value = tx?.account || "微信支付";
    $("#txDate").value = toDatetimeLocal(tx?.occurredAt || new Date());
    $("#txNote").value = tx?.note || "";
    const type = tx?.type || "expense";
    setFormType(type, tx?.category);
    $("#transactionEyebrow").textContent = options.fromPreview ? "识别结果" : options.editing ? "修改记录" : "新记录";
    $("#transactionModalTitle").textContent = options.fromPreview ? "确认识别结果" : options.editing ? "编辑这一笔" : "记一笔";
    $("#saveTxBtn").textContent = options.fromPreview ? "确认入账" : options.editing ? "保存修改" : "保存";
    $("#deleteTxBtn").classList.toggle("hidden", !options.editing);
    openModal("#transactionModal");
    if (!prefill) setTimeout(() => $("#txAmount").focus(), 280);
  }

  function editTransaction(id) {
    const tx = state.transactions.find((item) => item.id === id);
    if (tx) openTransactionModal(tx, { editing: true });
  }

  function findDuplicate(tx, ignoreId = null) {
    return state.transactions.find((item) => {
      if (ignoreId && item.id === ignoreId) return false;
      return item.amount === tx.amount &&
        normalizeForSearch(item.merchant) === normalizeForSearch(tx.merchant) &&
        dateKey(item.occurredAt) === dateKey(tx.occurredAt) &&
        item.type === tx.type;
    });
  }

  function commitTransaction(candidate, options = {}) {
    const tx = normalizeTransaction(candidate);
    const duplicate = findDuplicate(tx, options.ignoreId || null);
    if (duplicate && !options.skipDuplicateCheck) {
      const sameTime = Math.abs(toDate(duplicate.occurredAt) - toDate(tx.occurredAt)) < 5 * 60 * 1000;
      const message = sameTime
        ? "发现一笔金额、商户和时间都相同的记录，可能已经入账。仍要重复保存吗？"
        : "同一天已有相同商户和金额的记录。仍要再记一笔吗？";
      if (!window.confirm(message)) return false;
    }

    const existingIndex = state.transactions.findIndex((item) => item.id === tx.id && options.allowReplace);
    if (existingIndex >= 0) {
      tx.createdAt = state.transactions[existingIndex].createdAt;
      tx.updatedAt = new Date().toISOString();
      state.transactions.splice(existingIndex, 1, tx);
    } else {
      tx.createdAt = tx.createdAt || new Date().toISOString();
      state.transactions.push(tx);
    }
    if (!saveData()) return false;
    renderAll();
    scheduleCloudSync();
    return tx;
  }

  function handleTransactionSubmit(event) {
    event.preventDefault();
    const amount = Math.round(Number($("#txAmount").value) * 100) / 100;
    const merchant = $("#txMerchant").value.trim();
    const dateValue = $("#txDate").value;
    if (!(amount > 0) || amount > 100000000) {
      toast("请输入有效金额");
      $("#txAmount").focus();
      return;
    }
    if (!merchant) {
      toast("请填写商户或来源");
      $("#txMerchant").focus();
      return;
    }
    if (!dateValue || Number.isNaN(new Date(dateValue).getTime())) {
      toast("请选择正确的日期与时间");
      return;
    }

    const editing = Boolean($("#txId").value);
    const candidate = {
      id: editing ? $("#txId").value : uid(),
      type: state.formType,
      amount,
      merchant,
      category: $("#txCategory").value,
      account: $("#txAccount").value,
      occurredAt: new Date(dateValue).toISOString(),
      note: $("#txNote").value.trim(),
      source: $("#txSource").value || "manual"
    };
    const committed = commitTransaction(candidate, { allowReplace: editing, ignoreId: editing ? candidate.id : null });
    if (!committed) return;
    const fromPreview = state.modalFromPreview;
    closeModal($("#transactionModal"));
    if (fromPreview || state.pendingOcr) {
      clearPendingPreview();
      toast(`${fromPreview ? "已识别入账" : "已保存"} · ${money(committed.amount)}`);
      if (fromPreview) showView("home");
    } else {
      toast(`已保存 · ${money(committed.amount)}`);
    }
  }

  function deleteTransactionById(id, closeEditor = false) {
    if (!id) return;
    const tx = state.transactions.find((item) => item.id === id);
    if (!tx) return;
    if (!window.confirm(`确定删除“${tx.merchant}”这笔记录吗？`)) return;
    markDeleted(id);
    state.transactions = state.transactions.filter((item) => item.id !== id);
    saveData();
    if (closeEditor) closeModal($("#transactionModal"));
    renderAll();
    scheduleCloudSync();
    toast("记录已删除");
  }

  function deleteCurrentTransaction() {
    deleteTransactionById($("#txId").value, true);
  }

  function generateSummary() {
    const list = selectedTransactions();
    const total = totals(list);
    const categories = categoryTotals(list, "expense");
    const budget = Number(state.settings.monthlyBudget) || 0;
    const lines = [`📒 ${periodLabel()}账本简报`, ""];
    lines.push(`支出：${money(total.expense)}`);
    lines.push(`收入：${money(total.income)}`);
    lines.push(`结余：${money(total.balance)}`);
    if (budget > 0) {
      lines.push(total.expense <= budget ? `预算剩余：${money(budget - total.expense)}（月预算 ${money(budget)}）` : `预算超支：${money(total.expense - budget)}（月预算 ${money(budget)}）`);
    }
    lines.push(`记录：${list.length} 笔`);
    if (categories.length) {
      lines.push("");
      lines.push(`花销最多：${categories[0].name} ${money(categories[0].amount)}，占支出 ${Math.round((categories[0].amount / Math.max(total.expense, 1)) * 100)}%`);
      if (categories.length > 1) {
        lines.push(`分类前三：${categories.slice(0, 3).map((item) => `${item.name} ${money(item.amount)}`).join("｜")}`);
      }
    }
    const largest = list.filter((tx) => tx.type === "expense").sort((a, b) => b.amount - a.amount)[0];
    if (largest) lines.push(`最大一笔：${largest.merchant} ${money(largest.amount)}`);
    lines.push("", "—— 来自「随手账」");
    return lines.join("\n");
  }

  function showSummary() {
    $("#summaryText").textContent = generateSummary();
    openModal("#summaryModal");
  }

  async function copySummary() {
    const text = $("#summaryText").textContent;
    const ok = await copyText(text);
    toast(ok ? "月报已复制，可粘贴到微信" : "复制失败，请长按文字手动复制");
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      console.warn(error);
    }
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function normalizeOcrText(raw) {
    return String(raw || "")
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/[Ａ-Ｚａ-ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/[：]/g, ":")
      .replace(/[／]/g, "/")
      .replace(/[．]/g, ".")
      .replace(/[－—–]/g, "-")
      .replace(/(^|\s)[#]\s*(?=\d)/gm, "$1¥")
      .replace(/(?<=[\u3400-\u9fff])[ \t\u3000]+(?=[\u3400-\u9fff])/g, "")
      .replace(/\r/g, "");
  }

  function cleanMoneyNumber(value) {
    return Number(String(value).replace(/,/g, "")) || 0;
  }

  function extractBestAmount(text, lines) {
    const candidates = [];
    let match;
    const labeled = /(?:实付|实际支付|付款金额|支付金额|交易金额|消费金额|订单金额|合计|总计|应付|收款金额|付款|金额)[^\d¥￥\-]{0,12}[¥￥]?\s*-?\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/g;
    while ((match = labeled.exec(text)) !== null) {
      candidates.push({ value: cleanMoneyNumber(match[1]), score: 110, index: match.index });
    }

    lines.forEach((line, lineIndex) => {
      const context = `${lines[lineIndex - 1] || ""} ${line} ${lines[lineIndex + 1] || ""}`;
      const penalty = /(优惠|立减|已减|抵扣|代金券|满减|红包|积分抵)/.test(context) ? 65 : 0;
      const addMatches = (regex, score) => {
        let m;
        while ((m = regex.exec(line)) !== null) {
          candidates.push({ value: cleanMoneyNumber(m[1]), score: score - penalty, index: lineIndex });
        }
      };
      addMatches(/[¥￥]\s*-?\s*([0-9]+(?:,[0-9]{3})*(?:\.[0-9]{1,2})?)/g, 86);
      addMatches(/(?:^|\s)-\s*[¥￥]?\s*([0-9]+(?:\.[0-9]{1,2})?)/g, 88);
      addMatches(/([0-9]+(?:\.[0-9]{1,2})?)\s*元/g, 78);
      const standalone = line.trim().match(/^-?([0-9]+(?:\.[0-9]{1,2})?)$/);
      if (standalone) candidates.push({ value: cleanMoneyNumber(standalone[1]), score: 52 - penalty, index: lineIndex });
    });

    const bestByValue = new Map();
    candidates.forEach((candidate) => {
      if (!(candidate.value >= 0.01 && candidate.value < 100000000)) return;
      const existing = bestByValue.get(candidate.value);
      if (!existing || candidate.score > existing.score) bestByValue.set(candidate.value, candidate);
    });
    return Array.from(bestByValue.values()).sort((a, b) => b.score - a.score || a.index - b.index)[0] || null;
  }

  function extractDateFromText(text, now = new Date()) {
    const full = text.match(/(20\d{2})\s*[年\-/.]\s*(\d{1,2})\s*[月\-/.]\s*(\d{1,2})\s*日?(?:\s*(\d{1,2})\s*:\s*(\d{1,2})(?:\s*:\s*(\d{1,2}))?)?/);
    if (full) {
      const date = new Date(Number(full[1]), Number(full[2]) - 1, Number(full[3]), Number(full[4] || now.getHours()), Number(full[5] || now.getMinutes()), Number(full[6] || 0));
      if (!Number.isNaN(date.getTime())) return date;
    }
    const noYear = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日(?:\s*(\d{1,2})\s*:\s*(\d{1,2}))?/);
    if (noYear) {
      const date = new Date(now.getFullYear(), Number(noYear[1]) - 1, Number(noYear[2]), Number(noYear[3] || now.getHours()), Number(noYear[4] || now.getMinutes()));
      if (!Number.isNaN(date.getTime())) return date;
    }
    const timeOnly = text.match(/(?:支付时间|交易时间|付款时间|创建时间)[^\d]*(\d{1,2})\s*:\s*(\d{1,2})/);
    if (timeOnly) {
      const date = new Date(now);
      date.setHours(Number(timeOnly[1]), Number(timeOnly[2]), 0, 0);
      return date;
    }
    return now;
  }

  function cleanMerchantName(value) {
    return String(value || "")
      .replace(/^[：:\s]+/, "")
      .replace(/[>›→]+$/g, "")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 40);
  }

  function extractMerchant(lines) {
    const label = /(?:商户全称|商户名称|商户|收款方|商家|交易对方|商品说明|订单名称|付款给|收款人|对方)[：:\s]+([^\n]{2,50})/;
    for (const line of lines) {
      const match = line.match(label);
      if (match) {
        const name = cleanMerchantName(match[1]);
        if (name && !/^(个人|收款方|商家)$/.test(name)) return name;
      }
    }

    const excluded = /^(支付成功|付款成功|交易成功|支付完成|账单详情|账单|全部账单|当前状态|支付方式|付款方式|支付时间|交易时间|付款时间|创建时间|商品说明|商品详情|订单编号|商户单号|交易单号|收款方备注|备注|完成|返回|关闭|微信支付|支付宝|云闪付|零钱|零钱通|余额|余额宝|花呗|银行卡|信用卡|储蓄卡|[¥￥]|[-+]?\d)/;
    for (const line of lines) {
      const cleaned = cleanMerchantName(line);
      if (cleaned.length < 2 || cleaned.length > 28) continue;
      if (excluded.test(cleaned)) continue;
      if (/[¥￥]/.test(cleaned) || /^[-+]?\s*\d/.test(cleaned)) continue;
      if (/^[\d\s.,:：\-_/年月日]+$/.test(cleaned)) continue;
      if (/^[\s\p{P}\p{S}_]+$/u.test(cleaned)) continue;
      if (/(支付方式|付款方式|交易单号|订单号|温馨提示|查看详情|账单分类|积分|优惠|实付|合计)/.test(cleaned)) continue;
      return cleaned;
    }
    return "";
  }

  function classifyText(text) {
    const normalized = normalizeForSearch(text);
    for (const rule of CATEGORY_RULES) {
      if (rule.words.some((word) => normalized.includes(normalizeForSearch(word)))) {
        return rule;
      }
    }
    return null;
  }

  function detectAccount(text) {
    if (/(微信支付|零钱通|零钱|微信红包)/.test(text)) return "微信支付";
    if (/(支付宝|花呗|余额宝|蚂蚁)/.test(text)) return "支付宝";
    if (/云闪付/.test(text)) return "云闪付";
    if (/(信用卡|储蓄卡|银行卡|招商银行|工商银行|建设银行|农业银行|中国银行)/.test(text)) return "银行卡";
    if (/现金/.test(text)) return "现金";
    return "其他";
  }

  function parseReceiptText(rawText, options = {}) {
    const raw = normalizeOcrText(rawText).trim();
    const lines = raw.split("\n").map((line) => line.trim()).filter(Boolean);
    const now = options.now ? toDate(options.now) : new Date();
    const amountCandidate = extractBestAmount(raw, lines);
    const categoryRule = classifyText(raw);
    const isIncome = categoryRule?.type === "income" || (!/(付款成功|支付成功|已支付|支出)/.test(raw) && /(收款到账|退款成功|收入|已退款)/.test(raw));
    const type = isIncome ? "income" : "expense";
    const merchant = extractMerchant(lines);
    const date = extractDateFromText(raw, now);
    let category = categoryRule?.category;
    if (!category) category = type === "income" ? "其他" : "其他";
    if (!CATEGORIES[type].some((item) => item.name === category)) category = "其他";
    const hasMerchantLabel = /(商户|收款方|商家|交易对方|商品说明|订单名称|付款给|收款人)[：:\s]/.test(raw);
    let confidence = "待核对";
    if (amountCandidate && amountCandidate.score >= 100 && merchant) confidence = "较高";
    else if (amountCandidate && amountCandidate.score >= 75) confidence = "中等";
    const fallbackMerchant = type === "income" ? "截图收入" : "截图消费";
    return {
      type,
      amount: amountCandidate?.value || 0,
      merchant: merchant || fallbackMerchant,
      category,
      account: detectAccount(raw),
      occurredAt: date.toISOString(),
      note: "由截图文字识别生成",
      source: options.source || "ocr",
      confidence,
      rawText: raw,
      recognizedMerchant: Boolean(merchant),
      hasMerchantLabel
    };
  }

  function updateGuideUrl() {
    const endpoint = $("#shortcutApiUrl");
    if (endpoint) endpoint.textContent = `${SYNC_API_URL}/api/ingest-image?format=text`;
  }

  function showPreview(result) {
    state.pendingOcr = result;
    const panel = $("#previewPanel");
    const category = CATEGORY_MAP[result.category] || CATEGORY_MAP["其他"];
    const date = toDate(result.occurredAt);
    const dateLabel = `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    panel.innerHTML = `
      <div class="preview-top">
        <p class="eyebrow" style="margin:0">识别结果</p>
        <span class="confidence-badge">${escapeHtml(result.confidence)}</span>
      </div>
      <div class="preview-amount">${result.amount > 0 ? money(result.amount) : "未识别到金额"}</div>
      <div class="preview-rows">
        <div class="preview-row"><span>商户</span><strong>${escapeHtml(result.merchant)}</strong></div>
        <div class="preview-row"><span>分类</span><strong class="preview-category"><i>${category.icon}</i>${escapeHtml(result.category)}</strong></div>
        <div class="preview-row"><span>账户</span><strong>${escapeHtml(result.account)}</strong></div>
        <div class="preview-row"><span>时间</span><strong>${escapeHtml(dateLabel)}</strong></div>
      </div>
      <div class="preview-actions">
        <button class="secondary-btn" type="button" data-preview-action="edit">修改</button>
        <button class="primary-btn" type="button" data-preview-action="confirm">确认入账</button>
      </div>`;
  }

  function clearPendingPreview() {
    state.pendingOcr = null;
    $("#previewPanel").innerHTML = `
      <div class="empty-preview">
        <span>◎</span>
        <h3>识别结果会显示在这里</h3>
        <p>金额、商户、分类和时间都可以在入账前修改。</p>
      </div>`;
  }

  function handleRecognizedText(rawText, options = {}) {
    const text = normalizeOcrText(rawText).trim();
    if (!text) {
      toast("没有可识别的文字，请粘贴账单内容");
      return null;
    }
    const result = parseReceiptText(text, options);
    showPreview(result);
    if (state.currentView !== "import") showView("import");
    setTimeout(() => {
      if (state.pendingOcr && window.innerWidth < 920) {
        $("#previewPanel").scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 120);
    if (!result.amount) toast("没有找到金额，请点“修改”手动填写");
    else toast(`已提取 ${money(result.amount)}，请确认后入账`);
    return result;
  }

  async function readClipboardAndParse() {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
        throw new Error("clipboard-unavailable");
      }
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        toast("剪贴板里没有可以识别的文字");
        return;
      }
      $("#ocrText").value = text.trim();
      handleRecognizedText(text, { source: "shortcut" });
    } catch (error) {
      console.warn("读取剪贴板失败", error);
      toast("无法自动读取，请长按上方文本框手动粘贴");
      $("#ocrText").focus();
    }
  }

  async function readClipboardImage() {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        throw new Error("clipboard-image-unavailable");
      }
      const items = await navigator.clipboard.read();
      let imageBlob = null;
      let imageType = "";
      for (const item of items) {
        const type = item.types.find((candidate) => candidate.startsWith("image/"));
        if (type) {
          imageBlob = await item.getType(type);
          imageType = type;
          break;
        }
      }
      if (!imageBlob) {
        if (typeof navigator.clipboard.readText === "function") {
          const text = await navigator.clipboard.readText();
          if (text && text.trim()) {
            $("#ocrText").value = text.trim();
            handleRecognizedText(text, { source: "shortcut" });
            toast("剪贴板里是文字，已按文字内容识别");
            return;
          }
        }
        toast("剪贴板里没有截图，请先运行“截屏并复制”快捷指令");
        return;
      }
      const extension = imageType === "image/jpeg" ? "jpg" : imageType.split("/")[1]?.replace(/[^a-z0-9]/gi, "") || "png";
      const file = typeof File === "function"
        ? new File([imageBlob], `剪贴板截图.${extension}`, { type: imageType || "image/png" })
        : imageBlob;
      await recognizeImage(file, { source: "shortcut" });
    } catch (error) {
      console.warn("读取剪贴板截图失败", error);
      toast("无法读取截图，请点上方“选择支付截图”从相册选取");
    }
  }

  function confirmPendingOcr() {
    if (!state.pendingOcr) return;
    const result = state.pendingOcr;
    if (!(result.amount > 0)) {
      toast("请先点“修改”填写金额");
      return;
    }
    const candidate = {
      id: uid(),
      type: result.type,
      amount: result.amount,
      merchant: result.merchant,
      category: result.category,
      account: result.account,
      occurredAt: result.occurredAt,
      note: result.note,
      source: result.source
    };
    const committed = commitTransaction(candidate);
    if (!committed) return;
    clearPendingPreview();
    toast(`已识别入账 · ${money(committed.amount)}`);
    showView("home");
  }

  function editPendingOcr() {
    if (!state.pendingOcr) return;
    openTransactionModal({
      type: state.pendingOcr.type,
      amount: state.pendingOcr.amount,
      merchant: state.pendingOcr.merchant,
      category: state.pendingOcr.category,
      account: state.pendingOcr.account,
      occurredAt: state.pendingOcr.occurredAt,
      note: state.pendingOcr.note,
      source: state.pendingOcr.source
    }, { fromPreview: true });
  }

  function loadExternalScript(sources) {
    const urls = Array.isArray(sources) ? sources : [sources];
    return new Promise((resolve, reject) => {
      if (window.Tesseract) {
        resolve(window.Tesseract);
        return;
      }
      let index = 0;
      const tryNext = () => {
        if (index >= urls.length) {
          reject(new Error("OCR 引擎加载失败"));
          return;
        }
        const script = document.createElement("script");
        script.src = urls[index++];
        script.async = true;
        script.onload = () => window.Tesseract ? resolve(window.Tesseract) : tryNext();
        script.onerror = () => {
          script.remove();
          tryNext();
        };
        document.head.appendChild(script);
      };
      tryNext();
    });
  }

  async function recognizeImage(file, options = {}) {
    if (!file) return;
    const wrap = $("#imagePreviewWrap");
    const img = $("#imagePreview");
    if (state.imageObjectUrl) URL.revokeObjectURL(state.imageObjectUrl);
    state.imageObjectUrl = URL.createObjectURL(file);
    img.src = state.imageObjectUrl;
    wrap.classList.remove("hidden");
    const progress = $("#ocrProgress");
    const bar = $("#ocrProgressBar");
    const label = $("#ocrProgressText");
    progress.classList.remove("hidden");
    bar.style.width = "4%";
    label.textContent = "正在加载中文识别引擎…";

    try {
      const Tesseract = await loadExternalScript([
        "https://fastly.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
        "https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js"
      ]);
      if (state.ocrWorker) {
        try { await state.ocrWorker.terminate(); } catch (error) { console.warn(error); }
      }
      state.ocrWorker = await Tesseract.createWorker("chi_sim", 1, {
        workerPath: "https://fastly.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
        corePath: "https://fastly.jsdelivr.net/npm/tesseract.js-core@5.1.1",
        langPath: "https://fastly.jsdelivr.net/npm/@tesseract.js-data/chi_sim@1.0.0/4.0.0",
        logger: (message) => {
          const statusMap = {
            "loading tesseract core": "正在加载识别组件",
            "initializing tesseract": "正在初始化识别组件",
            "loading language traineddata": "正在加载中文语言包",
            "initializing api": "正在准备文字识别",
            "recognizing text": "正在识别截图中的文字"
          };
          if (message.status) label.textContent = `${statusMap[message.status] || "正在识别"}…`;
          if (typeof message.progress === "number") bar.style.width = `${Math.max(5, Math.round(message.progress * 100))}%`;
        }
      });
      await state.ocrWorker.setParameters({ tessedit_pageseg_mode: "11" });
      const result = await state.ocrWorker.recognize(file);
      const text = result?.data?.text || "";
      bar.style.width = "100%";
      label.textContent = "识别完成，正在解析金额…";
      if (!text.trim()) {
        toast("图片中没有识别到文字，请换一张清晰的截图");
        return;
      }
      $("#ocrText").value = text.trim();
      const parsed = handleRecognizedText(text, { source: options.source || "ocr" });
      if (parsed) label.textContent = "识别完成，请在右侧或下方确认结果";
    } catch (error) {
      console.warn("网页 OCR 失败", error);
      label.textContent = "网页直连识别暂不可用";
      toast("识别引擎加载失败，请使用“快捷指令”或粘贴识别文字");
    }
  }

  function removeImage() {
    if (state.imageObjectUrl) URL.revokeObjectURL(state.imageObjectUrl);
    state.imageObjectUrl = null;
    $("#imageInput").value = "";
    $("#imagePreview").removeAttribute("src");
    $("#imagePreviewWrap").classList.add("hidden");
    $("#ocrProgress").classList.add("hidden");
  }

  function buildStructuredTransaction(data) {
    const type = data.type === "income" ? "income" : "expense";
    const numericAmount = Number(String(data.amount ?? "").replace(/[^0-9.\-]/g, ""));
    const category = CATEGORY_MAP[data.category] ? data.category : (type === "income" ? "其他" : "其他");
    const account = data.account || "其他";
    const occurred = data.occurredAt || data.datetime || data.date;
    const date = occurred ? toDate(occurred) : new Date();
    return {
      type,
      amount: numericAmount > 0 ? numericAmount : 0,
      merchant: String(data.merchant || data.title || data.note || (numericAmount > 0 ? "快捷指令记录" : "截图消费")).slice(0, 60),
      category,
      account,
      occurredAt: Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString(),
      note: String(data.note || "由快捷指令传入"),
      source: "shortcut",
      confidence: data.amount ? "较高" : "待核对"
    };
  }

  function decodeBase64Url(value) {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  function processShortcutUrl() {
    const params = new URLSearchParams(location.search);
    const textParam = params.get("text") || params.get("import");
    const dataParam = params.get("data");
    const directFields = ["amount", "merchant", "category", "account", "datetime", "occurredAt", "type", "note"];
    let handled = false;

    if (dataParam) {
      try {
        let decoded = dataParam.trim();
        if (!decoded.startsWith("{")) decoded = decodeBase64Url(decoded);
        const payload = JSON.parse(decoded);
        const items = Array.isArray(payload) ? payload : [payload];
        if (items.length === 1) {
          showPreview(buildStructuredTransaction(items[0]));
          showView("import");
          toast("已收到快捷指令数据，请确认入账");
        } else if (items.length > 1) {
          const added = addStructuredBatch(items, true);
          toast(`已通过快捷指令导入 ${added} 笔记录`);
          showView("home");
        }
        handled = true;
      } catch (error) {
        console.warn("快捷指令 data 解析失败", error);
        toast("快捷指令传入的数据格式不正确");
        handled = true;
      }
    } else if (directFields.some((key) => params.has(key))) {
      const data = Object.fromEntries(directFields.map((key) => [key, params.get(key)]).filter(([, value]) => value !== null));
      showPreview(buildStructuredTransaction(data));
      showView("import");
      toast("已收到快捷指令数据，请确认入账");
      handled = true;
    } else if (textParam) {
      handleRecognizedText(textParam, { source: "shortcut" });
      handled = true;
    }

    if (handled) {
      const cleanHash = ["import", "home", "budget", "ledger", "stats"].includes(location.hash.slice(1)) ? location.hash : "#import";
      history.replaceState(null, "", `${location.pathname}${cleanHash}`);
    }
  }

  function addStructuredBatch(items, silent = false) {
    let count = 0;
    items.forEach((item) => {
      const candidate = normalizeTransaction(buildStructuredTransaction(item));
      if (!(candidate.amount > 0) || findDuplicate(candidate)) return;
      state.transactions.push(candidate);
      count += 1;
    });
    if (count) saveData();
    if (!silent) toast(`已导入 ${count} 笔记录`);
    renderAll();
    return count;
  }

  function makeDemoData() {
    const year = state.selectedMonth.getFullYear();
    const month = state.selectedMonth.getMonth();
    const now = new Date();
    const { start } = billingPeriod();
    const at = (day, hour, minute) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + day - 1, hour, minute, 0, 0).toISOString();
    const base = [
      ["expense", 18, "瑞幸咖啡", "餐饮", "微信支付", at(3, 9, 12), "生椰拿铁"],
      ["expense", 6, "地铁出行", "交通", "微信支付", at(4, 8, 25), "上班通勤"],
      ["expense", 68.5, "盒马鲜生", "购物", "支付宝", at(6, 19, 42), "周末采购"],
      ["expense", 32, "美团外卖", "餐饮", "支付宝", at(8, 12, 18), "午餐"],
      ["expense", 25, "滴滴出行", "交通", "微信支付", at(10, 22, 5), "晚间打车"],
      ["expense", 88, "万达影城", "娱乐", "微信支付", at(13, 19, 30), "电影票"],
      ["expense", 126, "国家电网", "居住", "银行卡", at(15, 10, 0), "本月电费"],
      ["expense", 45.8, "肯德基", "餐饮", "支付宝", at(18, 18, 36), "晚餐"],
      ["expense", 39.9, "当当书店", "学习", "微信支付", at(21, 15, 10), "新书"],
      ["expense", 16, "蜜雪冰城", "餐饮", "微信支付", at(23, 16, 22), "下午茶"],
      ["expense", 29, "中国移动", "通讯", "支付宝", at(25, 9, 0), "月度话费"],
      ["expense", 42, "小吊梨汤", "餐饮", "微信支付", at(28, 19, 16), "朋友聚餐"]
    ];
    const transactions = base.map((item, index) => ({
      id: `demo_${year}_${month}_${index}`,
      type: item[0],
      amount: item[1],
      merchant: item[2],
      category: item[3],
      account: item[4],
      occurredAt: item[5],
      note: item[6],
      source: "manual",
      createdAt: now.toISOString()
    }));
    transactions.push({ id: `demo_${year}_${month}_salary`, type: "income", amount: 6800, merchant: "月度工资", category: "工资", account: "银行卡", occurredAt: at(5, 10, 0), note: "演示收入", source: "manual", createdAt: now.toISOString() });
    return transactions;
  }

  function loadDemoData() {
    if (state.sync.token) {
      toast("云同步已连接，为避免演示记录进入账本，暂不载入示例");
      return;
    }
    if (state.transactions.length && !window.confirm("载入演示数据会替换当前全部记录，是否继续？")) return;
    state.transactions = makeDemoData().map(normalizeTransaction);
    state.deletions = [];
    state.settings = { monthlyBudget: 3500, cycleStartDay: state.settings.cycleStartDay || 1, updatedAt: new Date().toISOString() };
    saveData();
    renderAll();
    showView("home");
    toast("已载入本月演示数据");
  }

  function clearAllData() {
    if (!state.transactions.length && !state.settings.monthlyBudget && Number(state.settings.cycleStartDay) === 1) {
      toast("当前没有数据");
      return;
    }
    if (!window.confirm("确定清除本机全部账目和预算设置吗？此操作无法撤销，建议先备份。")) return;
    state.transactions.forEach((tx) => markDeleted(tx.id));
    state.transactions = [];
    state.settings = { monthlyBudget: 0, cycleStartDay: 1, updatedAt: new Date().toISOString() };
    saveData();
    clearPendingPreview();
    renderAll();
    scheduleCloudSync();
    toast("本机数据已清除");
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function backupDate() {
    const d = new Date();
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  }

  function exportJson() {
    const payload = {
      app: "随手账",
      version: 2,
      exportedAt: new Date().toISOString(),
      settings: state.settings,
      transactions: state.transactions,
      deletions: state.deletions
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }), `随手账-备份-${backupDate()}.json`);
    toast("备份文件已生成");
  }

  function csvCell(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    if (!state.transactions.length) {
      toast("还没有可导出的记录");
      return;
    }
    const header = ["类型", "金额", "商户/来源", "分类", "支付账户", "日期时间", "备注", "来源"];
    const sourceMap = { manual: "手动", ocr: "截图识别", shortcut: "快捷指令", import: "账单导入" };
    const rows = [...state.transactions]
      .sort((a, b) => toDate(a.occurredAt) - toDate(b.occurredAt))
      .map((tx) => [
        tx.type === "income" ? "收入" : "支出",
        tx.amount.toFixed(2),
        tx.merchant,
        tx.category,
        tx.account,
        toDatetimeLocal(tx.occurredAt).replace("T", " "),
        tx.note,
        sourceMap[tx.source] || tx.source
      ].map(csvCell).join(","));
    const csv = `\ufeff${header.map(csvCell).join(",")}\r\n${rows.join("\r\n")}`;
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `随手账-明细-${backupDate()}.csv`);
    toast("表格已导出");
  }

  function restoreJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(String(reader.result));
        const items = Array.isArray(payload) ? payload : payload.transactions;
        if (!Array.isArray(items)) throw new Error("缺少 transactions");
        const existingIds = new Set(state.transactions.map((tx) => tx.id));
        let added = 0;
        items.forEach((raw) => {
          if (!raw || !(Number(raw.amount) > 0) || !raw.merchant) return;
          const tx = normalizeTransaction(raw);
          if (existingIds.has(tx.id)) return;
          state.transactions.push(tx);
          existingIds.add(tx.id);
          added += 1;
        });
        if (Array.isArray(payload.deletions)) {
          const deleted = new Set(state.deletions.map((item) => item.id));
          payload.deletions.forEach((item) => {
            if (item?.id && !deleted.has(item.id)) {
              state.deletions.push({ id: item.id, deletedAt: item.deletedAt || new Date().toISOString() });
              deleted.add(item.id);
            }
          });
        }
        if (!state.settings.monthlyBudget && payload.settings?.monthlyBudget) {
          state.settings.monthlyBudget = Number(payload.settings.monthlyBudget) || 0;
          state.settings.updatedAt = new Date().toISOString();
        }
        if (Number(state.settings.cycleStartDay) === 1 && payload.settings?.cycleStartDay) {
          state.settings.cycleStartDay = Math.max(1, Math.min(31, Number(payload.settings.cycleStartDay) || 1));
          state.settings.updatedAt = new Date().toISOString();
          state.selectedMonth = currentPeriodAnchor();
        }
        saveData();
        renderAll();
        scheduleCloudSync();
        toast(`已合并恢复 ${added} 笔记录`);
      } catch (error) {
        console.warn(error);
        toast("备份文件无法读取，请确认文件格式");
      } finally {
        $("#jsonInput").value = "";
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function importCellText(value) {
    if (value instanceof Date && !Number.isNaN(value.getTime())) return toDatetimeLocal(value).replace("T", " ");
    return String(value ?? "").trim();
  }

  function parseBillDateTime(dateValue, timeValue) {
    let year;
    let month;
    let day;
    let hour = 0;
    let minute = 0;
    let second = 0;
    if (dateValue instanceof Date && !Number.isNaN(dateValue.getTime())) {
      year = dateValue.getFullYear();
      month = dateValue.getMonth() + 1;
      day = dateValue.getDate();
      hour = dateValue.getHours();
      minute = dateValue.getMinutes();
      second = dateValue.getSeconds();
    } else if (typeof dateValue === "number" && window.XLSX?.SSF?.parse_date_code) {
      const parsed = window.XLSX.SSF.parse_date_code(dateValue);
      if (!parsed) return null;
      year = parsed.y;
      month = parsed.m;
      day = parsed.d;
      hour = parsed.H || 0;
      minute = parsed.M || 0;
      second = Math.floor(parsed.S || 0);
    } else {
      const text = String(dateValue ?? "").trim();
      const match = text.match(/(\d{4})\s*[年./-]\s*(\d{1,2})\s*[月./-]\s*(\d{1,2})/);
      if (!match) return null;
      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);
      const inlineTime = text.match(/(\d{1,2})\s*:\s*(\d{1,2})(?:\s*:\s*(\d{1,2}))?/);
      if (inlineTime) {
        hour = Number(inlineTime[1]);
        minute = Number(inlineTime[2]);
        second = Number(inlineTime[3] || 0);
      }
    }

    if (timeValue instanceof Date && !Number.isNaN(timeValue.getTime())) {
      hour = timeValue.getHours();
      minute = timeValue.getMinutes();
      second = timeValue.getSeconds();
    } else if (typeof timeValue === "number" && timeValue >= 0 && timeValue < 1) {
      const totalSeconds = Math.round(timeValue * 86400);
      hour = Math.floor(totalSeconds / 3600) % 24;
      minute = Math.floor(totalSeconds / 60) % 60;
      second = totalSeconds % 60;
    } else if (String(timeValue ?? "").trim()) {
      const match = String(timeValue).trim().match(/(\d{1,2})\s*:\s*(\d{1,2})(?:\s*:\s*(\d{1,2}))?/);
      if (match) {
        hour = Number(match[1]);
        minute = Number(match[2]);
        second = Number(match[3] || 0);
      }
    }
    const date = new Date(year, month - 1, day, hour, minute, second);
    return Number.isNaN(date.getTime()) || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day ? null : date;
  }

  function mapImportCategory(rawCategory, secondary, merchant, type) {
    const normalized = normalizeForSearch(rawCategory);
    const aliases = {
      "餐饮": "餐饮", "交通": "交通", "购物": "购物", "住房": "居住", "居住": "居住",
      "休闲娱乐": "娱乐", "娱乐": "娱乐", "医疗健康": "医疗", "医疗": "医疗",
      "学习": "学习", "教育": "学习", "通讯": "通讯", "人情": "人情", "人情往来": "人情",
      "工资": "工资", "薪资": "工资", "退款": "退款", "兼职": "兼职", "理财": "理财", "红包": "红包"
    };
    let category = aliases[rawCategory] || aliases[normalized] || classifyText(`${rawCategory} ${secondary} ${merchant}`)?.category || "其他";
    if (!CATEGORIES[type].some((item) => item.name === category)) category = "其他";
    return category;
  }

  function mapImportAccount(rawAccount) {
    const value = String(rawAccount || "").trim();
    if (!value) return "其他";
    if (/(微信|零钱)/.test(value)) return "微信支付";
    if (/(支付宝|余额宝|花呗)/.test(value)) return "支付宝";
    if (/(银行|信用卡|储蓄卡|借记卡)/.test(value)) return "银行卡";
    if (/云闪付/.test(value)) return "云闪付";
    if (/现金/.test(value)) return "现金";
    return value.slice(0, 30);
  }

  function billFingerprint(tx) {
    const date = toDate(tx.occurredAt);
    return [dateKey(date), pad(date.getHours()), pad(date.getMinutes()), tx.type, Number(tx.amount).toFixed(2), normalizeForSearch(tx.merchant)].join("|");
  }

  function findHeaderIndex(headers, aliases) {
    return headers.findIndex((header) => aliases.includes(normalizeForSearch(header)));
  }

  function findBillSheet(workbook) {
    const names = workbook.SheetNames;
    const preferred = names.find((name) => /收支账单|收支明细|账单/.test(name) && !/内部|转账/.test(name));
    const ordered = preferred ? [preferred, ...names.filter((name) => name !== preferred)] : names;
    for (const name of ordered) {
      const rows = window.XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, raw: true, defval: "" });
      const headers = (rows[0] || []).map(importCellText);
      const dateIndex = findHeaderIndex(headers, ["日期", "交易日期", "记账日期"]);
      const typeIndex = findHeaderIndex(headers, ["类型", "收支类型"]);
      const amountIndex = findHeaderIndex(headers, ["金额", "交易金额", "金额(元)", "金额（元）", "金额元"]);
      if (dateIndex >= 0 && typeIndex >= 0 && amountIndex >= 0) return { name, rows, headers };
    }
    return null;
  }

  function parseBillWorkbook(workbook, fileName) {
    const selected = findBillSheet(workbook);
    if (!selected) throw new Error("没有找到包含“日期、类型、金额”的工作表");
    const { name: sheetName, rows, headers } = selected;
    const indexes = {
      date: findHeaderIndex(headers, ["日期", "交易日期", "记账日期"]),
      time: findHeaderIndex(headers, ["时间", "交易时间"]),
      type: findHeaderIndex(headers, ["类型", "收支类型"]),
      amount: findHeaderIndex(headers, ["金额", "交易金额", "金额(元)", "金额（元）", "金额元"]),
      category: findHeaderIndex(headers, ["一级分类", "分类", "类别"]),
      secondary: findHeaderIndex(headers, ["二级分类", "子分类"]),
      tag: findHeaderIndex(headers, ["标签"]),
      account: findHeaderIndex(headers, ["账户", "支付账户", "资金账户"]),
      include: findHeaderIndex(headers, ["计入收支"]),
      budget: findHeaderIndex(headers, ["计入预算"]),
      ledger: findHeaderIndex(headers, ["所属账本", "账本"]),
      note: findHeaderIndex(headers, ["备注", "商户", "商品说明"])
    };
    const cell = (row, index) => index >= 0 ? row[index] : "";
    const existing = new Set(state.transactions.map(billFingerprint));
    const incoming = new Set();
    const previewRows = [];
    let dataRows = 0;

    rows.slice(1).forEach((row, rowOffset) => {
      if (!row || !row.some((value) => importCellText(value))) return;
      dataRows += 1;
      const rowNumber = rowOffset + 2;
      const typeText = normalizeForSearch(cell(row, indexes.type));
      const amountNumber = Number(String(cell(row, indexes.amount) ?? "").replace(/[¥￥,\s]/g, ""));
      const note = importCellText(cell(row, indexes.note));
      const secondary = importCellText(cell(row, indexes.secondary));
      const categoryText = importCellText(cell(row, indexes.category));
      const includeText = normalizeForSearch(cell(row, indexes.include));
      const basePreview = {
        rowNumber,
        merchant: (note || secondary || categoryText || "导入账单").slice(0, 60),
        amount: Number.isFinite(amountNumber) ? Math.abs(amountNumber) : 0,
        type: /收入|入账/.test(typeText) ? "income" : "expense",
        occurredAt: null
      };
      const skipRow = (reason) => previewRows.push({ ...basePreview, status: "invalid", reason });
      if (includeText === "否" || includeText === "不计入") {
        skipRow("原账单标记为不计入收支");
        return;
      }
      if (!(basePreview.amount > 0)) {
        skipRow("金额为 0 或无效");
        return;
      }
      if (!/支出|收入|入账/.test(typeText)) {
        skipRow("无法识别收支类型");
        return;
      }
      const occurred = parseBillDateTime(cell(row, indexes.date), cell(row, indexes.time));
      if (!occurred) {
        skipRow("日期时间格式无效");
        return;
      }
      const type = /收入|入账/.test(typeText) ? "income" : "expense";
      const merchant = basePreview.merchant;
      const category = mapImportCategory(categoryText, secondary, merchant, type);
      const account = mapImportAccount(cell(row, indexes.account));
      const tag = importCellText(cell(row, indexes.tag));
      const book = importCellText(cell(row, indexes.ledger));
      const noteParts = ["咔皮账单导入"];
      if (categoryText) noteParts.push(`原分类：${categoryText}${secondary && secondary !== categoryText ? ` / ${secondary}` : ""}`);
      if (tag) noteParts.push(`标签：${tag}`);
      if (book) noteParts.push(`账本：${book}`);
      if (note && note !== merchant) noteParts.push(`原备注：${note}`);
      const transaction = normalizeTransaction({
        id: uid(),
        type,
        amount: Math.round(basePreview.amount * 100) / 100,
        merchant,
        category,
        account,
        occurredAt: occurred.toISOString(),
        note: noteParts.join("；").slice(0, 200),
        source: "import",
        createdAt: new Date().toISOString()
      });
      const fingerprint = billFingerprint(transaction);
      if (existing.has(fingerprint) || incoming.has(fingerprint)) {
        previewRows.push({ ...basePreview, occurredAt: transaction.occurredAt, category, account, transaction, status: "duplicate", reason: "日期、时间、金额和商户与已有记录相同" });
      } else {
        incoming.add(fingerprint);
        previewRows.push({ ...basePreview, occurredAt: transaction.occurredAt, category, account, transaction, status: "new", reason: "可导入" });
      }
    });

    return {
      fileName,
      sheetName,
      ignoredSheets: workbook.SheetNames.filter((name) => name !== sheetName),
      dataRows,
      rows: previewRows,
      newRows: previewRows.filter((row) => row.status === "new"),
      duplicateRows: previewRows.filter((row) => row.status === "duplicate"),
      invalidRows: previewRows.filter((row) => row.status === "invalid")
    };
  }

  function renderBillImportPreview() {
    const data = state.billImport;
    if (!data) return;
    const skipped = data.duplicateRows.length + data.invalidRows.length;
    const statusText = { new: "可导入", duplicate: "跳过·重复", invalid: "跳过·无效" };
    const rowsHtml = data.rows.map((row) => {
      const date = row.occurredAt ? toDate(row.occurredAt) : null;
      const dateLabel = date ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}` : "日期无效";
      const category = row.category || (row.status === "invalid" ? "—" : "其他");
      return `
        <div class="bill-preview-row ${row.status === "new" ? "" : "skipped"}">
          <div class="bill-preview-main"><strong>${escapeHtml(row.merchant)}</strong><span>${escapeHtml(dateLabel)} · 第 ${row.rowNumber} 行</span></div>
          <div class="bill-preview-amount ${row.type === "income" ? "income" : ""}">${row.type === "income" ? "+" : "−"}${money(row.amount)}</div>
          <div class="bill-preview-category"><span>${escapeHtml(category)}${row.account ? ` · ${escapeHtml(row.account)}` : ""}</span><span>${escapeHtml(row.reason || "")}</span></div>
          <span class="bill-preview-status ${row.status}">${statusText[row.status]}</span>
        </div>`;
    }).join("");

    $("#billImportBody").innerHTML = `
      <div class="bill-summary-grid">
        <div class="bill-summary-stat"><span>读取数据</span><strong>${data.dataRows} 条</strong></div>
        <div class="bill-summary-stat"><span>可导入</span><strong>${data.newRows.length} 笔</strong></div>
        <div class="bill-summary-stat"><span>跳过</span><strong>${skipped} 条</strong></div>
      </div>
      <div class="bill-import-note">
        已读取“${escapeHtml(data.sheetName)}”工作表${data.ignoredSheets.length ? `，忽略：${escapeHtml(data.ignoredSheets.join("、"))}` : ""}。重复 ${data.duplicateRows.length} 条、无效 ${data.invalidRows.length} 条；确认后只导入标记为“可导入”的记录，建议导入前先备份账本。
      </div>
      <div class="bill-preview-list">${rowsHtml || '<div class="list-empty">没有可预览的数据</div>'}</div>`;
    $("#confirmBillImportBtn").textContent = `确认导入 ${data.newRows.length} 笔`;
    $("#confirmBillImportBtn").classList.toggle("hidden", !data.newRows.length);
    $("#cancelBillImportBtn").classList.toggle("hidden", !data.newRows.length);
  }

  async function importBillFile(file) {
    if (!file) return;
    if (!window.XLSX) {
      toast("Excel 解析组件未加载，请联网后重试");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast("Excel 文件不能超过 15 MB");
      return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const workbook = window.XLSX.read(buffer, { type: "array", cellDates: true });
      state.billImport = parseBillWorkbook(workbook, file.name);
      renderBillImportPreview();
      openModal("#billImportModal");
    } catch (error) {
      console.warn("账单导入解析失败", error);
      toast(error.message || "无法读取这个 Excel 文件");
    } finally {
      $("#billFileInput").value = "";
    }
  }

  function confirmBillImport() {
    const data = state.billImport;
    if (!data || !data.newRows.length) return;
    const existing = new Set(state.transactions.map(billFingerprint));
    const additions = [];
    data.newRows.forEach((row) => {
      const tx = normalizeTransaction({ ...row.transaction, id: uid(), source: "import", createdAt: new Date().toISOString() });
      const fingerprint = billFingerprint(tx);
      if (existing.has(fingerprint)) return;
      existing.add(fingerprint);
      additions.push(tx);
    });
    state.transactions.push(...additions);
    saveData();
    closeModal($("#billImportModal"));
    state.selectedMonth = currentPeriodAnchor();
    renderAll();
    scheduleCloudSync();
    toast(`已导入 ${additions.length} 笔，跳过 ${data.duplicateRows.length + data.invalidRows.length} 条`);
    showView("home");
  }

  let toastTimer = null;
  function toast(message) {
    const element = $("#toast");
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove("show"), 2600);
  }

  function closeRevealedSwipes(except = null) {
    $$(".swipe-row.revealed").forEach((row) => {
      if (row !== except) {
        row.classList.remove("revealed");
        const foreground = $(".transaction-row", row);
        if (foreground) foreground.style.transform = "";
      }
    });
  }

  function handleSwipeStart(event) {
    if (event.touches.length !== 1) return;
    const row = event.target instanceof Element ? event.target.closest(".swipe-row") : null;
    if (!row) {
      closeRevealedSwipes();
      return;
    }
    closeRevealedSwipes(row);
    const touch = event.touches[0];
    state.swipeGesture = {
      row,
      startX: touch.clientX,
      startY: touch.clientY,
      baseOffset: row.classList.contains("revealed") ? -76 : 0,
      offset: row.classList.contains("revealed") ? -76 : 0,
      horizontal: false
    };
  }

  function handleSwipeMove(event) {
    const gesture = state.swipeGesture;
    if (!gesture || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - gesture.startX;
    const dy = touch.clientY - gesture.startY;
    if (!gesture.horizontal) {
      if (Math.abs(dx) < 7 || Math.abs(dx) <= Math.abs(dy) + 2) return;
      gesture.horizontal = true;
    }
    event.preventDefault();
    gesture.offset = Math.max(-76, Math.min(0, gesture.baseOffset + dx));
    const foreground = $(".transaction-row", gesture.row);
    if (foreground) foreground.style.transform = `translateX(${gesture.offset}px)`;
  }

  function handleSwipeEnd() {
    const gesture = state.swipeGesture;
    if (!gesture) return;
    if (gesture.horizontal) {
      state.suppressClickUntil = Date.now() + 350;
      gesture.row.classList.toggle("revealed", gesture.offset < -38);
      const foreground = $(".transaction-row", gesture.row);
      if (foreground) foreground.style.transform = "";
    }
    state.swipeGesture = null;
  }

  function bindEvents() {
    $("#prevMonth").addEventListener("click", () => {
      state.selectedMonth = new Date(state.selectedMonth.getFullYear(), state.selectedMonth.getMonth() - 1, 1, 12);
      renderAll();
    });
    $("#nextMonth").addEventListener("click", () => {
      state.selectedMonth = new Date(state.selectedMonth.getFullYear(), state.selectedMonth.getMonth() + 1, 1, 12);
      renderAll();
    });
    $("#monthLabel").addEventListener("click", () => {
      state.selectedMonth = currentPeriodAnchor();
      renderAll();
      toast("已回到本月");
    });

    document.addEventListener("click", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const swipeDelete = target.closest("[data-delete-tx-id]");
      if (swipeDelete) {
        deleteTransactionById(swipeDelete.dataset.deleteTxId);
        return;
      }
      const revealedRow = target.closest(".swipe-row.revealed");
      if (revealedRow) {
        closeRevealedSwipes();
        state.suppressClickUntil = Date.now() + 250;
        return;
      }
      if (Date.now() < state.suppressClickUntil) {
        state.suppressClickUntil = 0;
        return;
      }

      const go = target.closest("[data-go]");
      if (go) {
        showView(go.dataset.go);
        return;
      }
      const viewLink = target.closest("[data-view-link]");
      if (viewLink) {
        location.hash = viewLink.dataset.viewLink === "home" ? "" : viewLink.dataset.viewLink;
        showView(viewLink.dataset.viewLink, false);
        return;
      }
      const modalOpener = target.closest("[data-open-modal]");
      if (modalOpener) {
        if (modalOpener.dataset.openModal === "add") openTransactionModal();
        return;
      }
      const close = target.closest("[data-close-modal]");
      if (close) {
        closeModal(close.closest(".modal-backdrop"));
        return;
      }
      const row = target.closest("[data-tx-id]");
      if (row) {
        editTransaction(row.dataset.txId);
        return;
      }
      const category = target.closest("[data-category]");
      if (category) {
        $("#txCategory").value = category.dataset.category;
        $$("#categoryPicker .category-option").forEach((btn) => btn.classList.toggle("active", btn === category));
        return;
      }
      const typeBtn = target.closest("[data-type]");
      if (typeBtn) {
        setFormType(typeBtn.dataset.type);
        return;
      }
      const filter = target.closest("[data-filter]");
      if (filter) {
        state.ledgerFilter = filter.dataset.filter;
        $$("#typeFilters .filter-chip").forEach((btn) => btn.classList.toggle("active", btn === filter));
        renderLedger();
        return;
      }
      const previewAction = target.closest("[data-preview-action]");
      if (previewAction) {
        if (previewAction.dataset.previewAction === "confirm") confirmPendingOcr();
        else editPendingOcr();
        return;
      }
      if (target.classList.contains("modal-backdrop")) closeModal(target);
    });

    $("#todayAvailableBtn").addEventListener("click", () => {
      state.selectedMonth = currentPeriodAnchor();
      renderAll();
      showView("budget");
    });
    $("#budgetBackBtn").addEventListener("click", () => showView("home"));
    $("#navAdd").addEventListener("click", () => openTransactionModal());
    $("#summaryBtn").addEventListener("click", showSummary);
    $("#statsSummaryBtn").addEventListener("click", showSummary);
    $("#copySummaryBtn").addEventListener("click", copySummary);
    $("#showGuideBtn").addEventListener("click", () => openModal("#guideModal"));
    $("#settingsGuideBtn").addEventListener("click", () => openModal("#guideModal"));
    $("#settingsBtn").addEventListener("click", () => showView("settings"));
    $("#transactionForm").addEventListener("submit", handleTransactionSubmit);
    $("#deleteTxBtn").addEventListener("click", deleteCurrentTransaction);

    $("#searchInput").addEventListener("input", (event) => {
      state.ledgerSearch = event.target.value;
      renderLedger();
    });

    $("#parseTextBtn").addEventListener("click", () => handleRecognizedText($("#ocrText").value, { source: "ocr" }));
    $("#readClipboardBtn").addEventListener("click", readClipboardAndParse);
    $("#readClipboardImageBtn").addEventListener("click", readClipboardImage);
    $("#imageInput").addEventListener("change", (event) => recognizeImage(event.target.files?.[0]));
    $("#removeImageBtn").addEventListener("click", removeImage);

    $("#saveBudgetBtn").addEventListener("click", () => {
      const value = Number($("#budgetInput").value);
      if (value < 0 || !Number.isFinite(value)) {
        toast("请输入有效的预算金额");
        return;
      }
      state.settings.monthlyBudget = Math.round(value * 100) / 100;
      state.settings.updatedAt = new Date().toISOString();
      saveData();
      renderAll();
      scheduleCloudSync();
      toast(value > 0 ? `月预算已设为 ${money(value)}` : "已取消月预算");
    });
    $("#saveCycleBtn").addEventListener("click", () => {
      const cycleStartDay = Math.max(1, Math.min(31, Number($("#cycleStartInput").value) || 1));
      state.settings.cycleStartDay = cycleStartDay;
      state.settings.updatedAt = new Date().toISOString();
      state.selectedMonth = currentPeriodAnchor(new Date(), cycleStartDay);
      saveData();
      renderAll();
      scheduleCloudSync();
      toast(`每月账单起始日已设为 ${cycleStartDay} 日`);
    });
    $("#syncForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      if (state.sync.syncing) return;
      const token = $("#syncTokenInput").value.trim();
      if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) {
        toast("请输入完整的同步密钥");
        return;
      }
      state.sync.token = token;
      state.sync.lastError = null;
      saveSyncConfig();
      renderAll();
      const ok = await syncWithCloud({ silent: false });
      if (ok) toast("云同步已连接，主屏幕与快捷指令将自动合并");
    });
    $("#pasteSyncTokenBtn").addEventListener("click", async () => {
      try {
        const value = (await navigator.clipboard.readText()).trim();
        if (!/^[A-Za-z0-9_-]{20,}$/.test(value)) {
          toast("剪贴板里不是有效的同步密钥");
          return;
        }
        const input = $("#syncTokenInput");
        input.value = value;
        input.blur();
        toast("同步密钥已粘贴，请点“连接并同步”");
      } catch (error) {
        console.warn("读取剪贴板密钥失败", error);
        toast("无法读取剪贴板，请长按输入框手动粘贴");
      }
    });
    $("#syncNowBtn").addEventListener("click", () => syncWithCloud({ silent: false }));
    $("#disconnectSyncBtn").addEventListener("click", () => {
      if (!state.sync.token) return;
      if (!window.confirm("断开后这台设备不再自动同步，云端账本不会被删除。确定断开吗？")) return;
      state.sync.token = "";
      state.sync.lastSyncAt = null;
      state.sync.lastError = null;
      state.sync.account = null;
      state.sync.invite = null;
      saveSyncConfig();
      renderAll();
      toast("本设备已断开云同步");
    });
    $("#openAccountManagerBtn").addEventListener("click", openAccountManager);
    $("#openUsageModalBtn").addEventListener("click", openUsageDashboard);
    $("#refreshUsageBtn").addEventListener("click", loadUsageDashboard);
    $("#createAccountForm").addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = $("#createAccountBtn");
      const name = $("#newAccountName").value.trim();
      if (!name) {
        toast("请输入账号名称");
        return;
      }
      button.disabled = true;
      try {
        const data = await adminApi("/api/admin/accounts", { method: "POST", body: { name } });
        $("#createAccountForm").reset();
        showAccountInvite(data.account.name, data.token);
        await loadAdminAccounts();
        toast("朋友账号已创建，请复制密钥给朋友");
      } catch (error) {
        console.warn("创建账号失败", error);
        toast(error.message || "创建账号失败");
      } finally {
        button.disabled = false;
      }
    });
    $("#accountList").addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest("[data-account-action]") : null;
      if (button) handleAccountAction(button);
    });
    $("#copyAccountInviteBtn").addEventListener("click", async () => {
      if (!state.sync.invite) return;
      const invite = `随手账地址：https://tttt01328.github.io/suishouzhang/\n\n同步密钥：${state.sync.invite.token}\n\n使用步骤：在 iPhone Safari 打开地址 → 添加到主屏幕 → 打开随手账 → 设置 → 云同步 → 粘贴密钥 → 连接并同步。`;
      const ok = await copyText(invite);
      toast(ok ? "邀请内容已复制，可发送给朋友" : "复制失败，请长按密钥手动复制");
    });
    $("#hideAccountTokenBtn").addEventListener("click", () => {
      state.sync.invite = null;
      $("#newAccountTokenBox").classList.add("hidden");
      toast("密钥已隐藏");
    });
    $("#exportJsonBtn").addEventListener("click", exportJson);
    $("#exportCsvBtn").addEventListener("click", exportCsv);
    $("#importBillBtn").addEventListener("click", () => $("#billFileInput").click());
    $("#billFileInput").addEventListener("change", (event) => importBillFile(event.target.files?.[0]));
    $("#confirmBillImportBtn").addEventListener("click", confirmBillImport);
    $("#cancelBillImportBtn").addEventListener("click", () => closeModal($("#billImportModal")));
    $("#importJsonBtn").addEventListener("click", () => $("#jsonInput").click());
    $("#jsonInput").addEventListener("change", (event) => restoreJsonFile(event.target.files?.[0]));
    $("#demoDataBtn").addEventListener("click", loadDemoData);
    $("#clearDataBtn").addEventListener("click", clearAllData);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeModal();
    });
    document.addEventListener("touchstart", handleSwipeStart, { passive: true });
    document.addEventListener("touchmove", handleSwipeMove, { passive: false });
    document.addEventListener("touchend", handleSwipeEnd, { passive: true });
    document.addEventListener("touchcancel", handleSwipeEnd, { passive: true });
    window.addEventListener("hashchange", () => {
      const hash = location.hash.slice(1);
      showView(hash || "home", false);
    });
    window.addEventListener("online", () => scheduleCloudSync(100));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || !state.sync.token) return;
      const last = state.sync.lastSyncAt ? new Date(state.sync.lastSyncAt).getTime() : 0;
      if (Date.now() - last > 15000) syncWithCloud({ silent: true });
    });
  }

  async function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    try {
      await navigator.serviceWorker.register("./service-worker.js");
    } catch (error) {
      console.warn("离线缓存注册失败", error);
    }
  }

  function init() {
    loadData();
    loadSyncConfig();
    state.selectedMonth = currentPeriodAnchor();
    bindEvents();
    renderAll();
    updateGuideUrl();
    const initialHash = location.hash.slice(1);
    showView(initialHash || "home", false);
    processShortcutUrl();
    registerServiceWorker();
    if (state.sync.token) setTimeout(() => syncWithCloud({ silent: true }), 250);

    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then((persisted) => {
        if (!persisted && state.transactions.length) $("#storageHint").textContent = `已保存 ${state.transactions.length} 笔 · 请定期备份`;
      }).catch(() => {});
    }
  }

  window.Suishouzhang = Object.freeze({
    version: "1.10.0",
    parseReceiptText
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
