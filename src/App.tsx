import React, { useEffect, useState } from 'react';
import './App.css';
import Menu, { ActiveTab, menuItems } from './Menu';
import { trackEvent, trackPage } from './analytics';
import OrderManagement from './OrderManagement';
import Reports from './Reports';
import Pill from './Pill';

// モックデータ
const mockInventoryData = [
  { id: 'INV001', name: 'スチール板材 5mm', category: '原材料', stock: 45, minStock: 20, costPrice: 12000, sellingPrice: 15000, location: '第1倉庫-A-01', status: 'normal' },
  { id: 'INV002', name: 'ボルト M8x50', category: '部品', stock: 8, minStock: 10, costPrice: 60, sellingPrice: 80, location: '第2倉庫-B-03', status: 'low' },
  { id: 'INV003', name: 'アルミニウム角材', category: '原材料', stock: 12, minStock: 15, costPrice: 2000, sellingPrice: 2500, location: '第1倉庫-A-05', status: 'low' },
  { id: 'INV004', name: '電動ドリル替刃', category: '工具', stock: 25, minStock: 10, costPrice: 950, sellingPrice: 1200, location: '第3倉庫-C-02', status: 'normal' },
  { id: 'INV005', name: '完成品 モーターケース', category: '完成品', stock: 0, minStock: 25, costPrice: 6500, sellingPrice: 8500, location: '完成品倉庫-F-01', status: 'out' },
  { id: 'INV006', name: '切削油 20L', category: '消耗品', stock: 18, minStock: 12, costPrice: 2500, sellingPrice: 3200, location: '化学品倉庫-D-01', status: 'normal' }
];

const mockTransactionData = [
  { id: 'TXN001', itemId: 'INV001', itemName: 'スチール板材 5mm', type: '入庫', quantity: 20, unitPrice: 15000, total: 300000, date: '2025-01-15', time: '10:30', operator: '田中太郎', reference: 'PO-2025-001', reason: '定期発注' },
  { id: 'TXN002', itemId: 'INV002', itemName: 'ボルト M8x50', type: '出庫', quantity: -15, unitPrice: 80, total: -1200, date: '2025-01-14', time: '16:45', operator: '佐藤花子', reference: 'WO-2025-005', reason: '製品A100製造' },
  { id: 'TXN003', itemId: 'INV003', itemName: 'アルミニウム角材', type: '調整', quantity: -3, unitPrice: 2500, total: -7500, date: '2025-01-13', time: '11:20', operator: '山田次郎', reference: 'ADJ-2025-001', reason: '棚卸調整' },
  { id: 'TXN004', itemId: 'INV005', itemName: '完成品 モーターケース', type: '入庫', quantity: 10, unitPrice: 8500, total: 85000, date: '2025-01-12', time: '14:00', operator: '鈴木一郎', reference: 'WO-2025-003', reason: '製造完成' },
  { id: 'TXN005', itemId: 'INV004', itemName: '電動ドリル替刃', type: '出庫', quantity: -5, unitPrice: 1200, total: -6000, date: '2025-01-11', time: '09:15', operator: '伊藤美咲', reference: 'SO-2025-012', reason: '顧客出荷' },
  { id: 'TXN006', itemId: 'INV006', itemName: '切削油 20L', type: '入庫', quantity: 8, unitPrice: 3200, total: 25600, date: '2025-01-10', time: '15:30', operator: '高橋健太', reference: 'PO-2025-002', reason: '補充発注' },
  { id: 'TXN007', itemId: 'INV001', itemName: 'スチール板材 5mm', type: '出庫', quantity: -12, unitPrice: 15000, total: -180000, date: '2025-01-09', time: '08:45', operator: '渡辺真由', reference: 'WO-2025-001', reason: '大型製品製造' },
  { id: 'TXN008', itemId: 'INV002', itemName: 'ボルト M8x50', type: '入庫', quantity: 100, unitPrice: 80, total: 8000, date: '2025-01-08', time: '13:15', operator: '中村雅子', reference: 'PO-2025-003', reason: '月次補充' },
];

const mockOrdersData = [
  { id: 'ORD001', type: '発注', orderNumber: 'PO-2025-001', itemName: 'スチール板材 5mm', quantity: 100, totalAmount: 1500000, partner: '鋼材株式会社', deliveryDate: '2025-01-25', status: '処理中' },
  { id: 'ORD002', type: '受注', orderNumber: 'SO-2025-012', itemName: '完成品 モーターケース', quantity: 50, totalAmount: 425000, partner: 'ABC製造株式会社', deliveryDate: '2025-02-01', status: '未処理' },
  { id: 'ORD003', type: '発注', orderNumber: 'PO-2025-002', itemName: 'ボルト M8x50', quantity: 500, totalAmount: 40000, partner: 'ネジ専門商事', deliveryDate: '2025-01-20', status: '完了' },
  { id: 'ORD004', type: '受注', orderNumber: 'SO-2025-013', itemName: '電動ドリル替刃', quantity: 30, totalAmount: 36000, partner: '工具販売株式会社', deliveryDate: '2025-01-22', status: '処理中' },
  { id: 'ORD005', type: '発注', orderNumber: 'PO-2025-003', itemName: 'アルミニウム角材', quantity: 50, totalAmount: 125000, partner: '金属材料店', deliveryDate: '2025-01-21', status: '処理中' },
];

type InventoryItem = typeof mockInventoryData[number];
type InventoryViewMode = 'quantity' | 'value';

const yen = (n: number) => `¥${n.toLocaleString()}`;

const statusLabel: Record<string, string> = { normal: '', low: '不足', out: '欠品' };

