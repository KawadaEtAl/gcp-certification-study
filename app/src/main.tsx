import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StudyShell } from './study-light/ui/Shell';
import { units } from './study-light/examples/catalog';
import './study-light/study.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StudyShell
      units={units}
      defaultUnitId="w05-p0"
      weekTitles={{
        0: 'Google Cloud 全体地図と 24 週計画',
        1: 'IAM と Cloud Run の基礎',
        2: 'Cloud Run の運用とリリース',
        3: '版管理・状態設計・非同期処理と定期実行',
        4: '認証基盤整理・Cloud Build・Logging・Monitoring・リリース検証',
        5: 'VPC・サブネット・ルート・ファイアウォール・Cloud NAT と Cloud Run 接続',
      }}
    />
  </StrictMode>,
);
