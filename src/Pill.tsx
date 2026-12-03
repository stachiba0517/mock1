import React from 'react';

// 区分・状態の色分け
const colors: { [label: string]: string } = {
  入庫: 'green',
  出庫: 'orange',
  調整: 'gray',
  受注: 'blue',
  発注: 'purple',
  未処理: 'orange',
  処理中: 'blue',
  完了: 'green',
  キャンセル: 'gray',
  入荷: 'green',
  出荷: 'orange',
  欠品: 'red',
  要発注: 'red',
  入荷待ち: 'blue',
  過剰: 'purple',
  適正: 'gray',
  遅れ: 'red'
};

export default function Pill({ label }: { label: string }) {
  return <span className={`pill pill-${colors[label] || 'gray'}`}>{label}</span>;
}
