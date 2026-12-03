// モックデータと在庫の判定ロジック

// 集計の基準日（モックなので固定）
export const BASE_DATE = '2025-01-16';
// 発注してから届くまでの目安日数。残り日数がこれを切ったら発注が必要
export const LEAD_DAYS = 14;
// 残り日数がこれを超えたら過剰在庫
export const OVER_DAYS = 90;
// 1日あたり使用量の計算に使う月（直近3か月）
const USAGE_MONTHS = ['2024-10', '2024-11', '2024-12'];
const USAGE_DAYS = 92;

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  costPrice: number;
  sellingPrice: number;
  location: string;
}

export const inventory: InventoryItem[] = [
  { id: 'INV001', name: 'スチール板材 5mm', category: '原材料', stock: 45, minStock: 20, costPrice: 12000, sellingPrice: 15000, location: '第1倉庫-A-01' },
  { id: 'INV002', name: 'ボルト M8x50', category: '部品', stock: 8, minStock: 10, costPrice: 60, sellingPrice: 80, location: '第2倉庫-B-03' },
  { id: 'INV003', name: 'アルミニウム角材', category: '原材料', stock: 12, minStock: 15, costPrice: 2000, sellingPrice: 2500, location: '第1倉庫-A-05' },
  { id: 'INV004', name: '電動ドリル替刃', category: '工具', stock: 25, minStock: 10, costPrice: 950, sellingPrice: 1200, location: '第3倉庫-C-02' },
  { id: 'INV005', name: '完成品 モーターケース', category: '完成品', stock: 0, minStock: 25, costPrice: 6500, sellingPrice: 8500, location: '完成品倉庫-F-01' },
  { id: 'INV006', name: '切削油 20L', category: '消耗品', stock: 18, minStock: 12, costPrice: 2500, sellingPrice: 3200, location: '化学品倉庫-D-01' },
  { id: 'INV007', name: 'ベアリング 6000ZZ', category: '部品', stock: 400, minStock: 50, costPrice: 150, sellingPrice: 220, location: '第2倉庫-B-07' }
];

// 品目ごとの月あたり出庫量の目安（明細データの生成用）
const monthlyUsage: { [id: string]: number } = {
  INV001: 40, INV002: 300, INV003: 30, INV004: 3, INV005: 40, INV006: 16, INV007: 20
};

const warehouseOf = (location: string) => location.split('-')[0];

export interface Transaction {
  id: string;
  itemId: string;
  itemName: string;
  type: '入庫' | '出庫' | '調整';
  quantity: number;
  total: number;
  date: string;
  time: string;
  operator: string;
  reference: string;
  reason: string;
}

export const transactions: Transaction[] = [
  { id: 'TXN001', itemId: 'INV001', itemName: 'スチール板材 5mm', type: '入庫', quantity: 20, total: 300000, date: '2025-01-15', time: '10:30', operator: '田中太郎', reference: 'PO-2024-118', reason: '定期発注' },
  { id: 'TXN002', itemId: 'INV002', itemName: 'ボルト M8x50', type: '出庫', quantity: -15, total: -1200, date: '2025-01-14', time: '16:45', operator: '佐藤花子', reference: 'WO-2025-005', reason: '製品A100製造' },
  { id: 'TXN003', itemId: 'INV003', itemName: 'アルミニウム角材', type: '調整', quantity: -3, total: -7500, date: '2025-01-13', time: '11:20', operator: '山田次郎', reference: 'ADJ-2025-001', reason: '棚卸調整' },
  { id: 'TXN004', itemId: 'INV005', itemName: '完成品 モーターケース', type: '出庫', quantity: -10, total: -85000, date: '2025-01-12', time: '14:00', operator: '鈴木一郎', reference: 'SO-2025-009', reason: '顧客出荷' },
  { id: 'TXN005', itemId: 'INV004', itemName: '電動ドリル替刃', type: '出庫', quantity: -2, total: -2400, date: '2025-01-11', time: '09:15', operator: '伊藤美咲', reference: 'SO-2025-010', reason: '顧客出荷' },
  { id: 'TXN006', itemId: 'INV006', itemName: '切削油 20L', type: '入庫', quantity: 8, total: 25600, date: '2025-01-10', time: '15:30', operator: '高橋健太', reference: 'PO-2024-120', reason: '補充発注' },
  { id: 'TXN007', itemId: 'INV001', itemName: 'スチール板材 5mm', type: '出庫', quantity: -12, total: -180000, date: '2025-01-09', time: '08:45', operator: '渡辺真由', reference: 'WO-2025-001', reason: '大型製品製造' },
  { id: 'TXN008', itemId: 'INV002', itemName: 'ボルト M8x50', type: '入庫', quantity: 500, total: 40000, date: '2025-01-08', time: '13:15', operator: '中村雅子', reference: 'PO-2025-002', reason: '月次補充' }
];

