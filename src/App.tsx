import React, { useEffect, useState } from 'react';
import './App.css';
import Menu, { ActiveTab, menuItems } from './Menu';
import { trackEvent, trackPage } from './analytics';
import OrderManagement from './OrderManagement';
import Reports from './Reports';
import Pill from './Pill';
import {
  BASE_DATE, LEAD_DAYS, OVER_DAYS,
  inventory, transactions, orders, stockStatuses,
  formatDays, isLate, InventoryItem, StockStatus
} from './data';

type InventoryViewMode = 'quantity' | 'value';
type JudgementFilter = 'all' | 'shortage' | 'over';

const yen = (n: number) => `¥${n.toLocaleString()}`;
const shortDate = (d: string | null) => (d ? d.slice(5).replace('-', '/') : '—');

const isShortage = (s: StockStatus) => s.judgement === '欠品' || s.judgement === '要発注' || s.judgement === '入荷待ち';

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
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [searchTerm, setSearchTerm] = useState('');
  const [judgementFilter, setJudgementFilter] = useState<JudgementFilter>('all');
  const [transactionFilter, setTransactionFilter] = useState('all');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [inventoryViewMode, setInventoryViewMode] = useState<InventoryViewMode>('quantity');
  const [selectedYearMonth, setSelectedYearMonth] = useState('2025-01');

  useEffect(() => {
    const title = activeTab === 'inventory-input' ? '在庫登録・編集' : menuItems.find(m => m.id === activeTab)?.label || activeTab;
    trackPage(activeTab, title);
  }, [activeTab]);

  // ホームの指標
  const totalValue = stockStatuses.reduce((s, x) => s + x.value, 0);
  const shortage = stockStatuses.filter(isShortage).sort((a, b) => a.daysLeft - b.daysLeft);
  const needAction = shortage.filter(s => s.judgement !== '入荷待ち');
  const over = stockStatuses.filter(s => s.judgement === '過剰').sort((a, b) => b.value - a.value);
  const overValue = over.reduce((s, x) => s + x.value, 0);
  const openOrders = orders
    .filter(o => o.status === '未処理' || o.status === '処理中')
    .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
  const lateOrders = openOrders.filter(isLate);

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
            橋真弥 ▾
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
        <Menu activeTab={activeTab} setActiveTab={setActiveTab} />

        <main className="main">
          {activeTab === 'dashboard' && (
            <div className="page">
              <div className="page-head">
                <h2>ホーム</h2>
                <span className="note">基準日 {BASE_DATE}</span>
              </div>

              <div className="summary">
                <button className={`summary-item ${needAction.length > 0 ? 'summary-red' : 'summary-green'}`} onClick={() => goInventory('shortage')}>
                  <span className="summary-label">欠品・要発注</span>
                  <span className="summary-value">{needAction.length}<small>品目</small></span>
                  <span className="summary-sub">ほかに入荷待ち {shortage.length - needAction.length} 品目</span>
                </button>
                <button className={`summary-item ${lateOrders.length > 0 ? 'summary-red' : 'summary-green'}`} onClick={() => setActiveTab('orders')}>
                  <span className="summary-label">納期遅れ</span>
                  <span className="summary-value">{lateOrders.length}<small>件</small></span>
                  <span className="summary-sub">
                    入荷 {lateOrders.filter(o => o.type === '発注').length} 件 / 出荷 {lateOrders.filter(o => o.type === '受注').length} 件
                  </span>
                </button>
                <button className="summary-item summary-purple" onClick={() => goInventory('over')}>
                  <span className="summary-label">過剰在庫</span>
                  <span className="summary-value">{yen(overValue)}</span>
                  <span className="summary-sub">{over.length} 品目（{OVER_DAYS}日分を超える在庫）</span>
                </button>
                <button className="summary-item summary-blue" onClick={() => goInventory('all', 'value')}>
                  <span className="summary-label">在庫金額（原価）</span>
                  <span className="summary-value">{yen(totalValue)}</span>
                  <span className="summary-sub">{inventory.length} 品目</span>
                </button>
              </div>

              <section className="panel panel-red">
                <div className="section-head">
                  <h3>欠品・欠品しそうな品目</h3>
                  <span className="note">残り日数 = 在庫 ÷ 直近3か月の1日あたり出庫量。{LEAD_DAYS}日を切ったら発注が必要</span>
                </div>
                <table className="table">
                  <thead>
                    <tr>
                      <th>判定</th>
                      <th>品名</th>
                      <th className="num">在庫</th>
                      <th className="num">残り日数</th>
                      <th>欠品見込み</th>
                      <th className="num">入荷予定</th>
                      <th className="num">受注残</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {shortage.map(s => (
                      <tr key={s.item.id}>
                        <td><Pill label={s.judgement} /></td>
                        <td className="wrap">{s.item.name}</td>
                        <td className="num">{s.item.stock}</td>
                        <td className={`num ${s.daysLeft < LEAD_DAYS ? 'minus strong' : ''}`}>{s.item.stock === 0 ? '0日' : formatDays(s.daysLeft)}</td>
                        <td>{s.item.stock === 0 ? '欠品中' : shortDate(s.runOutDate)}</td>
                        <td className="num">{s.incomingQty > 0 ? `${s.incomingQty}（${shortDate(s.incomingDate)}）` : '—'}</td>
                        <td className={`num ${s.outgoingQty > s.item.stock ? 'minus' : ''}`}>{s.outgoingQty || '—'}</td>
                        <td className="actions">
                          {s.judgement !== '入荷待ち' && (
                            <button className="link" onClick={() => setActiveTab('orders')}>発注する</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {shortage.length === 0 && (
                      <tr><td colSpan={8} className="empty">欠品しそうな品目はありません</td></tr>
                    )}
                  </tbody>
                </table>
              </section>

              <div className="two-col">
                <section className="panel">
                  <div className="section-head">
                    <h3>入荷・出荷の予定</h3>
                    <button className="link" onClick={() => setActiveTab('orders')}>受発注へ</button>
                  </div>
                  <table className="table">
                    <thead>
                      <tr><th>納期</th><th>区分</th><th>品名</th><th className="num">数量</th><th></th></tr>
                    </thead>
                    <tbody>
                      {openOrders.map(o => (
                        <tr key={o.id}>
                          <td className={isLate(o) ? 'minus strong' : ''}>{shortDate(o.deliveryDate)}</td>
                          <td><Pill label={o.type === '発注' ? '入荷' : '出荷'} /></td>
                          <td className="wrap">{o.itemName}</td>
                          <td className="num">{o.quantity.toLocaleString()}</td>
                          <td>{isLate(o) && <Pill label="遅れ" />}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section className="panel">
                  <div className="section-head">
                    <h3>動きの少ない在庫</h3>
                    <button className="link" onClick={() => goInventory('over')}>在庫一覧へ</button>
                  </div>
                  <table className="table">
                    <thead>
                      <tr><th>品名</th><th className="num">在庫</th><th className="num">在庫金額</th><th className="num">何日分</th></tr>
                    </thead>
                    <tbody>
                      {over.map(s => (
                        <tr key={s.item.id}>
                          <td className="wrap">{s.item.name}</td>
                          <td className="num">{s.item.stock}</td>
                          <td className="num">{yen(s.value)}</td>
                          <td className="num">{formatDays(s.daysLeft)}</td>
                        </tr>
                      ))}
                      {over.length === 0 && (
                        <tr><td colSpan={4} className="empty">ありません</td></tr>
                      )}
                    </tbody>
                  </table>
                </section>
              </div>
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

              <table className="table">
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
                        <td><Pill label={s.judgement} /></td>
                        <td>{item.id}</td>
                        <td className="wrap">{item.name}</td>
                        <td>{item.category}</td>
                        {inventoryViewMode === 'quantity' ? (
                          <>
                            <td className={`num ${item.stock < item.minStock ? 'minus' : ''}`}>{item.stock}</td>
                            <td className="num">{item.minStock}</td>
                            <td className={`num ${s.daysLeft < LEAD_DAYS ? 'minus strong' : ''}`}>{item.stock === 0 ? '0日' : formatDays(s.daysLeft)}</td>
                            <td className="num">{s.incomingQty > 0 ? `${s.incomingQty}（${shortDate(s.incomingDate)}）` : '—'}</td>
                          </>
                        ) : (
                          <>
                            <td className="num">{yen(item.costPrice)}</td>
                            <td className="num">{yen(item.sellingPrice)}</td>
                            <td className="num">{yen(item.stock * item.costPrice)}</td>
                            <td className="num">{yen(item.stock * item.sellingPrice)}</td>
                          </>
                        )}
                        <td>{item.location}</td>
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
                    <td>合計</td>
                    <td></td>
                    {inventoryViewMode === 'quantity' ? (
                      <>
                        <td className="num">{filteredStatuses.reduce((sum, s) => sum + s.item.stock, 0)}</td>
                        <td></td>
                        <td></td>
                        <td></td>
                      </>
                    ) : (
                      <>
                        <td></td>
                        <td></td>
                        <td className="num">{yen(filteredStatuses.reduce((sum, s) => sum + s.item.stock * s.item.costPrice, 0))}</td>
                        <td className="num">{yen(filteredStatuses.reduce((sum, s) => sum + s.item.stock * s.item.sellingPrice, 0))}</td>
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

              <table className="table">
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
                      <td>{t.date} {t.time}</td>
                      <td><Pill label={t.type} /></td>
                      <td>{t.itemId}</td>
                      <td className="wrap">{t.itemName}</td>
                      <td className={`num ${t.quantity < 0 ? 'minus' : ''}`}>{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                      <td className="num">{yen(Math.abs(t.total))}</td>
                      <td>{t.operator}</td>
                      <td>{t.reference}</td>
                      <td className="wrap">{t.reason}</td>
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

          {activeTab === 'orders' && <OrderManagement />}

          {activeTab === 'receiving' && (
            <MovementForm key="receiving" kind="入荷" onCancel={() => setActiveTab('dashboard')} />
          )}

          {activeTab === 'shipping' && (
            <MovementForm key="shipping" kind="出荷" onCancel={() => setActiveTab('dashboard')} />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
