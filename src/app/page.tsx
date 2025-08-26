
'use client'
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from "@/context/auth-context";
import { getUser, getOtherUsers, User } from "@/lib/user";
import { HomePageClient } from "@/components/home-page-client";
import { Loader2 } from 'lucide-react';

// HomePageClientに渡すためのプレーンなオブジェクト型
type PlainUser = Omit<User, 'metadata'>;


export default function Home() {
  const { user: authUser, loading } = useAuth();
  const router = useRouter();
  
  const [user, setUser] = React.useState<PlainUser | null>(null);
  const [otherUsers, setOtherUsers] = React.useState<PlainUser[]>([]);
  const [isStripeConfigured, setIsStripeConfigured] = React.useState(false);

  useEffect(() => {
    if (!loading && !authUser) {
      router.push('/login');
    } else if (authUser) {
      const fetchData = async () => {
        const userData = await getUser();
        const otherUsersData = await getOtherUsers();
        
        // FirebaseのUserオブジェクトをプレーンなオブジェクトに変換
        const plainUser: PlainUser = { ...userData };
        const plainOtherUsers: PlainUser[] = otherUsersData.map(u => ({ ...u }));

        setUser(plainUser);
        setOtherUsers(plainOtherUsers);
        setIsStripeConfigured(!!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
      };
      fetchData();
    }
  }, [authUser, loading, router]);


  if (loading || !authUser || !user) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <HomePageClient
      user={user}
      otherUsers={otherUsers}
      isStripeConfigured={isStripeConfigured}
      authUser={authUser}
    />
  );
}
