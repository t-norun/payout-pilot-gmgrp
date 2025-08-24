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

  const amount = typeof searchParams.amount === 'string' ? parseInt(searchParams.amount, 10) : 0;
  const userClientSecret = typeof searchParams.userClientSecret === 'string' ? searchParams.userClientSecret : null;
  const opponentClientSecret = typeof searchParams.opponentClientSecret === 'string' ? searchParams.opponentClientSecret : null;

  if (amount <= 0 || !userClientSecret || !opponentClientSecret) {
    redirect('/');
  }

  return (
    <ChallengeClient
      user={user}
      opponent={opponent}
      challengeAmount={amount}
      userClientSecret={userClientSecret}
      opponentClientSecret={opponentClientSecret}
    />
  );
}
