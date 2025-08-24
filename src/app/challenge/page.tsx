import { getUser, getOpponent } from "@/lib/user";
import { ChallengeClient } from "@/components/challenge-client";
import { redirect } from 'next/navigation';

export default async function ChallengePage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const user = await getUser();
  const opponent = await getOpponent();
  const isStripeConfigured = !!process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith('sk_test_');

  const amount = typeof searchParams.amount === 'string' ? parseInt(searchParams.amount, 10) : 0;

  if (amount <= 0) {
    redirect('/');
  }

  return (
    <ChallengeClient
      user={user}
      opponent={opponent}
      isStripeConfigured={isStripeConfigured}
      challengeAmount={amount}
    />
  );
}
