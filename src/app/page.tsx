import { getUser, getOpponent } from "@/lib/user";
import { resetDemo } from "@/app/actions";
import { ChallengeClient } from "@/components/challenge-client";

export default async function Home() {
  const user = await getUser();
  const opponent = await getOpponent();
  const isStripeConfigured = !!process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith('sk_test_');

  return (
    <ChallengeClient 
      user={user} 
      opponent={opponent} 
      isStripeConfigured={isStripeConfigured}
      resetAction={resetDemo} 
    />
  );
}
