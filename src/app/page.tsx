
'use client'
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from "@/context/auth-context";
import { getUser, getOtherUsers, User } from "@/lib/user";
import { HomePageClient } from "@/components/home-page-client";
import { Loader2 } from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';

export default function Home() {
  const { user: authUser, loading: authLoading } = useAuth();
  const router = useRouter();
  
  const [user, setUser] = useState<User | null>(null);
  const [otherUsers, setOtherUsers] = useState<User[]>([]);
  const [isStripeConfigured, setIsStripeConfigured] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !authUser) {
      router.push('/login');
    } else if (authUser) {
      const fetchData = async () => {
        try {
          // Pass authUser to ensure we can create a user doc if it doesn't exist
          const userData = await getUser(authUser);
          if (!userData) {
            // This might happen if the user document is still being created.
            // A simple retry or a more robust listener-based approach could be used.
            setTimeout(() => fetchData(), 1000); // Simple retry
            return;
          }
          const otherUsersData = await getOtherUsers();
          
          setUser(userData);
          setOtherUsers(otherUsersData);
          
          const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
          setIsStripeConfigured(!!stripeKey);

        } catch (error) {
            console.error("Failed to fetch user data:", error);
            // Optionally, handle the error, e.g., show a message or redirect
        } finally {
            setDataLoading(false);
        }
      };
      fetchData();
    }
  }, [authUser, authLoading, router]);


  if (authLoading || dataLoading || !user || !authUser) {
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