function StockStatus({ status }: { status: string }) {
  if (status === 'normal') return null;
  return <Pill label={statusLabel[status]} />;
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
              {mockInventoryData.map(item => (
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

  useEffect(() => {
    const title = activeTab === 'inventory-input' ? '在庫登録・編集' : menuItems.find(m => m.id === activeTab)?.label || activeTab;
    trackPage(activeTab, title);
  }, [activeTab]);
  const [searchTerm, setSearchTerm] = useState('');
  const [transactionFilter, setTransactionFilter] = useState('all');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [inventoryViewMode, setInventoryViewMode] = useState<InventoryViewMode>('quantity');
  const [selectedYearMonth, setSelectedYearMonth] = useState('2025-01');

  const totalStock = mockInventoryData.reduce((sum, item) => sum + item.stock, 0);
  const totalValue = mockInventoryData.reduce((sum, item) => sum + item.stock * item.sellingPrice, 0);
  const shortageItems = mockInventoryData.filter(item => item.stock < item.minStock);

  const filteredItems = mockInventoryData.filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredTransactions = mockTransactionData.filter(t =>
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

  const goInventory = (mode: InventoryViewMode) => {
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
              <h2>ホーム</h2>

              <div className="summary">
                <button className="summary-item summary-blue" onClick={() => goInventory('quantity')}>
                  <span className="summary-label">総在庫数</span>
                  <span className="summary-value">{totalStock.toLocaleString()}</span>
                </button>
                <button className="summary-item summary-green" onClick={() => goInventory('value')}>
                  <span className="summary-label">在庫金額（売価）</span>
                  <span className="summary-value">{yen(totalValue)}</span>
                </button>
                <button className={`summary-item ${shortageItems.length > 0 ? 'summary-orange' : 'summary-green'}`} onClick={() => goInventory('quantity')}>
                  <span className="summary-label">要補充品目</span>
                  <span className="summary-value">{shortageItems.length}</span>
                </button>
              </div>

              <section>
                <h3>要補充品目</h3>
                <table className="table">
                  <thead>
                    <tr><th>品目コード</th><th>品名</th><th className="num">在庫</th><th className="num">最低在庫</th><th></th></tr>
                  </thead>
                  <tbody>
                    {shortageItems.map(item => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>{item.name}</td>
                        <td className="num">{item.stock}</td>
                        <td className="num">{item.minStock}</td>
                        <td><StockStatus status={item.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <div className="two-col">
                <section>
                  <div className="section-head">
                    <h3>最近の入出庫</h3>
                    <button className="link" onClick={() => setActiveTab('transactions')}>一覧へ</button>
                  </div>
                  <table className="table">
                    <thead>
                      <tr><th>日付</th><th>区分</th><th>品名</th><th className="num">数量</th></tr>
                    </thead>
                    <tbody>
                      {mockTransactionData.slice(0, 5).map(t => (
                        <tr key={t.id}>
                          <td>{t.date.slice(5)}</td>
                          <td><Pill label={t.type} /></td>
                          <td>{t.itemName}</td>
                          <td className="num">{t.quantity > 0 ? '+' : ''}{t.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section>
                  <div className="section-head">
                    <h3>最近の受発注</h3>
                    <button className="link" onClick={() => setActiveTab('orders')}>一覧へ</button>
                  </div>
                  <table className="table">
                    <thead>
                      <tr><th>納期</th><th>区分</th><th>品名</th><th>状態</th></tr>
                    </thead>
                    <tbody>
                      {mockOrdersData.map(o => (
                        <tr key={o.id}>
                          <td>{o.deliveryDate.slice(5)}</td>
                          <td><Pill label={o.type} /></td>
                          <td>{o.itemName}</td>
                          <td><Pill label={o.status} /></td>
                        </tr>
                      ))}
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
                    <th>品目コード</th>
                    <th>品名</th>
                    <th>区分</th>
                    {inventoryViewMode === 'quantity' ? (
                      <><th className="num">在庫</th><th className="num">最低在庫</th></>
                    ) : (
                      <><th className="num">原価</th><th className="num">売価</th><th className="num">原価計</th><th className="num">売価計</th></>
                    )}
                    <th>保管場所</th>
                    <th></th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map(item => (
                    <tr key={item.id}>
                      <td>{item.id}</td>
                      <td>{item.name}</td>
                      <td>{item.category}</td>
                      {inventoryViewMode === 'quantity' ? (
                        <><td className="num">{item.stock}</td><td className="num">{item.minStock}</td></>
                      ) : (
                        <>
                          <td className="num">{yen(item.costPrice)}</td>
                          <td className="num">{yen(item.sellingPrice)}</td>
                          <td className="num">{yen(item.stock * item.costPrice)}</td>
                          <td className="num">{yen(item.stock * item.sellingPrice)}</td>
                        </>
                      )}
                      <td>{item.location}</td>
                      <td><StockStatus status={item.status} /></td>
                      <td className="actions">
                        <button className="link" onClick={() => { setEditingItem(item); setActiveTab('inventory-input'); }}>編集</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td></td>
                    <td>合計</td>
                    <td></td>
                    {inventoryViewMode === 'quantity' ? (
                      <>
                        <td className="num">{filteredItems.reduce((s, i) => s + i.stock, 0)}</td>
                        <td className="num">{filteredItems.reduce((s, i) => s + i.minStock, 0)}</td>
                      </>
                    ) : (
                      <>
                        <td></td>
                        <td></td>
                        <td className="num">{yen(filteredItems.reduce((s, i) => s + i.stock * i.costPrice, 0))}</td>
                        <td className="num">{yen(filteredItems.reduce((s, i) => s + i.stock * i.sellingPrice, 0))}</td>
                      </>
                    )}
                    <td></td>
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
