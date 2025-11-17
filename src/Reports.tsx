import React, { useState } from 'react';

interface ReportData {
  abcAnalysis: Array<{
    category: string;
    items: number;
    percentage: number;
    value: number;
    description: string;
  }>;
  turnoverRate: Array<{
    period: string;
    rate: number;
    target: number;
    status: string;
  }>;
  stockLevel: Array<{
    category: string;
    current: number;
    optimal: number;
    percentage: number;
  }>;
}

const mockReportData: ReportData = {
  abcAnalysis: [
    { category: 'A', items: 23, percentage: 15.6, value: 1715000, description: '高価値・高回転' },
    { category: 'B', items: 47, percentage: 32.0, value: 588000, description: '中価値・中回転' },
    { category: 'C', items: 77, percentage: 52.4, value: 147000, description: '低価値・低回転' }
  ],
  turnoverRate: [
    { period: '2024年12月', rate: 2.8, target: 3.0, status: 'below' },
    { period: '2024年11月', rate: 3.2, target: 3.0, status: 'above' },
    { period: '2024年10月', rate: 2.9, target: 3.0, status: 'below' },
    { period: '2024年09月', rate: 3.4, target: 3.0, status: 'above' },
    { period: '2024年08月', rate: 3.1, target: 3.0, status: 'above' },
    { period: '2024年07月', rate: 2.7, target: 3.0, status: 'below' }
  ],
  stockLevel: [
    { category: '原材料', current: 68, optimal: 75, percentage: 90.7 },
    { category: '部品', current: 42, optimal: 50, percentage: 84.0 },
    { category: '完成品', current: 23, optimal: 30, percentage: 76.7 },
    { category: '工具', current: 8, optimal: 10, percentage: 80.0 },
    { category: '消耗品', current: 6, optimal: 8, percentage: 75.0 }
  ]
};

