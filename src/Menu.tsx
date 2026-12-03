import React from 'react';

export type ActiveTab = 'dashboard' | 'inventory' | 'transactions' | 'reports' | 'inventory-input' | 'orders' | 'receiving' | 'shipping';

interface MenuProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
}

export const menuItems: { id: ActiveTab; label: string }[] = [
  { id: 'dashboard', label: 'ホーム' },
  { id: 'orders', label: '受発注' },
  { id: 'receiving', label: '入荷' },
  { id: 'shipping', label: '出荷' },
  { id: 'inventory', label: '在庫一覧' },
  { id: 'transactions', label: '入出庫履歴' },
  { id: 'reports', label: '集計' }
];

export default function Menu({ activeTab, setActiveTab }: MenuProps) {
  return (
    <nav className="sidebar">
      <ul>
        {menuItems.map((item) => (
          <li key={item.id}>
            <button
              className={activeTab === item.id ? 'active' : ''}
              onClick={() => setActiveTab(item.id)}
            >
              {item.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
