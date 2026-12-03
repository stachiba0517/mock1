import React, { useState } from 'react';

type ReportType = 'category' | 'abc' | 'monthly';

const categoryData = [
  { name: '原材料', items: 68, cost: 816000, value: 1020000, current: 68, optimal: 75 },
  { name: '部品', items: 42, cost: 252000, value: 336000, current: 42, optimal: 50 },
  { name: '完成品', items: 23, cost: 149500, value: 195500, current: 23, optimal: 30 },
  { name: '工具', items: 8, cost: 76000, value: 96000, current: 8, optimal: 10 },
  { name: '消耗品', items: 6, cost: 15000, value: 19200, current: 6, optimal: 8 }
];

const abcData = [
  { rank: 'A', items: 23, itemShare: 15.6, value: 1715000, cumulative: 70.1 },
  { rank: 'B', items: 47, itemShare: 32.0, value: 588000, cumulative: 94.1 },
  { rank: 'C', items: 77, itemShare: 52.4, value: 147000, cumulative: 100 }
];

const monthlyData = [
  { month: '2024-07', totalValue: 2280000, totalItems: 142, lowStock: 8, outOfStock: 2, turnover: 2.7 },
  { month: '2024-08', totalValue: 2350000, totalItems: 145, lowStock: 10, outOfStock: 1, turnover: 3.1 },
  { month: '2024-09', totalValue: 2420000, totalItems: 148, lowStock: 11, outOfStock: 3, turnover: 3.4 },
  { month: '2024-10', totalValue: 2390000, totalItems: 146, lowStock: 9, outOfStock: 2, turnover: 2.9 },
  { month: '2024-11', totalValue: 2410000, totalItems: 147, lowStock: 12, outOfStock: 3, turnover: 3.2 },
  { month: '2024-12', totalValue: 2450000, totalItems: 147, lowStock: 12, outOfStock: 3, turnover: 2.8 }
];

const yen = (n: number) => `¥${n.toLocaleString()}`;
const pct = (n: number) => `${n.toFixed(1)}%`;

function Bar({ ratio }: { ratio: number }) {
  return (
    <div className="bar">
      <div className="bar-fill" style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
    </div>
  );
}

export default function Reports() {
  const [reportType, setReportType] = useState<ReportType>('category');

  const totalCost = categoryData.reduce((s, c) => s + c.cost, 0);
  const totalValue = categoryData.reduce((s, c) => s + c.value, 0);
  const maxMonthlyValue = Math.max(...monthlyData.map(m => m.totalValue));

  return (
    <div className="page">
      <div className="page-head">
        <h2>集計</h2>
        <div className="toolbar">
          <div className="segmented">
            <button className={reportType === 'category' ? 'active' : ''} onClick={() => setReportType('category')}>区分別</button>
            <button className={reportType === 'abc' ? 'active' : ''} onClick={() => setReportType('abc')}>ABC分析</button>
            <button className={reportType === 'monthly' ? 'active' : ''} onClick={() => setReportType('monthly')}>月次推移</button>
          </div>
          <button>CSV出力</button>
        </div>
      </div>

      {reportType === 'category' && (
        <table className="table">
          <thead>
            <tr>
              <th>区分</th>
              <th className="num">品目数</th>
              <th className="num">在庫原価</th>
              <th className="num">在庫売価</th>
              <th className="num">粗利率</th>
              <th className="num">充足率</th>
              <th>原価構成比</th>
            </tr>
          </thead>
          <tbody>
            {categoryData.map(c => (
              <tr key={c.name}>
                <td>{c.name}</td>
                <td className="num">{c.items}</td>
                <td className="num">{yen(c.cost)}</td>
                <td className="num">{yen(c.value)}</td>
                <td className="num">{pct((1 - c.cost / c.value) * 100)}</td>
                <td className="num">{pct((c.current / c.optimal) * 100)}</td>
                <td><Bar ratio={c.cost / totalCost} /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>合計</td>
              <td className="num">{categoryData.reduce((s, c) => s + c.items, 0)}</td>
              <td className="num">{yen(totalCost)}</td>
              <td className="num">{yen(totalValue)}</td>
              <td className="num">{pct((1 - totalCost / totalValue) * 100)}</td>
              <td></td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      )}

      {reportType === 'abc' && (
        <>
          <table className="table">
            <thead>
              <tr>
                <th>ランク</th>
                <th className="num">品目数</th>
                <th className="num">品目構成比</th>
                <th className="num">在庫金額</th>
                <th className="num">累積構成比</th>
                <th>累積</th>
              </tr>
            </thead>
            <tbody>
              {abcData.map(r => (
                <tr key={r.rank}>
                  <td>{r.rank}</td>
                  <td className="num">{r.items}</td>
                  <td className="num">{pct(r.itemShare)}</td>
                  <td className="num">{yen(r.value)}</td>
                  <td className="num">{pct(r.cumulative)}</td>
                  <td><Bar ratio={r.cumulative / 100} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">累積構成比 〜70%：A、〜95%：B、それ以降：C</p>
        </>
      )}

      {reportType === 'monthly' && (
        <table className="table">
          <thead>
            <tr>
              <th>年月</th>
              <th className="num">在庫金額</th>
              <th></th>
              <th className="num">品目数</th>
              <th className="num">不足</th>
              <th className="num">欠品</th>
              <th className="num">回転率</th>
            </tr>
          </thead>
          <tbody>
            {monthlyData.map(m => (
              <tr key={m.month}>
                <td>{m.month}</td>
                <td className="num">{yen(m.totalValue)}</td>
                <td><Bar ratio={m.totalValue / maxMonthlyValue} /></td>
                <td className="num">{m.totalItems}</td>
                <td className="num">{m.lowStock}</td>
                <td className="num">{m.outOfStock}</td>
                <td className={`num ${m.turnover < 3 ? 'minus' : ''}`}>{m.turnover.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
