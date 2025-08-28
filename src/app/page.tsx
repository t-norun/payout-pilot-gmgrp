
'use client'
import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from "@/context/auth-context";
import { getUser, getOtherUsers, User } from "@/lib/user";
import { HomePageClient } from "@/components/home-page-client";
import { Loader2 } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';


// HomePageClientに渡すためのプレーンなオブジェクト型
// Firebaseから取得した生のオブジェクトではなく、必要なデータだけを持つ安全な型を定義
type PlainUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  balance: number;
  stripeAccountId: string | null;
  status: 'available' | 'waiting' | 'in-task';
  taskAmount: number;
};


export default function Home() {
  const { user: authUser, loading } = useAuth();
  const router = useRouter();
  
  const [user, setUser] = React.useState<User | null>(null);
  const [otherUsers, setOtherUsers] = React.useState<User[]>([]);
  const [isStripeConfigured, setIsStripeConfigured] = React.useState(false);
  const [dataLoading, setDataLoading] = React.useState(true);

  useEffect(() => {
    if (!loading && !authUser) {
      router.push('/login');
    } else if (authUser) {
      const fetchData = async () => {
        try {
          // getUser can return null if user doc doesn't exist yet
          const userData = await getUser();
          if (!userData) {
            // User document might still be creating, retry or handle gracefully
            // For now, we'll wait a bit and retry. A better solution might involve Firestore listeners.
            setTimeout(() => fetchData(), 1000);
            return;
          }
          const otherUsersData = await getOtherUsers();
          
          setUser(userData);
          setOtherUsers(otherUsersData);
          
          const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
          setIsStripeConfigured(!!stripeKey);

        } catch (error) {
            console.error("Failed to fetch user data:", error);
            // Handle error, e.g., show a message or redirect
        } finally {
            setDataLoading(false);
        }
      };
      fetchData();
    }
  }, [authUser, loading, router]);


  if (loading || dataLoading || !user) {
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
