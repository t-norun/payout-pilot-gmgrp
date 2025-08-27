
import Stripe from 'stripe';

// 環境変数が存在しない場合でもクラッシュしないようにする
// デプロイ成功後、Firebaseコンソールで環境変数を設定すれば、この部分が機能するようになる
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_DUMMY_KEY', {
  apiVersion: '2024-06-20',
  typescript: true,
});
