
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
};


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
        try {
          const userData = await getUser();
          const otherUsersData = await getOtherUsers();
          
          // FirebaseのUserオブジェクトをプレーンなオブジェクトに明示的に変換する
          // これにより、シリアライズ不可能な型（Timestampなど）がpropsに含まれるのを防ぐ
          const toPlainUser = (u: User): PlainUser => ({
            id: u.id,
            name: u.name,
            email: u.email,
            avatarUrl: u.avatarUrl,
            balance: u.balance,
            stripeAccountId: u.stripeAccountId,
          });

          setUser(toPlainUser(userData));
          setOtherUsers(otherUsersData.map(toPlainUser));
          
          setIsStripeConfigured(!!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
        } catch (error) {
            console.error("Failed to fetch user data:", error);
            // エラーが発生した場合、ログインページにリダイレクトするか、エラーメッセージを表示する
            router.push('/login');
        }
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
