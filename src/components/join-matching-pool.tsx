
'use client';
import React, { useTransition, useCallback } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Clock } from "lucide-react";
import { joinWaitingList } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

interface AppUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  balance: number;
  stripeAccountId: string | null;
  status: 'available' | 'waiting' | 'in-task';
  taskAmount: number;
}

const formatCurrency = (amount: number) => {
    if (amount === null || amount === undefined) {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
      }).format(0);
    }
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount / 100);
}


export function JoinMatchingPool({ taskAmount, user }: { taskAmount: number, user: AppUser }) {
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const totalAmount = taskAmount + taskAmount * 0.5;

    const handleJoin = useCallback(() => {
        startTransition(async () => {
            const formData = new FormData();
            formData.append('amount', taskAmount.toString());
            const result = await joinWaitingList(formData);

            if (result.error) {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
            } else {
                toast({ title: 'Success!', description: 'You have been added to the matching pool.' });
            }
        });
    }, [taskAmount, toast]);

    return (
        <Card className="w-full shadow-2xl">
            <CardHeader>
                <div className="flex items-center gap-3">
                    <Clock className="h-6 w-6 text-primary" />
                    <CardTitle className="text-2xl font-bold">Automatic Matching</CardTitle>
                </div>
                <CardDescription>
                    Can't find a partner? Join the waiting list to be matched automatically.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-center text-muted-foreground">
                    You will be matched with another user who has set the same task fee of{' '}
                    <span className="font-bold text-primary">{formatCurrency(taskAmount)}</span>.
                </p>
            </CardContent>
            <CardFooter>
                 <Button onClick={handleJoin} disabled={isPending || user.balance < totalAmount || user.status === 'waiting'} className="w-full">
                    {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {user.status === 'waiting' ? 'Waiting for a partner...' : 'Join Matching Pool'}
                 </Button>
            </CardFooter>
        </Card>
    );
}
