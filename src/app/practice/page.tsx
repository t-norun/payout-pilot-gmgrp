import { getUser, getOpponent } from "@/lib/user";
import { TaskClient } from "@/components/challenge-client";

export default async function PracticePage() {
  const user = await getUser();
  const opponent = await getOpponent();

  return (
    <TaskClient
      user={user}
      opponent={opponent}
      taskAmount={0}
      userClientSecret=""
      opponentClientSecret=""
      isPractice={true}
    />
  );
}