export type OrderType = '受注' | '発注';
export type OrderStatus = '未処理' | '処理中' | '完了' | 'キャンセル';

export interface Order {
  id: string;
  type: OrderType;
  orderNumber: string;
  itemName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  partner: string;
  orderDate: string;
  deliveryDate: string;
  status: OrderStatus;
  notes: string;
}

const order = (o: Omit<Order, 'totalAmount'>): Order => ({ ...o, totalAmount: o.quantity * o.unitPrice });

export const orders: Order[] = [
  order({ id: 'ORD001', type: '発注', orderNumber: 'PO-2025-001', itemName: 'スチール板材 5mm', quantity: 100, unitPrice: 12000, partner: '鋼材株式会社', orderDate: '2025-01-15', deliveryDate: '2025-01-25', status: '処理中', notes: '定期発注分' }),
  order({ id: 'ORD002', type: '受注', orderNumber: 'SO-2025-012', itemName: '完成品 モーターケース', quantity: 50, unitPrice: 8500, partner: 'ABC製造株式会社', orderDate: '2025-01-14', deliveryDate: '2025-02-01', status: '未処理', notes: '特急対応希望' }),
  order({ id: 'ORD003', type: '発注', orderNumber: 'PO-2025-002', itemName: 'ボルト M8x50', quantity: 500, unitPrice: 60, partner: 'ネジ専門商事', orderDate: '2025-01-05', deliveryDate: '2025-01-08', status: '完了', notes: '' }),
  order({ id: 'ORD004', type: '受注', orderNumber: 'SO-2025-013', itemName: '電動ドリル替刃', quantity: 10, unitPrice: 1200, partner: '工具販売株式会社', orderDate: '2025-01-08', deliveryDate: '2025-01-15', status: '処理中', notes: '' }),
  order({ id: 'ORD005', type: '発注', orderNumber: 'PO-2025-003', itemName: 'アルミニウム角材', quantity: 50, unitPrice: 2000, partner: '金属材料店', orderDate: '2025-01-11', deliveryDate: '2025-01-21', status: '処理中', notes: '' }),
  order({ id: 'ORD006', type: '受注', orderNumber: 'SO-2025-014', itemName: 'スチール板材 5mm', quantity: 30, unitPrice: 15000, partner: 'XYZ工業', orderDate: '2025-01-10', deliveryDate: '2025-01-28', status: '未処理', notes: '' }),
  order({ id: 'ORD007', type: '発注', orderNumber: 'PO-2025-004', itemName: '切削油 20L', quantity: 20, unitPrice: 2500, partner: '油脂商社', orderDate: '2025-01-09', deliveryDate: '2025-01-14', status: '処理中', notes: '' }),
  order({ id: 'ORD008', type: '受注', orderNumber: 'SO-2025-015', itemName: 'ボルト M8x50', quantity: 200, unitPrice: 80, partner: '建設会社ABC', orderDate: '2025-01-08', deliveryDate: '2025-01-25', status: '処理中', notes: '' })
];

// 集計（ピボット）用の明細：月×品目×入出庫
export interface Fact {
  month: string;
  category: string;
  item: string;
  warehouse: string;
  type: string;
  quantity: number;
  amount: number;
}

export const months = ['2024-07', '2024-08', '2024-09', '2024-10', '2024-11', '2024-12', '2025-01'];

