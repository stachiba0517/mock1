import React, { useEffect, useRef, useState } from 'react';
import './App.css';
import Menu, { ActiveTab, menuItems } from './Menu';
import { trackEvent, trackPage } from './analytics';
import OrderManagement, { OrderIntent } from './OrderManagement';
import Reports from './Reports';
import Pill from './Pill';
import {
  BASE_DATE, LEAD_DAYS,
  inventory, transactions, orders, stockStatuses,
  formatDays, isLate, daysLate, addDays, InventoryItem, StockStatus
} from './data';

type InventoryViewMode = 'quantity' | 'value';
type JudgementFilter = 'all' | 'shortage' | 'over';

const yen = (n: number) => `¥${n.toLocaleString()}`;
const pct = (part: number, whole: number) => `${whole > 0 ? ((part / whole) * 100).toFixed(1) : '0.0'}%`;
const codeOf = (name: string) => inventory.find(i => i.name === name)?.id || '—';
// 発注数の目安：不足数＋1か月分の出庫量（10単位で切り上げ）
const suggestedOrderQty = (s: StockStatus) => Math.max(10, Math.ceil((s.shortageQty + s.dailyUsage * 30) / 10) * 10);
const lastSupplier = (itemName: string) =>
  orders.filter(o => o.type === '発注' && o.itemName === itemName).sort((a, b) => b.orderDate.localeCompare(a.orderDate))[0]?.partner || '';
// 画面は URL の # 以降で管理する（例：#/inventory）。ブラウザの戻る・進むに対応
const tabIds: ActiveTab[] = ['dashboard', 'inventory', 'transactions', 'reports', 'inventory-input', 'orders', 'receiving', 'shipping'];
const tabFromHash = (): ActiveTab => {
  const id = window.location.hash.replace('#', '').replace('/', '') as ActiveTab;
  return tabIds.includes(id) ? id : 'dashboard';
};

// スマホの下のタブは幅が狭いので短い名前にする
const tabLabel: Partial<Record<ActiveTab, string>> = { inventory: '在庫', transactions: '履歴' };

const shortDate = (d: string | null) => (d ? d.slice(5).replace('-', '/') : '—');

const isShortage = (s: StockStatus) => s.judgement === '欠品' || s.judgement === '要発注' || s.judgement === '入荷待ち';

// ホームの1行：左に大きな数字、右にその中身
function KpiRow({ tone, label, value, unit, sub, onClick, children }: {
  tone: 'red' | 'green' | 'purple' | 'blue' | 'gray';
  label: string;
  value: React.ReactNode;
  unit?: string;
  sub?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className={`kpi-row kpi-${tone}`}>
      <button className="kpi-card" onClick={onClick}>
        <span className="kpi-label">{label}</span>
        <span className="kpi-value">{value}{unit && <small>{unit}</small>}</span>
        {sub && <span className="kpi-sub">{sub}</span>}
      </button>
      <div className="kpi-body">{children}</div>
    </section>
  );
}

function MovementForm({ kind, onCancel }: { kind: '入荷' | '出荷'; onCancel: () => void }) {
  return (
    <div className="page">
      <h2>{kind}入力</h2>
      <div className="form">
        <div className="form-grid">
          <label>品目 *
            <select>
              <option value="">選択してください</option>
              {inventory.map(item => (
                <option key={item.id} value={item.id}>{item.id} {item.name}</option>
              ))}
            </select>
          </label>
          <label>数量 *
            <input type="number" min="1" />
          </label>
          {kind === '入荷' ? (
            <label>単価
              <input type="number" min="0" />
            </label>
          ) : (
            <label>出荷先
              <input type="text" />
            </label>
          )}
          <label>{kind}日
            <input type="date" />
          </label>
          <label>参照番号
            <input type="text" placeholder={kind === '入荷' ? 'PO-2025-001' : 'SO-2025-001'} />
          </label>
          <label>担当者
            <input type="text" />
          </label>
        </div>
        <label>備考
          <textarea rows={2} />
        </label>
        <div className="form-actions">
          <button onClick={onCancel}>キャンセル</button>
          <button className="primary" onClick={() => trackEvent('register', { form: kind === '入荷' ? 'receiving' : 'shipping' })}>登録</button>
        </div>
      </div>
    </div>
  );
}

