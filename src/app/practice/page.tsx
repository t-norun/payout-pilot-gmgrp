
'use client';

import React, { useState, useEffect } from 'react';
import { getUser, getOpponent, User } from "@/lib/user";
import { TaskClient } from "@/components/challenge-client";
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';

export default function PracticePage() {
  const { user: authUser, loading: authLoading } = useAuth();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [opponent, setOpponent] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !authUser) {
      router.push('/login');
    } else if (authUser) {
      const fetchData = async () => {
        setLoading(true);
        try {
          const [userData, opponentData] = await Promise.all([
            getUser(),
            getOpponent()
          ]);
          
          if (!userData) {
             // User document might still be creating, retry or handle gracefully
            setTimeout(() => fetchData(), 1000);
            return;
          }

          setUser(userData);
          setOpponent(opponentData);
        } catch (error) {
          console.error("Failed to fetch practice data:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }
  }, [authUser, authLoading, router]);

  if (authLoading || loading || !user || !opponent) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }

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
