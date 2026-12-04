import React, { useState } from 'react';
import { trackEvent } from './analytics';
import Pill from './Pill';
import { orders as initialOrders, Order, OrderType, OrderStatus, BASE_DATE, isLate } from './data';

export interface OrderForm {
  type: OrderType;
  itemName: string;
  quantity: string;
  unitPrice: string;
  partner: string;
  orderDate: string;
  deliveryDate: string;
  status: OrderStatus;
  notes: string;
}

const emptyForm = (): OrderForm => ({
  type: '受注',
  itemName: '',
  quantity: '',
  unitPrice: '',
  partner: '',
  orderDate: BASE_DATE,
  deliveryDate: '',
  status: '未処理',
  notes: ''
});

// ホームなどから「この内容でフォームを開く」指示
export type OrderIntent =
  | { kind: 'new'; draft: Partial<OrderForm> }
  | { kind: 'edit'; orderId: string };

const toForm = (order: Order): OrderForm => ({
  type: order.type,
  itemName: order.itemName,
  quantity: String(order.quantity),
  unitPrice: String(order.unitPrice),
  partner: order.partner,
  orderDate: order.orderDate,
  deliveryDate: order.deliveryDate,
  status: order.status,
  notes: order.notes
});

export default function OrderManagement({ intent }: { intent?: OrderIntent | null }) {
  const intentOrder = intent?.kind === 'edit' ? initialOrders.find(o => o.id === intent.orderId) || null : null;
  const [filterType, setFilterType] = useState<'all' | OrderType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [isModalOpen, setIsModalOpen] = useState(!!intent);
  const [editingOrder, setEditingOrder] = useState<Order | null>(intentOrder);
  const [formData, setFormData] = useState<OrderForm>(() =>
    intentOrder ? toForm(intentOrder) : { ...emptyForm(), ...(intent?.kind === 'new' ? intent.draft : {}) }
  );

  const term = searchTerm.toLowerCase();
  const filteredOrders = orders.filter(order =>
    (filterType === 'all' || order.type === filterType) &&
    (filterStatus === 'all' || order.status === filterStatus) &&
    (!term || order.itemName.toLowerCase().includes(term) || order.orderNumber.toLowerCase().includes(term))
  );

  const handleOpenModal = (order?: Order) => {
    setEditingOrder(order || null);
    setFormData(order ? toForm(order) : emptyForm());
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingOrder(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const quantity = parseInt(formData.quantity);
    const unitPrice = parseInt(formData.unitPrice);
    const fields = {
      type: formData.type,
      itemName: formData.itemName,
      quantity,
      unitPrice,
      totalAmount: quantity * unitPrice,
      partner: formData.partner,
      orderDate: formData.orderDate,
      deliveryDate: formData.deliveryDate,
      status: formData.status,
      notes: formData.notes
    };

    if (editingOrder) {
      setOrders(orders.map(o => o.id === editingOrder.id ? { ...o, ...fields } : o));
    } else {
      const seq = String(orders.length + 1).padStart(3, '0');
      setOrders([{
        id: `ORD${seq}`,
        orderNumber: `${formData.type === '受注' ? 'SO' : 'PO'}-2025-${seq}`,
        ...fields
      }, ...orders]);
    }
    trackEvent('register', { form: editingOrder ? 'order_edit' : 'order_new' });
    handleCloseModal();
  };

  const handleDelete = (orderId: string) => {
    if (window.confirm('削除しますか？')) {
      setOrders(orders.filter(o => o.id !== orderId));
    }
  };

  const total = (parseInt(formData.quantity) || 0) * (parseInt(formData.unitPrice) || 0);

  return (
    <div className="page">
      <div className="page-head">
        <h2>受発注</h2>
        <div className="toolbar">
          <select value={filterType} onChange={(e) => setFilterType(e.target.value as 'all' | OrderType)}>
            <option value="all">区分：すべて</option>
            <option value="受注">受注</option>
            <option value="発注">発注</option>
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as 'all' | OrderStatus)}>
            <option value="all">状態：すべて</option>
            <option value="未処理">未処理</option>
            <option value="処理中">処理中</option>
            <option value="完了">完了</option>
            <option value="キャンセル">キャンセル</option>
          </select>
          <input
            type="text"
            placeholder="品名・注文番号で検索"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button className="primary" onClick={() => handleOpenModal()}>新規登録</button>
        </div>
      </div>

      <table className="table cards">
        <thead>
          <tr>
            <th>区分</th>
            <th>注文番号</th>
            <th>品名</th>
            <th>取引先</th>
            <th className="num">数量</th>
            <th className="num">単価</th>
            <th className="num">金額</th>
            <th>注文日</th>
            <th>納期</th>
            <th>状態</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filteredOrders.map(order => (
            <tr key={order.id}>
              <td data-label="区分" className="badge"><Pill label={order.type} /></td>
              <td data-label="注文番号">{order.orderNumber}</td>
              <td data-label="品名" className="wrap title">{order.itemName}</td>
              <td data-label="取引先" className="wrap">{order.partner}</td>
              <td data-label="数量" className="num">{order.quantity.toLocaleString()}</td>
              <td data-label="単価" className="num">¥{order.unitPrice.toLocaleString()}</td>
              <td data-label="金額" className="num">¥{order.totalAmount.toLocaleString()}</td>
              <td data-label="注文日">{order.orderDate}</td>
              <td data-label="納期" className={isLate(order) ? 'minus strong free' : ''}><span className="nowrap">{order.deliveryDate}</span>{isLate(order) && <> <Pill label="遅れ" /></>}</td>
              <td data-label="状態"><Pill label={order.status} /></td>
              <td className="actions">
                <button className="link" onClick={() => handleOpenModal(order)}>編集</button>
                <button className="link danger" onClick={() => handleDelete(order.id)}>削除</button>
              </td>
            </tr>
          ))}
          {filteredOrders.length === 0 && (
            <tr><td colSpan={11} className="empty">データがありません</td></tr>
          )}
        </tbody>
      </table>

      {isModalOpen && (
        <div className="modal-overlay" onClick={handleCloseModal}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editingOrder ? '受発注の編集' : '受発注の登録'}</h3>
            <form onSubmit={handleSubmit} className="form">
              <div className="form-grid">
                <label>区分 *
                  <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value as OrderType })}>
                    <option value="受注">受注</option>
                    <option value="発注">発注</option>
                  </select>
                </label>
                <label>状態 *
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value as OrderStatus })}>
                    <option value="未処理">未処理</option>
                    <option value="処理中">処理中</option>
                    <option value="完了">完了</option>
                    <option value="キャンセル">キャンセル</option>
                  </select>
                </label>
                <label>品名 *
                  <input type="text" value={formData.itemName} onChange={(e) => setFormData({ ...formData, itemName: e.target.value })} required />
                </label>
                <label>{formData.type === '受注' ? '顧客' : '仕入先'} *
                  <input type="text" value={formData.partner} onChange={(e) => setFormData({ ...formData, partner: e.target.value })} required />
                </label>
                <label>数量 *
                  <input type="number" min="1" value={formData.quantity} onChange={(e) => setFormData({ ...formData, quantity: e.target.value })} required />
                </label>
                <label>単価 *
                  <input type="number" min="0" value={formData.unitPrice} onChange={(e) => setFormData({ ...formData, unitPrice: e.target.value })} required />
                </label>
                <label>注文日 *
                  <input type="date" value={formData.orderDate} onChange={(e) => setFormData({ ...formData, orderDate: e.target.value })} required />
                </label>
                <label>納期 *
                  <input type="date" value={formData.deliveryDate} onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })} required />
                </label>
              </div>
              <label>備考
                <textarea rows={2} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
              </label>
              <div className="form-actions">
                <span className="note">金額 ¥{total.toLocaleString()}</span>
                <button type="button" onClick={handleCloseModal}>キャンセル</button>
                <button type="submit" className="primary">{editingOrder ? '更新' : '登録'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