function InventoryForm({ item, onCancel }: { item: InventoryItem | null; onCancel: () => void }) {
  return (
    <div className="page">
      <h2>{item ? '在庫編集' : '在庫登録'}</h2>
      <div className="form">
        <div className="form-grid">
          <label>品目コード *
            <input type="text" defaultValue={item?.id || ''} />
          </label>
          <label>品名 *
            <input type="text" defaultValue={item?.name || ''} />
          </label>
          <label>区分 *
            <select defaultValue={item?.category || ''}>
              <option value="">選択してください</option>
              <option value="原材料">原材料</option>
              <option value="部品">部品</option>
              <option value="完成品">完成品</option>
              <option value="工具">工具</option>
              <option value="消耗品">消耗品</option>
            </select>
          </label>
          <label>保管場所 *
            <input type="text" defaultValue={item?.location || ''} />
          </label>
          <label>在庫数 *
            <input type="number" min="0" defaultValue={item?.stock ?? ''} />
          </label>
          <label>最低在庫数 *
            <input type="number" min="0" defaultValue={item?.minStock ?? ''} />
          </label>
          <label>原価 *
            <input type="number" min="0" defaultValue={item?.costPrice ?? ''} />
          </label>
          <label>売価 *
            <input type="number" min="0" defaultValue={item?.sellingPrice ?? ''} />
          </label>
        </div>
        <div className="form-actions">
          <button onClick={onCancel}>キャンセル</button>
          <button className="primary" onClick={() => trackEvent('register', { form: item ? 'inventory_edit' : 'inventory_new' })}>{item ? '更新' : '登録'}</button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTabState] = useState<ActiveTab>(tabFromHash);
  const mainRef = useRef<HTMLElement>(null);

  // 画面切替は URL を変えるだけ。実際の切替は hashchange で行う
  const setActiveTab = (tab: ActiveTab) => {
    if (tabFromHash() !== tab) window.location.hash = '/' + tab;
  };

  useEffect(() => {
    const onHashChange = () => {
      const tab = tabFromHash();
      setActiveTabState(tab);
      if (tab !== 'orders') setOrderIntent(null);
      mainRef.current?.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  const [searchTerm, setSearchTerm] = useState('');
  const [judgementFilter, setJudgementFilter] = useState<JudgementFilter>('all');
  const [transactionFilter, setTransactionFilter] = useState('all');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [inventoryViewMode, setInventoryViewMode] = useState<InventoryViewMode>('quantity');
  const [selectedYearMonth, setSelectedYearMonth] = useState('2025-01');
  const [orderIntent, setOrderIntent] = useState<OrderIntent | null>(null);

  const navigate = (tab: ActiveTab) => {
    setOrderIntent(null);
    setActiveTab(tab);
  };

  const openOrder = (intent: OrderIntent) => {
    setOrderIntent(intent);
    setActiveTab('orders');
  };

  const startPurchase = (s: StockStatus) => openOrder({
    kind: 'new',
    draft: {
      type: '発注',
      itemName: s.item.name,
      quantity: String(suggestedOrderQty(s)),
      unitPrice: String(s.item.costPrice),
      partner: lastSupplier(s.item.name),
      deliveryDate: addDays(BASE_DATE, LEAD_DAYS)
    }
  });

  useEffect(() => {
    const title = activeTab === 'inventory-input' ? '在庫登録・編集' : menuItems.find(m => m.id === activeTab)?.label || activeTab;
    trackPage(activeTab, title);
  }, [activeTab]);

  // ホームの指標
  const totalValue = stockStatuses.reduce((s, x) => s + x.value, 0);
  const shortage = stockStatuses.filter(isShortage).sort((a, b) => a.daysLeft - b.daysLeft);
  const needAction = shortage.filter(s => s.judgement !== '入荷待ち');
  const over = stockStatuses.filter(s => s.judgement === '過剰').sort((a, b) => b.value - a.value);
  const excessValue = over.reduce((s, x) => s + x.excessValue, 0);
  const totalStock = inventory.reduce((s, i) => s + i.stock, 0);
  const valueByCategory = Array.from(new Set(inventory.map(i => i.category)))
    .map(category => {
      const rows = stockStatuses.filter(x => x.item.category === category);
      return {
        category,
        value: rows.reduce((s, x) => s + x.value, 0),
        excess: rows.reduce((s, x) => s + x.excessValue, 0)
      };
    })
    .sort((a, b) => b.value - a.value);
  const maxCategoryValue = Math.max(...valueByCategory.map(c => c.value));
  const openOrders = orders
    .filter(o => o.status === '未処理' || o.status === '処理中')
    .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
  const lateOrders = openOrders.filter(isLate);
  const upcomingOrders = openOrders.filter(o => !isLate(o));

  const term = searchTerm.toLowerCase();
  const filteredStatuses = stockStatuses.filter(s =>
    (s.item.name.toLowerCase().includes(term) || s.item.id.toLowerCase().includes(term)) &&
    (judgementFilter === 'all' ||
      (judgementFilter === 'shortage' && isShortage(s)) ||
      (judgementFilter === 'over' && s.judgement === '過剰'))
  );

  const filteredTransactions = transactions.filter(t =>
    (transactionFilter === 'all' || t.type === transactionFilter) &&
    t.date.startsWith(selectedYearMonth)
  );

  const shiftMonth = (diff: number) => {
    const [year, month] = selectedYearMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + diff, 1);
    setSelectedYearMonth(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`);
  };

  const [ymYear, ymMonth] = selectedYearMonth.split('-');
  const yearMonthLabel = `${ymYear}年${parseInt(ymMonth)}月`;

  const goInventory = (filter: JudgementFilter, mode: InventoryViewMode = 'quantity') => {
    setJudgementFilter(filter);
    setInventoryViewMode(mode);
    setActiveTab('inventory');
  };

  return (
    <div className="app">
      <header className="header">
        <h1>在庫管理システム</h1>
        <div className="user-menu-container">
          <button className="user-button" onClick={() => setIsUserMenuOpen(v => !v)}>
            橘真弥 ▾
          </button>
          {isUserMenuOpen && (
            <div className="user-menu">
              <button>個人設定</button>
              <button>パスワード変更</button>
              <button onClick={() => setIsUserMenuOpen(false)}>ログアウト</button>
            </div>
          )}
        </div>
      </header>

      <div className="body">
        <Menu activeTab={activeTab} setActiveTab={navigate} />

        <main className="main" ref={mainRef}>
          {activeTab === 'dashboard' && (
            <div className="page">
              <div className="page-head">
                <h2>ホーム</h2>
                <span className="note">基準日 {BASE_DATE}</span>
              </div>

              <KpiRow
                tone={needAction.length > 0 ? 'red' : 'green'}
                label="欠品・要発注"
                value={needAction.length}
                unit="品目"
                sub={`ほかに入荷待ち ${shortage.length - needAction.length} 品目`}
                onClick={() => goInventory('shortage')}
              >
                <table className="table cards">
                  <thead>
                    <tr>
                      <th>判定</th>
                      <th>品目コード</th>
                      <th>品名</th>
                      <th>棚</th>
                      <th className="num">在庫</th>
                      <th className="num">不足数</th>
                      <th className="num">残り日数</th>
                      <th className="num">入荷予定</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {shortage.map(s => (
                      <tr key={s.item.id}>
                        <td data-label="判定" className="badge"><Pill label={s.judgement} /></td>
                        <td data-label="品目コード">{s.item.id}</td>
                        <td data-label="品名" className="wrap strong title">{s.item.name}</td>
                        <td data-label="棚">{s.item.location}</td>
                        <td data-label="在庫" className="num">{s.item.stock.toLocaleString()}</td>
                        <td data-label="不足数" className={`num ${s.shortageQty > 0 ? 'minus strong' : ''}`}>{s.shortageQty > 0 ? s.shortageQty.toLocaleString() : '—'}</td>
                        <td data-label="残り日数" className={`num ${s.daysLeft < LEAD_DAYS ? 'minus' : ''}`}>{s.item.stock === 0 ? '欠品中' : formatDays(s.daysLeft)}</td>
                        <td data-label="入荷予定" className="num">{s.incomingQty > 0 ? `${s.incomingQty}（${shortDate(s.incomingDate)}）` : '—'}</td>
                        <td className="actions">
                          {s.judgement !== '入荷待ち' && (
                            <button className="link" onClick={() => startPurchase(s)}>発注する（{suggestedOrderQty(s).toLocaleString()}）</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {shortage.length === 0 && (
                      <tr><td colSpan={9} className="empty">欠品しそうな品目はありません</td></tr>
                    )}
                  </tbody>
                </table>
              </KpiRow>

              <KpiRow
                tone={lateOrders.length > 0 ? 'red' : 'green'}
                label="納期遅れ"
                value={lateOrders.length}
                unit="件"
                sub={`出荷 ${lateOrders.filter(o => o.type === '受注').length} 件 / 入荷 ${lateOrders.filter(o => o.type === '発注').length} 件`}
                onClick={() => navigate('orders')}
              >
                <table className="table cards">
                  <thead>
                    <tr>
                      <th>区分</th>
                      <th>注文番号</th>
                      <th>顧客・仕入先</th>
                      <th>品名</th>
                      <th className="num">数量</th>
                      <th>納期</th>
                      <th className="num">遅れ</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lateOrders.map(o => (
                      <tr key={o.id}>
                        <td data-label="区分" className="badge"><Pill label={o.type === '受注' ? '出荷' : '入荷'} /></td>
                        <td data-label="注文番号">{o.orderNumber}</td>
                        <td data-label="顧客・仕入先" className="wrap strong title">{o.partner}</td>
                        <td data-label="品名" className="wrap">{codeOf(o.itemName)} {o.itemName}</td>
                        <td data-label="数量" className="num">{o.quantity.toLocaleString()}</td>
                        <td data-label="納期">{shortDate(o.deliveryDate)}</td>
                        <td data-label="遅れ" className="num minus strong">{daysLate(o)}日</td>
                        <td className="actions"><button className="link" onClick={() => openOrder({ kind: 'edit', orderId: o.id })}>開く</button></td>
                      </tr>
                    ))}
                    {lateOrders.length === 0 && (
                      <tr><td colSpan={8} className="empty">納期遅れはありません</td></tr>
                    )}
                  </tbody>
                </table>
              </KpiRow>

              <KpiRow
                tone="purple"
                label="余分な在庫"
                value={yen(excessValue)}
                sub={`在庫金額の ${pct(excessValue, totalValue)}・${over.length} 品目`}
                onClick={() => goInventory('over')}
              >
                <table className="table cards">
                  <thead>
                    <tr>
                      <th>品目コード</th>
                      <th>品名</th>
                      <th className="num">在庫</th>
                      <th className="num">月の出庫</th>
                      <th className="num">何か月分</th>
                      <th className="num">余分な数</th>
                      <th className="num">余分な金額</th>
                    </tr>
                  </thead>
                  <tbody>
                    {over.map(s => (
                      <tr key={s.item.id}>
                        <td data-label="品目コード">{s.item.id}</td>
                        <td data-label="品名" className="wrap strong title">{s.item.name}</td>
                        <td data-label="在庫" className="num">{s.item.stock.toLocaleString()}</td>
                        <td data-label="月の出庫" className="num">{Math.round(s.dailyUsage * 30).toLocaleString()}</td>
                        <td data-label="何か月分" className="num">{(s.daysLeft / 30).toFixed(1)}か月</td>
                        <td data-label="余分な数" className="num">{s.excessQty.toLocaleString()}</td>
                        <td data-label="余分な金額" className="num excess strong">{yen(s.excessValue)}</td>
                      </tr>
                    ))}
                    {over.length === 0 && (
                      <tr><td colSpan={7} className="empty">余分な在庫はありません</td></tr>
                    )}
                  </tbody>
                </table>
              </KpiRow>

              <KpiRow
                tone="blue"
                label="在庫金額"
                value={yen(totalValue)}
                sub={`${inventory.length} 品目・${totalStock.toLocaleString()} 個`}
                onClick={() => goInventory('all', 'value')}
              >
                <div className="stack">
                  <div className="stack-seg stack-blue" style={{ width: pct(totalValue - excessValue, totalValue) }} />
                  <div className="stack-seg stack-purple" style={{ width: pct(excessValue, totalValue) }} />
                </div>
                <div className="stack-legend">
                  <span><i className="stack-blue" />必要な在庫 {yen(totalValue - excessValue)}（{pct(totalValue - excessValue, totalValue)}）</span>
                  <span><i className="stack-purple" />余分な在庫 {yen(excessValue)}（{pct(excessValue, totalValue)}）</span>
                </div>
                <table className="table cards">
                  <thead>
                    <tr><th>区分</th><th className="num">在庫金額</th><th>構成比</th><th className="num">うち余分</th></tr>
                  </thead>
                  <tbody>
                    {valueByCategory.map(c => (
                      <tr key={c.category}>
                        <td data-label="区分" className="title">{c.category}</td>
                        <td data-label="在庫金額" className="num">{yen(c.value)}</td>
                        <td data-label="構成比">
                          <span className="meter"><span style={{ width: pct(c.value, maxCategoryValue) }} /></span>
                          {pct(c.value, totalValue)}
                        </td>
                        <td data-label="うち余分" className={`num ${c.excess > 0 ? 'excess' : ''}`}>{c.excess > 0 ? yen(c.excess) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </KpiRow>

              <KpiRow
                tone="gray"
                label="今後の入荷・出荷"
                value={upcomingOrders.length}
                unit="件"
                sub={`入荷 ${upcomingOrders.filter(o => o.type === '発注').length} 件 / 出荷 ${upcomingOrders.filter(o => o.type === '受注').length} 件`}
                onClick={() => navigate('orders')}
              >
                <table className="table cards">
                  <thead>
                    <tr><th>納期</th><th>区分</th><th>注文番号</th><th>顧客・仕入先</th><th>品名</th><th className="num">数量</th></tr>
                  </thead>
                  <tbody>
                    {upcomingOrders.map(o => (
                      <tr key={o.id}>
                        <td data-label="納期">{shortDate(o.deliveryDate)}</td>
                        <td data-label="区分" className="badge"><Pill label={o.type === '発注' ? '入荷' : '出荷'} /></td>
                        <td data-label="注文番号">{o.orderNumber}</td>
                        <td data-label="顧客・仕入先" className="wrap">{o.partner}</td>
                        <td data-label="品名" className="wrap title">{o.itemName}</td>
                        <td data-label="数量" className="num">{o.quantity.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </KpiRow>
            </div>
          )}

          {activeTab === 'inventory' && (
            <div className="page">
              <div className="page-head">
                <h2>在庫一覧</h2>
                <div className="toolbar">
                  <div className="segmented">
                    <button className={inventoryViewMode === 'quantity' ? 'active' : ''} onClick={() => setInventoryViewMode('quantity')}>数量</button>
                    <button className={inventoryViewMode === 'value' ? 'active' : ''} onClick={() => setInventoryViewMode('value')}>金額</button>
                  </div>
                  <select value={judgementFilter} onChange={(e) => setJudgementFilter(e.target.value as JudgementFilter)}>
                    <option value="all">判定：すべて</option>
                    <option value="shortage">欠品・要発注・入荷待ち</option>
                    <option value="over">過剰</option>
                  </select>
                  <input
                    type="text"
                    placeholder="品名・コードで検索"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <button onClick={() => { setEditingItem(null); setActiveTab('inventory-input'); }}>新規登録</button>
                </div>
              </div>

              <table className="table cards">
                <thead>
                  <tr>
                    <th>判定</th>
                    <th>品目コード</th>
                    <th>品名</th>
                    <th>区分</th>
                    {inventoryViewMode === 'quantity' ? (
                      <><th className="num">在庫</th><th className="num">最低在庫</th><th className="num">残り日数</th><th className="num">入荷予定</th></>
                    ) : (
                      <><th className="num">原価</th><th className="num">売価</th><th className="num">原価計</th><th className="num">売価計</th></>
                    )}
                    <th>保管場所</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStatuses.map(s => {
                    const item = s.item;
                    return (
                      <tr key={item.id}>
                        <td data-label="判定" className="badge"><Pill label={s.judgement} /></td>
                        <td data-label="品目コード">{item.id}</td>
                        <td data-label="品名" className="wrap title">{item.name}</td>
                        <td data-label="区分">{item.category}</td>
                        {inventoryViewMode === 'quantity' ? (
                          <>
                            <td data-label="在庫" className={`num ${item.stock < item.minStock ? 'minus' : ''}`}>{item.stock}</td>
                            <td data-label="最低在庫" className="num">{item.minStock}</td>
                            <td data-label="残り日数" className={`num ${s.daysLeft < LEAD_DAYS ? 'minus strong' : ''}`}>{item.stock === 0 ? '0日' : formatDays(s.daysLeft)}</td>
                            <td data-label="入荷予定" className="num">{s.incomingQty > 0 ? `${s.incomingQty}（${shortDate(s.incomingDate)}）` : '—'}</td>
                          </>
                        ) : (
                          <>
                            <td data-label="原価" className="num">{yen(item.costPrice)}</td>
                            <td data-label="売価" className="num">{yen(item.sellingPrice)}</td>
                            <td data-label="原価計" className="num">{yen(item.stock * item.costPrice)}</td>
                            <td data-label="売価計" className="num">{yen(item.stock * item.sellingPrice)}</td>
                          </>
                        )}
                        <td data-label="保管場所">{item.location}</td>
                        <td className="actions">
                          <button className="link" onClick={() => { setEditingItem(item); setActiveTab('inventory-input'); }}>編集</button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStatuses.length === 0 && (
                    <tr><td colSpan={10} className="empty">該当する品目はありません</td></tr>
                  )}
                </tbody>
                <tfoot>
                  <tr>
                    <td></td>
                    <td></td>
                    <td className="title">合計</td>
                    <td></td>
                    {inventoryViewMode === 'quantity' ? (
                      <>
                        <td data-label="在庫" className="num">{filteredStatuses.reduce((sum, s) => sum + s.item.stock, 0)}</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </>
                    ) : (
                      <>
                        <td></td>
                        <td></td>
                        <td data-label="原価計" className="num">{yen(filteredStatuses.reduce((sum, s) => sum + s.item.stock * s.item.costPrice, 0))}</td>
                        <td data-label="売価計" className="num">{yen(filteredStatuses.reduce((sum, s) => sum + s.item.stock * s.item.sellingPrice, 0))}</td>
                      </>
                    )}
                    <td></td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="page">
              <div className="page-head">
                <h2>入出庫履歴</h2>
                <div className="toolbar">
                  <button onClick={() => shiftMonth(-1)}>&lt;</button>
                  <span className="month">{yearMonthLabel}</span>
                  <button onClick={() => shiftMonth(1)}>&gt;</button>
                  <select value={transactionFilter} onChange={(e) => setTransactionFilter(e.target.value)}>
                    <option value="all">すべて</option>
                    <option value="入庫">入庫</option>
                    <option value="出庫">出庫</option>
                    <option value="調整">調整</option>
                  </select>
                  <button onClick={() => trackEvent('csv_export', { screen: 'transactions' })}>CSV出力</button>
                </div>
              </div>

              <table className="table cards">
                <thead>
                  <tr>
                    <th>日時</th>
                    <th>区分</th>
                    <th>品目コード</th>
                    <th>品名</th>
                    <th className="num">数量</th>
                    <th className="num">金額</th>
                    <th>担当者</th>
                    <th>参照番号</th>
                    <th>摘要</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map(t => (
                    <tr key={t.id}>
                      <td data-label="日時">{t.date} {t.time}</td>
                      <td data-label="区分" className="badge"><Pill label={t.type} /></td>
                      <td data-label="品目コード">{t.itemId}</td>
                      <td data-label="品名" className="wrap title">{t.itemName}</td>
                      <td data-label="数量" className={`num ${t.quantity < 0 ? 'minus' : ''}`}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                      <td data-label="金額" className="num">{yen(Math.abs(t.total))}</td>
                      <td data-label="担当者">{t.operator}</td>
                      <td data-label="参照番号">{t.reference}</td>
                      <td data-label="摘要" className="wrap">{t.reason}</td>
                    </tr>
                  ))}
                  {filteredTransactions.length === 0 && (
                    <tr><td colSpan={9} className="empty">データがありません</td></tr>
                  )}
                </tbody>
              </table>
              <p className="note">{filteredTransactions.length} 件</p>
            </div>
          )}

          {activeTab === 'reports' && <Reports />}

          {activeTab === 'inventory-input' && (
            <InventoryForm
              item={editingItem}
              onCancel={() => { setEditingItem(null); setActiveTab('inventory'); }}
            />
          )}

          {activeTab === 'orders' && <OrderManagement key={JSON.stringify(orderIntent)} intent={orderIntent} />}

          {activeTab === 'receiving' && (
            <MovementForm key="receiving" kind="入荷" onCancel={() => setActiveTab('dashboard')} />
          )}

          {activeTab === 'shipping' && (
            <MovementForm key="shipping" kind="出荷" onCancel={() => setActiveTab('dashboard')} />
          )}
        </main>
      </div>

      {/* スマホでは左のメニューの代わりに、下にタブを出す */}
      <nav className="tabbar">
        {menuItems.map(item => (
          <button key={item.id} className={activeTab === item.id || (item.id === 'inventory' && activeTab === 'inventory-input') ? 'active' : ''} onClick={() => navigate(item.id)}>
            {tabLabel[item.id] || item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
