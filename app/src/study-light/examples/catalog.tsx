import type { ComponentType } from 'react';
import type { LessonData } from '../../types';
import { WEEK00_LESSON, WEEK01_LESSONS } from '../../data/week01';
import { WEEK02_LESSONS } from '../../data/week02';
import { WEEK03_LESSONS } from '../../data/week03';
import { WEEK04_LESSONS } from '../../data/week04';
import { Week0Overview } from './Week0Overview';
import { Permissions } from './Permissions';
import { Hierarchy } from './Hierarchy';
import { BillingLag } from './BillingLag';
import { AuthPaths, OverviewMap, ServiceVsJob, Traffic, Capacity, RegistryFlow } from './Patterns';
import {
  Week3OverviewMap, StorageVersioningViz, FirestorePointerViz, CloudTasksIdempotencyViz, SchedulerIntegrationViz,
} from './Week3Patterns';
import {
  Week4AuthAndOverviewMap,
  CloudBuildFlowViz,
  CloudLoggingViz,
  CloudMonitoringViz,
  ReleaseVerificationViz,
} from './Week4Patterns';
import type { Unit } from '../ui/Shell';

const ALL_LESSONS: LessonData[] = [
  WEEK00_LESSON,
  ...WEEK01_LESSONS,
  ...WEEK02_LESSONS,
  ...WEEK03_LESSONS,
  ...WEEK04_LESSONS,
];

const questions: Partial<Record<LessonData['id'], string>> = {
  'w00-overview': '社内マニュアルに答えるアプリを、どのサービスを組み合わせて作る？',
  'w01-p1': 'ポータルから呼べても資料を読めないとき、誰の権限を調べる？',
  'w01-p2': '秘密鍵を配らずに、アプリはどうやって身元を証明する？',
  'w01-p3': '新しく追加した秘密まで読めるのは、どこで権限を与えたから？',
  'w01-p4': '予算を超えてから通知が届くまで、利用と課金はどうなる？',
  'w02-p0': '同じイメージから、昼の検索と夜の索引更新をどう動かす？',
  'w02-p1': '夜間の索引更新で一部が失敗したら、どこからやり直す？',
  'w02-p2': '旧版を100%に戻した後も、新版から500が返るのはなぜ？',
  'w02-p3': '同じ200件を3台で受けても、処理が遅いと何件が429になる？',
  'w02-p4': '昨日と同じタグを使っても、別のイメージが動くのはなぜ？',
  'w03-p0': '大きい原本・状態・非同期依頼・定期起動を、どの箱へどう分ける？',
  'w03-p1': '本番の検索索引を上書きして壊さないために、版管理と公開をどう分ける？',
  'w03-p2': 'PDF 本文と最新版ポインタは、なぜ Cloud Storage と Firestore に分ける？',
  'w03-p3': '同じタスクが再配信されたとき、二重処理を防ぐ最終責任はどこにある？',
  'w03-p4': '毎晩 2 時に設定したつもりが午前 11 時に動き、ジョブ起動で認証に失敗するのはなぜ？',
  'w04-p0': '自作 SA とサービスエージェント、ADC、OIDC / OAuth はどう繋がり、第4週のビルド〜監視へどう活きる？',
  'w04-p1': '専用ビルド SA を指定した Cloud Build で、ログエラーや本番権限の混入をどう防ぐ？',
  'w04-p2': '入口 403 とアプリ 500 はどのログで見分け、監査ログの保持と転送はどう設計する？',
  'w04-p3': 'ログとメトリクスはどう分業し、平均遅延や高カーディナリティの罠をどう避ける？',
  'w04-p4': 'カナリア配信でエラーが急増したとき、切り分け・切り戻し・復旧確認は何を順に見る？',
};

function unit(
  id: LessonData['id'],
  Diagram: ComponentType<{ hidden: boolean }>,
  scope?: string,
): Unit {
  const lesson = ALL_LESSONS.find((l) => l.id === id);
  if (!lesson) throw Error('単元が見つかりません ' + id);
  return {
    lesson,
    name: lesson.shortTitle,
    title: lesson.title,
    question: questions[id] ?? lesson.tagline,
    Diagram,
    scope,
  };
}

const releaseScope =
  '切り戻し時間や台数は説明用の例です。実際の反映時間・稼働台数・費用を保証するものではありません。';
const deliveryScope = '図の時刻と試行回数は一例です。配信結果は宛先の応答と再試行設定で変わります。';
const obsScope = '図の件数・遅延・保持条件は設計例です。実環境では各サービスの最新クォータと料金を確認してください。';

export const units: Unit[] = [
  unit('w00-overview', () => <Week0Overview />),
  unit('w01-p1', Permissions),
  unit('w01-p2', () => <AuthPaths />),
  unit('w01-p3', () => <Hierarchy />),
  unit(
    'w01-p4',
    () => <BillingLag />,
    'ここで扱うのは通知のみの予算です。支出上限を設定する予算は含みません。利用量の制御にかかる時間や請求総額は保証されません。',
  ),
  unit('w02-p0', () => <OverviewMap />, releaseScope),
  unit('w02-p1', () => <ServiceVsJob />),
  unit('w02-p2', Traffic, releaseScope),
  unit('w02-p3', Capacity, releaseScope),
  unit('w02-p4', () => <RegistryFlow />),
  unit('w03-p0', Week3OverviewMap),
  unit('w03-p1', StorageVersioningViz),
  unit('w03-p2', FirestorePointerViz),
  unit('w03-p3', CloudTasksIdempotencyViz, deliveryScope),
  unit('w03-p4', SchedulerIntegrationViz, deliveryScope),
  unit('w04-p0', Week4AuthAndOverviewMap),
  unit('w04-p1', CloudBuildFlowViz),
  unit('w04-p2', CloudLoggingViz, obsScope),
  unit('w04-p3', CloudMonitoringViz, obsScope),
  unit('w04-p4', ReleaseVerificationViz, releaseScope),
];
