import type { ComponentType } from 'react';
import type { LessonData } from '../../types';
import { WEEK00_LESSON, WEEK01_LESSONS } from '../../data/week01';
import { WEEK02_LESSONS } from '../../data/week02';
import { WEEK03_LESSONS } from '../../data/week03';
import { WEEK04_LESSONS } from '../../data/week04';
import { WEEK05_LESSONS } from '../../data/week05';
import { Week0Overview } from './Week0Overview';
import { Permissions } from './Permissions';
import { Hierarchy } from './Hierarchy';
import { BillingLag } from './BillingLag';
import { AuthPaths } from './Patterns';
import {
  Week2OverviewViz,
  Week2ServiceVsJobViz,
  Week2RevisionTrafficViz,
  Week2ScalingViz,
  Week2RegistryViz,
} from './Week2Patterns';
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
import {
  Week5ConnectionMapViz,
  VpcSubnetCidrViz,
  RouteFirewallStatefulViz,
  PgaCloudNatViz,
  CloudRunAsymmetricVpcViz,
} from './Week5Patterns';
import type { Unit } from '../ui/Shell';

const ALL_LESSONS: LessonData[] = [
  WEEK00_LESSON,
  ...WEEK01_LESSONS,
  ...WEEK02_LESSONS,
  ...WEEK03_LESSONS,
  ...WEEK04_LESSONS,
  ...WEEK05_LESSONS,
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
  'w03-p0': '受付時は14日、回答作成前に30日へ改訂されたら、何を手掛かりに答える？',
  'w03-p1': '同じ manual.json を上書きしたのに、14日版と30日版の両方を読めるのはなぜ？',
  'w03-p2': '担当 A も担当 B も検証に通ったのに、後から公開すると古い規約へ戻るのはなぜ？',
  'w03-p3': 'キューへの登録は1回だけなのに、ワーカーへ同じ依頼が2回届くのはなぜ？',
  'w03-p4': '午前2時の「起動成功」が記録されているのに、まだ改訂版が公開されないのはなぜ？',
  'w04-p0': 'ワーカーを呼ぶ権限はあるのに「403」で止まるとき、次に誰の権限を調べる？',
  'w04-p1': '手元では通った検査とビルドが、Cloud Build で食い違うのはどこに境界があるから？',
  'w04-p2': '画面のない Cloud Run の記録はどこに残り、今日作る転送設定で過去分も送れる？',
  'w04-p3': '20人中1人が2秒以上待っても p95 が動かず、全体合算では新版の異常が薄まるのはなぜ？',
  'w04-p4': '旧版を100%に戻したあとも新版の500ログが見えるとき、本当に復旧したかどう確かめる？',
  'w05-p0': 'IAM 権限は揃っているのに検索 VM へ繋がらないとき、どこで止まったかをどう切り分ける？',
  'w05-p1': '同じ VPC の東京と米国はなぜ VPN なしで届き、サブネットを広げられない場合があるのはなぜ？',
  'w05-p2': '許可と拒否のルールが同じ優先度で並んだらどちらが優先され、応答の通信に逆方向ルールが要らないのはなぜ？',
  'w05-p3': '外部 IP なし VM から GCS には Cloud NAT なしで届くのに、外部からの新規 Webhook を NAT で受けられないのはなぜ？',
  'w05-p4': 'Cloud Run の受信には VPC FW が適用されず、送信設定を変えると検索 VM には届いても外部 API に届かなくなるのはなぜ？',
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
const scaleScope =
  '起動時間・処理時間・待機期限は説明用の例です。実際の挙動や課金はリージョンのクォータと最新の公式仕様を確認してください。';
const deliveryScope = '図の時刻と試行回数は一例です。配信結果は宛先の応答と再試行設定で変わります。';
const obsScope = '図の件数・遅延・保持条件は設計例です。実環境では各サービスの最新クォータと料金を確認してください。';
const netScope = '図の IP 範囲・ポート・優先度は説明用の例です。実環境ではプロジェクトの CIDR 計画・クォータ・料金を確認してください。';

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
  unit('w02-p0', () => <Week2OverviewViz />),
  unit('w02-p1', () => <Week2ServiceVsJobViz />),
  unit('w02-p2', Week2RevisionTrafficViz, releaseScope),
  unit('w02-p3', Week2ScalingViz, scaleScope),
  unit('w02-p4', () => <Week2RegistryViz />),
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
  unit('w05-p0', Week5ConnectionMapViz, netScope),
  unit('w05-p1', VpcSubnetCidrViz, netScope),
  unit('w05-p2', RouteFirewallStatefulViz, netScope),
  unit('w05-p3', PgaCloudNatViz, netScope),
  unit('w05-p4', CloudRunAsymmetricVpcViz, netScope),
];