function buildFacts(): Fact[] {
  let seed = 42;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const facts: Fact[] = [];
  for (const month of months) {
    // 1月は基準日までの約半月分
    const scale = month === '2025-01' ? 0.5 : 1;
    for (const it of inventory) {
      for (const type of ['入庫', '出庫']) {
        const count = 1 + Math.floor(rand() * 3);
        const perRecord = (monthlyUsage[it.id] * scale) / count;
        for (let i = 0; i < count; i++) {
          const quantity = Math.max(1, Math.round(perRecord * (0.7 + rand() * 0.6)));
          facts.push({
            month,
            category: it.category,
            item: it.name,
            warehouse: warehouseOf(it.location),
            type,
            quantity,
            amount: quantity * it.costPrice
          });
        }
      }
    }
  }
  return facts;
}

export const facts = buildFacts();

// 在庫の判定
export type Judgement = '欠品' | '要発注' | '入荷待ち' | '過剰' | '適正';

export interface StockStatus {
  item: InventoryItem;
  value: number;          // 在庫金額（原価）
  dailyUsage: number;     // 1日あたり出庫量
  daysLeft: number;       // 残り日数（使用実績がなければ Infinity）
  runOutDate: string | null;
  incomingQty: number;    // 発注残
  incomingDate: string | null;
  outgoingQty: number;    // 受注残
  shortageQty: number;    // 不足数（最低在庫・受注残を満たすのに足りない数。入荷予定を差し引く）
  excessQty: number;      // 余剰数（OVER_DAYS 日分を超える数）
  excessValue: number;    // 余剰金額（原価）
  judgement: Judgement;
}

export const addDays = (date: string, days: number) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const openOrders = (type: OrderType, itemName: string) =>
  orders.filter(o => o.type === type && o.itemName === itemName && (o.status === '未処理' || o.status === '処理中'));

export function getStockStatus(item: InventoryItem): StockStatus {
  const used = facts
    .filter(f => f.item === item.name && f.type === '出庫' && USAGE_MONTHS.includes(f.month))
    .reduce((s, f) => s + f.quantity, 0);
  const dailyUsage = used / USAGE_DAYS;
  const daysLeft = dailyUsage > 0 ? item.stock / dailyUsage : Infinity;

  const incoming = openOrders('発注', item.name);
  const incomingQty = incoming.reduce((s, o) => s + o.quantity, 0);
  const incomingDate = incoming.map(o => o.deliveryDate).sort()[0] || null;
  const outgoingQty = openOrders('受注', item.name).reduce((s, o) => s + o.quantity, 0);

  let judgement: Judgement = '適正';
  if (item.stock === 0) judgement = '欠品';
  else if (daysLeft < LEAD_DAYS || item.stock < item.minStock) judgement = incomingQty > 0 ? '入荷待ち' : '要発注';
  else if (daysLeft > OVER_DAYS) judgement = '過剰';

  const required = Math.max(item.minStock, outgoingQty);
  const shortageQty = Math.max(0, required - item.stock - incomingQty);
  const excessQty = judgement === '過剰' ? Math.max(0, item.stock - Math.ceil(dailyUsage * OVER_DAYS)) : 0;

  return {
    item,
    value: item.stock * item.costPrice,
    dailyUsage,
    daysLeft,
    runOutDate: Number.isFinite(daysLeft) ? addDays(BASE_DATE, Math.floor(daysLeft)) : null,
    incomingQty,
    incomingDate,
    outgoingQty,
    shortageQty,
    excessQty,
    excessValue: excessQty * item.costPrice,
    judgement
  };
}

export const stockStatuses = inventory.map(getStockStatus);

export const formatDays = (days: number) =>
  !Number.isFinite(days) ? '—' : days < 1 ? '1日未満' : `${Math.floor(days)}日`;

export const daysLate = (o: Order) =>
  Math.round((new Date(BASE_DATE).getTime() - new Date(o.deliveryDate).getTime()) / 86400000);

export const isLate = (o: Order) =>
  (o.status === '未処理' || o.status === '処理中') && o.deliveryDate < BASE_DATE;
