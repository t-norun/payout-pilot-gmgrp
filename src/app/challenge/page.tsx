import { getUser, getUserById } from "@/lib/user";
import { TaskClient } from "@/components/challenge-client";
import { redirect } from 'next/navigation';

export default async function TaskPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  const user = await getUser();

  const opponentId = typeof searchParams.opponentId === 'string' ? searchParams.opponentId : null;
  if (!opponentId) {
    redirect('/');
  }
  const opponent = await getUserById(opponentId);


  const amount = typeof searchParams.amount === 'string' ? parseInt(searchParams.amount, 10) : 0;
  const userClientSecret = typeof searchParams.userClientSecret === 'string' ? searchParams.userClientSecret : null;
  const opponentClientSecret = typeof searchParams.opponentClientSecret === 'string' ? searchParams.opponentClientSecret : null;

  if (amount <= 0 || !userClientSecret || !opponentClientSecret) {
    redirect('/');
  }

  return (
    <TaskClient
      user={user}
      opponent={opponent}
      taskAmount={amount}
      userClientSecret={userClientSecret}
      opponentClientSecret={opponentClientSecret}
    />
  );
}
