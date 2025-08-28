'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { getUser, getUserById, User } from "@/lib/user";
import { TaskClient } from "@/components/challenge-client";
import { Loader2 } from 'lucide-react';

export default function ChallengePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user: authUser, loading: authLoading } = useAuth();
  
  const [user, setUser] = useState<User | null>(null);
  const [opponent, setOpponent] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Extract search params
  const opponentId = searchParams.get('opponentId');
  const amountStr = searchParams.get('amount');
  const userClientSecret = searchParams.get('userClientSecret');
  const opponentClientSecret = searchParams.get('opponentClientSecret');
  
  useEffect(() => {
    // Redirect if auth is done and no user
    if (!authLoading && !authUser) {
      router.push('/login');
      return;
    }

    // Redirect if required params are missing
    if (!opponentId || !amountStr || !userClientSecret || !opponentClientSecret) {
      router.push('/');
      return;
    }

    if (authUser) {
      const fetchData = async () => {
        try {
          const [userData, opponentData] = await Promise.all([
            getUser(authUser),
            getUserById(opponentId)
          ]);
          
          if (!userData || !opponentData) {
            // Data couldn't be fetched, maybe redirect or show error
             router.push('/');
             return;
          }

          setUser(userData);
          setOpponent(opponentData);
        } catch (error) {
          console.error("Failed to fetch challenge data:", error);
          router.push('/'); // Redirect on error
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [authUser, authLoading, opponentId, amountStr, userClientSecret, opponentClientSecret, router]);

  if (authLoading || loading || !user || !opponent) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

  const amount = parseInt(amountStr || '0', 10);

  return (
    <TaskClient
      user={user}
      opponent={opponent}
      taskAmount={amount}
      userClientSecret={userClientSecret || ''}
      opponentClientSecret={opponentClientSecret || ''}
    />
  );
}
