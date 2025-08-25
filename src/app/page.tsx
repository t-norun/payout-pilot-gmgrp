
import { getUser, getOtherUsers } from "@/lib/user";
import { HomePageClient } from "@/components/home-page-client";

export default async function Home() {
  const user = await getUser();
  const otherUsers = await getOtherUsers();
  const isStripeConfigured = !!process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY.startsWith('sk_test_');

  return (
    <HomePageClient
      user={user}
      otherUsers={otherUsers}
      isStripeConfigured={isStripeConfigured}
    />
  );
}