export default function Reports() {
  const [reportType, setReportType] = useState('abc');

  return (
    <div className="reports">
      <div className="reports-header">
        <h2>データ分析</h2>
        <div className="report-controls">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="filter-select"
          >
            <option value="abc">ABC分析</option>
            <option value="turnover">在庫回転率</option>
            <option value="level">在庫レベル分析</option>
          </select>
          <button className="generate-btn">📈 レポート生成</button>
        </div>
      </div>

      {reportType === 'abc' && (
        <div className="report-section">
          <h3>📊 ABC分析</h3>
          <p className="report-description">
            在庫価値の80-20ルールを視覚化し、重要アイテムの特定を支援します
          </p>
          
          <div className="abc-analysis-container">
            {/* ドーナツチャート */}
            <div className="abc-donut-section">
              <h4>在庫価値分布</h4>
              <div className="donut-chart">
                <svg viewBox="0 0 200 200" className="donut-svg">
                  <circle cx="100" cy="100" r="80" fill="none" stroke="#ecf0f1" strokeWidth="40"></circle>
                  {/* Class A: 70.1% */}
                  <circle cx="100" cy="100" r="80" fill="none" 
                    stroke="#e74c3c" strokeWidth="40"
                    strokeDasharray="352 502"
                    strokeDashoffset="125"
                    transform="rotate(-90 100 100)"></circle>
                  {/* Class B: 24% */}
                  <circle cx="100" cy="100" r="80" fill="none" 
                    stroke="#f39c12" strokeWidth="40"
                    strokeDasharray="120 502"
                    strokeDashoffset="477"
                    transform="rotate(-90 100 100)"></circle>
                  {/* Class C: 5.9% */}
                  <circle cx="100" cy="100" r="80" fill="none" 
                    stroke="#27ae60" strokeWidth="40"
                    strokeDasharray="30 502"
                    strokeDashoffset="597"
                    transform="rotate(-90 100 100)"></circle>
                  <text x="100" y="95" textAnchor="middle" fontSize="20" fontWeight="700" fill="#2c3e50">¥2.45M</text>
                  <text x="100" y="115" textAnchor="middle" fontSize="12" fill="#7f8c8d">総在庫価値</text>
                </svg>
              </div>
              
              <div className="donut-legend">
                <div className="donut-legend-item class-a">
                  <div className="legend-dot"></div>
                  <div className="legend-info">
                    <span className="legend-label">クラスA</span>
                    <span className="legend-value">70.1%</span>
                  </div>
                </div>
                <div className="donut-legend-item class-b">
                  <div className="legend-dot"></div>
                  <div className="legend-info">
                    <span className="legend-label">クラスB</span>
                    <span className="legend-value">24.0%</span>
                  </div>
                </div>
                <div className="donut-legend-item class-c">
                  <div className="legend-dot"></div>
                  <div className="legend-info">
                    <span className="legend-label">クラスC</span>
                    <span className="legend-value">5.9%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 詳細カード */}
            <div className="abc-details-section">
              <h4>クラス別詳細</h4>
              <div className="abc-cards">
                {mockReportData.abcAnalysis.map((item) => (
                  <div key={item.category} className={`abc-card abc-${item.category.toLowerCase()}`}>
                    <div className="abc-card-header">
                      <span className="abc-class">クラス {item.category}</span>
                      <span className="abc-percentage">{item.percentage}%</span>
                    </div>
                    <div className="abc-card-body">
                      <div className="abc-stat">
                        <span className="stat-label">アイテム数</span>
                        <span className="stat-value">{item.items}</span>
                      </div>
                      <div className="abc-stat">
                        <span className="stat-label">在庫価値</span>
                        <span className="stat-value">¥{item.value.toLocaleString()}</span>
                      </div>
                      <div className="abc-description">{item.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {reportType === 'turnover' && (
        <div className="report-section">
          <h3>🔄 在庫回転率分析</h3>
          <p className="report-description">
            月別の在庫回転率を表示し、在庫効率の改善点を特定します
          </p>
          
          <div className="turnover-container">
            <div className="turnover-chart">
              <h4>月別在庫回転率推移</h4>
              <div className="chart-wrapper">
                <div className="chart-y-axis">
                  <span>4.0</span>
                  <span>3.5</span>
                  <span className="target-label">3.0 (目標)</span>
                  <span>2.5</span>
                  <span>2.0</span>
                  <span>1.5</span>
                </div>
                <div className="chart-area">
                  <div className="chart-grid">
                    {[4.0, 3.5, 3.0, 2.5, 2.0, 1.5].map((value, i) => (
                      <div key={i} className={`grid-line ${value === 3.0 ? 'target-line' : ''}`}></div>
                    ))}
                  </div>
                  <div className="chart-bars">
                    {mockReportData.turnoverRate.map((item, index) => (
                      <div key={index} className="bar-group">
                        <div className="bar-wrapper">
                          <div 
                            className={`turnover-bar ${item.status}`}
                            style={{ height: `${((item.rate - 1.5) / 2.5) * 100}%` }}
                          >
                            <span className="bar-value">{item.rate}</span>
                          </div>
                        </div>
                        <div className="bar-label">{item.period.replace('2024年', '').replace('月', '月')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="turnover-legend">
                <div className="legend-item">
                  <div className="legend-color above"></div>
                  <span>目標達成</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color below"></div>
                  <span>要改善</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {reportType === 'level' && (
        <div className="report-section">
          <h3>📈 在庫レベル分析</h3>
          <p className="report-description">
            カテゴリ別の在庫レベルを分析し、最適在庫との比較を表示します
          </p>
          
          <div className="level-analysis-container">
            {/* プログレスバー形式 */}
            <div className="level-bars-section">
              <h4>カテゴリ別在庫充足率</h4>
              <div className="level-bars">
                {mockReportData.stockLevel.map((item, index) => (
                  <div key={index} className="level-bar-item">
                    <div className="level-bar-header">
                      <span className="category-name">{item.category}</span>
                      <span className="category-percentage">{item.percentage.toFixed(1)}%</span>
                    </div>
                    <div className="level-bar-wrapper">
                      <div 
                        className={`level-bar ${
                          item.percentage >= 90 ? 'excellent' : 
                          item.percentage >= 80 ? 'good' : 
                          item.percentage >= 70 ? 'warning' : 'danger'
                        }`}
                        style={{ width: `${item.percentage}%` }}
                      ></div>
                    </div>
                    <div className="level-bar-footer">
                      <span>現在: {item.current}</span>
                      <span>最適: {item.optimal}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* サマリーカード */}
            <div className="level-summary-section">
              <h4>在庫状況サマリー</h4>
              <div className="level-summary-cards">
                <div className="summary-stat excellent">
                  <div className="stat-icon">✓</div>
                  <div className="stat-content">
                    <div className="stat-number">
                      {mockReportData.stockLevel.filter(i => i.percentage >= 90).length}
                    </div>
                    <div className="stat-label">優良カテゴリ</div>
                  </div>
                </div>
                <div className="summary-stat warning">
                  <div className="stat-icon">!</div>
                  <div className="stat-content">
                    <div className="stat-number">
                      {mockReportData.stockLevel.filter(i => i.percentage >= 70 && i.percentage < 90).length}
                    </div>
                    <div className="stat-label">注意カテゴリ</div>
                  </div>
                </div>
                <div className="summary-stat danger">
                  <div className="stat-icon">✕</div>
                  <div className="stat-content">
                    <div className="stat-number">
                      {mockReportData.stockLevel.filter(i => i.percentage < 70).length}
                    </div>
                    <div className="stat-label">改善必要</div>
                  </div>
                </div>
              </div>
              
              <div className="level-recommendations">
                <h5>推奨アクション</h5>
                <ul>
                  {mockReportData.stockLevel
                    .filter(item => item.percentage < 85)
                    .map((item, index) => (
                      <li key={index}>
                        <strong>{item.category}</strong>: 
                        {item.optimal - item.current}個の追加発注を推奨
                      </li>
                    ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

