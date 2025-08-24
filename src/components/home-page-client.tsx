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

    return (
        <Elements stripe={stripePromise}>
            <HomePageContent user={user} />
        </Elements>
    );
}

function HomePageContent({ user }: { user: User }) {
    const [challengeAmount, setChallengeAmount] = useState(1000); // Default to $10.00
    const [isMatching, setIsMatching] = useState(false);
    
    const feeAmount = challengeAmount * 0.50;
    const totalAmount = challengeAmount + feeAmount;

    return (
        <div className="flex min-h-screen w-full flex-col items-center bg-background text-foreground">
            <Header user={user} />
            <main className="flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 p-4">
                <Card className="w-full shadow-2xl">
                    <CardHeader className="text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                            <Wallet className="h-10 w-10 text-primary" />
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
                                disabled={isMatching}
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
                        {!isMatching ? (
                             <>
                                <Button onClick={() => setIsMatching(true)} size="lg" className="w-full max-w-xs shadow-lg">
                                    <Swords className="mr-2 h-5 w-5" />
                                    Find Match
                                </Button>
                                <p className="text-muted-foreground text-xs text-center px-4">
                                    You and your opponent will each be charged {formatCurrency(totalAmount)}. The winner receives both rewards plus a bonus from the fees.
                                </p>
                             </>
                        ) : (
                           <PaymentForm
                             challengeAmount={challengeAmount}
                             totalAmount={totalAmount}
                             onCancel={() => setIsMatching(false)}
                           />
                        )}
                    </CardFooter>
                </Card>
            </main>
        </div>
    );
}


function PaymentForm({ challengeAmount, totalAmount, onCancel }: { challengeAmount: number; totalAmount: number; onCancel: () => void; }) {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const stripe = useStripe();
    const elements = useElements();
    const [clientSecrets, setClientSecrets] = useState<{userClientSecret: string | null, opponentClientSecret: string | null}>({userClientSecret: null, opponentClientSecret: null});

    // Step 1: Create Payment Intents on component mount
    useEffect(() => {
        startTransition(async () => {
            const formData = new FormData();
            formData.append('amount', challengeAmount.toString());
            const result = await createChallenge(formData);
            
            if (result.accountLinkUrl) {
                window.open(result.accountLinkUrl, '_blank');
                onCancel();
                return;
            }
            if (result.error) {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
                onCancel();
            }
            if (result.userClientSecret && result.opponentClientSecret) {
                setClientSecrets({userClientSecret: result.userClientSecret, opponentClientSecret: result.opponentClientSecret});
            }
        });
    }, [challengeAmount, onCancel, toast]);


    // Step 2: Handle payment submission
    const handlePayAndStart = async () => {
      if (!stripe || !elements || !clientSecrets.userClientSecret || !clientSecrets.opponentClientSecret) {
        toast({ variant: 'destructive', title: 'Error', description: 'Stripe is not ready or client secrets are missing.' });
        return;
      }

      startTransition(async () => {
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
           toast({ variant: 'destructive', title: 'Error', description: 'Card details not found.' });
           return;
        }
        
        // Confirm user's payment
        const { error: userError } = await stripe.confirmCardPayment(clientSecrets.userClientSecret!, {
          payment_method: { card: cardElement },
        });
        if (userError) {
          toast({ variant: 'destructive', title: 'Your Payment Failed', description: userError.message ?? "An unknown error occurred." });
          onCancel();
          return;
        }

        // Confirm opponent's payment
        const { error: opponentError } = await stripe.confirmCardPayment(clientSecrets.opponentClientSecret!, {
          payment_method: { card: cardElement },
        });
        if (opponentError) {
          // In a real app, you'd want to refund the user's payment here.
          toast({ variant: 'destructive', title: 'Opponent Payment Failed', description: opponentError.message ?? "An unknown error occurred." });
          onCancel();
          return;
        }
        
        toast({ title: 'Payments Successful!', description: 'Redirecting to challenge...'});
        
        // Step 3: Redirect to challenge page with client secrets
        router.push(`/challenge?amount=${challengeAmount}&userClientSecret=${clientSecrets.userClientSecret}&opponentClientSecret=${clientSecrets.opponentClientSecret}`);
      });
    }

    return (
        <div className="w-full max-w-sm animate-in fade-in-50 duration-500 flex flex-col gap-4">
            <Card>
                <CardHeader>
                    <CardTitle>Enter Payment Details</CardTitle>
                    <CardDescription>Both players will be charged {formatCurrency(totalAmount)} to start.</CardDescription>
                </CardHeader>
                <CardContent>
                  <CardElement options={{style: { base: { fontSize: '16px', color: '#424770', '::placeholder': {color: '#aab7c4'} }}}}/>
                </CardContent>
            </Card>
            <Button onClick={handlePayAndStart} disabled={isPending || !stripe || !elements || !clientSecrets.userClientSecret} className="w-full">
                {(isPending || !clientSecrets.userClientSecret) && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                Pay and Begin Challenge
            </Button>
            <Button variant="ghost" onClick={onCancel} disabled={isPending}>
                Cancel
            </Button>
        </div>
    )
}


function Header({ user }: { user: User }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <Logo className="h-7 w-7 text-primary" />
        <h1 className="text-xl font-bold tracking-tight text-primary">Payout Pilot</h1>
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
