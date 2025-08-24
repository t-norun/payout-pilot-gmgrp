'use client';
import React, { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RefreshCw, AlertTriangle, Wallet, Swords, ShieldX, Loader2 } from "lucide-react";
import { Logo } from "@/components/icons";
import { resetDemo, createChallenge } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import type { User } from '@/lib/user';
import Link from 'next/link';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : Promise.resolve(null);


interface HomePageClientProps {
    user: User;
    isStripeConfigured: boolean;
}

const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount / 100);

export function HomePageClient({ user, isStripeConfigured }: HomePageClientProps) {
    if (!isStripeConfigured) {
        return <StripeWarning/>
    }

    // This component now only handles the main page layout and challenge creation form.
    // The payment form logic will be triggered differently, likely via the wallet.
    return (
        <div className="flex min-h-screen w-full flex-col items-center bg-background text-foreground">
            <Header user={user} />
            <main className="flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 p-4">
                 <Elements stripe={stripePromise}>
                    <ChallengeSetupForm user={user} />
                </Elements>
            </main>
        </div>
    );
}

function ChallengeSetupForm({ user }: { user: User }) {
    const [challengeAmount, setChallengeAmount] = useState(1000); // Default to $10.00
    const router = useRouter();
    const { toast } = useToast();
    const [isPending, startTransition] = useTransition();
    const stripe = useStripe();
    const elements = useElements();

    const feeAmount = challengeAmount * 0.50;
    const totalAmount = challengeAmount + feeAmount;

    const handleStartChallenge = () => {
       startTransition(async () => {
          const formData = new FormData();
          formData.append('amount', challengeAmount.toString());
          const result = await createChallenge(formData);
          
          if (result.accountLinkUrl) {
              window.open(result.accountLinkUrl, '_blank');
              return;
          }
          if (result.error) {
              toast({ variant: 'destructive', title: 'Error', description: result.error });
              return;
          }
          if (!result.userClientSecret || !result.opponentClientSecret) {
              toast({ variant: 'destructive', title: 'Error', description: 'Could not create challenge.' });
              return;
          }
         
          // This is a placeholder for where payment would be confirmed
          // For now, we will just redirect to the challenge page
          toast({ title: 'Match Found!', description: 'Redirecting to challenge...'});
          router.push(`/challenge?amount=${challengeAmount}&userClientSecret=${result.userClientSecret}&opponentClientSecret=${result.opponentClientSecret}`);
      });
    };
    
    return (
        <Card className="w-full shadow-2xl">
            <CardHeader className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                    <Swords className="h-10 w-10 text-primary" />
                </div>
                <CardTitle className="text-3xl font-bold">Set Your Challenge</CardTitle>
                <CardDescription>
                    Select the reward amount. You will be matched with another player wagering the same amount.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 pt-2">
                <div className="w-full max-w-sm rounded-lg border p-4">
                    <div className="text-center">
                        <p className="text-sm font-medium text-muted-foreground">REWARD</p>
                        <p className="text-4xl font-bold text-primary">{formatCurrency(challengeAmount)}</p>
                    </div>
                </div>

                <div className="w-full px-4">
                    <Slider
                        defaultValue={[challengeAmount]}
                        value={[challengeAmount]}
                        onValueChange={(value) => setChallengeAmount(value[0])}
                        min={100} // $1.00
                        max={10000} // $100.00
                        step={100} // $1.00 increments
                    />
                </div>
                <div className="grid grid-cols-2 gap-4 text-center text-sm w-full">
                    <div>
                        <p className="font-medium text-muted-foreground">System Fee (50%)</p>
                        <p className="font-semibold">{formatCurrency(feeAmount)}</p>
                    </div>
                     <div>
                        <p className="font-medium text-muted-foreground">Total Stake</p>
                        <p className="font-semibold">{formatCurrency(totalAmount)}</p>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="flex-col gap-4">
               <Button onClick={handleStartChallenge} disabled={isPending} className="w-full max-w-sm">
                 {isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Swords className="mr-2 h-5 w-5" />}
                 Find Match
               </Button>
               <p className="text-muted-foreground text-xs text-center px-4">
                 Your wallet must have sufficient funds ({formatCurrency(totalAmount)}) to find a match.
               </p>
            </CardFooter>
        </Card>
    );
}

function Header({ user }: { user: User }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <Logo className="h-7 w-7 text-primary" />
        <h1 className="text-xl font-bold tracking-tight text-primary">Payout Pilot</h1>
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full ml-2">
                    <Wallet className="h-5 w-5" />
                    <span className="sr-only">Open Wallet</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuItem>Deposit</DropdownMenuItem>
                <DropdownMenuItem>Payout</DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex items-center gap-4">
        <form action={resetDemo}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full">
                  <RefreshCw className="h-4 w-4" />
                  <span className="sr-only">Reset Demo</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reset Demo Data</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </form>
         <div className='flex items-center gap-3'>
            <div className='text-right'>
                <div className='font-bold text-sm'>{user.name}</div>
                <div className='text-xs text-muted-foreground'>{formatCurrency(user.balance)}</div>
            </div>
            <Avatar>
                <AvatarImage src={user.avatarUrl} alt={user.name} data-ai-hint="avatar person" />
                <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
        </div>
      </div>
    </header>
  );
}

function StripeWarning() {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
                    <ShieldX className="h-10 w-10 text-destructive" />
                </div>
                <CardTitle className="mt-4 text-2xl font-bold">Stripe Not Configured</CardTitle>
                <CardDescription>
                    This application requires Stripe to function.
                </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col items-center gap-4">
                <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Action Required</AlertTitle>
                    <AlertDescription>
                        Please add your Stripe secret and publishable keys to a{' '}
                        <code className="relative mx-1 rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold">
                        .env.local
                        </code>{' '}
                        file in the project root.
                    </AlertDescription>
                </Alert>
                </CardContent>
            </Card>
        </div>
    );
}
