
'use client';
import React, { useState, useTransition, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RefreshCw, AlertTriangle, Wallet, ShieldX, Loader2, Landmark, ArrowLeftRight, Briefcase, FileCheck, Users, CheckSquare, Dumbbell, LogOut, Clock } from "lucide-react";
import { Logo } from "@/components/icons";
import { resetDemo, createTask, addFundsToWallet, confirmDeposit, requestPayout, joinWaitingList } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from './ui/dropdown-menu';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { ScrollArea } from './ui/scroll-area';
import { Checkbox } from './ui/checkbox';
import { useAuth } from '@/context/auth-context';
import type { User as FirebaseUser } from 'firebase/auth';

// サーバーから渡されるプレーンなUserオブジェクトの型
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

function StripeWarning() {
    return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
             <div className="absolute top-4 left-4 flex items-center gap-3">
                <Logo className="h-7 w-7 text-primary" />
                <h1 className="text-xl font-bold tracking-tight text-primary">
                Payout Pilot
                </h1>
            </div>
            <Card className="w-full max-w-lg">
                <CardHeader className="text-center">
                    <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
                    <CardTitle className="mt-4 text-2xl">Stripe Not Configured</CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert variant="destructive">
                        <ShieldX className="h-4 w-4" />
                        <AlertTitle>Action Required</AlertTitle>
                        <AlertDescription>
                            The application is missing critical Stripe API keys. Please add your Stripe Publishable Key to your environment variables to continue.
                        </AlertDescription>
                    </Alert>
                    <div className="mt-4 rounded-md bg-muted p-4 text-sm">
                        <p className="font-semibold">Need to find your keys?</p>
                        <p className="text-muted-foreground">
                            You can find your Stripe API keys on the <a href="https://dashboard.stripe.com/apikeys" target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">Stripe Developer Dashboard</a>.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}


const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : Promise.resolve(null);


interface HomePageClientProps {
    user: AppUser;
    otherUsers: AppUser[];
    isStripeConfigured: boolean;
    authUser: FirebaseUser;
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

export function HomePageClient({ user, otherUsers, isStripeConfigured, authUser }: HomePageClientProps) {
    const [taskAmount, setTaskAmount] = useState(user.taskAmount > 0 ? user.taskAmount : 100);

    if (!isStripeConfigured) {
        return <StripeWarning/>
    }

    return (
        <div className="flex min-h-screen w-full flex-col items-center bg-background text-foreground">
            <Header user={user} authUser={authUser} />
            <main className="flex w-full max-w-7xl flex-1 flex-col items-start justify-center gap-8 p-4 md:flex-row">
                <div className="w-full md:w-1/2">
                  <TaskSetupForm user={user} taskAmount={taskAmount} setTaskAmount={setTaskAmount} />
                </div>
                <div className="w-full space-y-8 md:w-1/2">
                    <AvailablePartners user={user} otherUsers={otherUsers} taskAmount={taskAmount} authUser={authUser} />
                    <JoinMatchingPool taskAmount={taskAmount} user={user} authUser={authUser} />
                </div>
            </main>
        </div>
    );
}

function TaskSetupForm({ user, taskAmount, setTaskAmount }: { user: AppUser, taskAmount: number, setTaskAmount: (value: number) => void }) {
    const feeAmount = taskAmount * 0.50;
    const totalAmount = taskAmount + feeAmount;
    
    return (
        <Card className="w-full shadow-2xl">
            <CardHeader className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4">
                    <FileCheck className="h-10 w-10 text-primary" />
                </div>
                <CardTitle className="text-3xl font-bold">Request Skill Verification</CardTitle>
                <CardDescription>
                    Set the task fee. A partner will be assigned for mutual skill verification.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-6 pt-2">
                <div className="w-full max-w-sm rounded-lg border p-4">
                    <div className="text-center">
                        <p className="text-sm font-medium text-muted-foreground">TASK FEE</p>
                        <p className="text-4xl font-bold text-primary">{formatCurrency(taskAmount)}</p>
                    </div>
                </div>

                <div className="w-full px-4">
                    <Slider
                        defaultValue={[taskAmount]}
                        value={[taskAmount]}
                        onValueChange={(value) => setTaskAmount(value[0])}
                        min={100} // $1.00
                        max={10000} // $100.00
                        step={100} // $1.00 increments
                        disabled={user.status === 'waiting'}
                    />
                </div>
                <div className="grid grid-cols-2 gap-4 text-center text-sm w-full">
                    <div>
                        <p className="font-medium text-muted-foreground">System Fee (50%)</p>
                        <p className="font-semibold">{formatCurrency(feeAmount)}</p>
                    </div>
                     <div>
                        <p className="font-medium text-muted-foreground">Total Commitment</p>
                        <p className="font-semibold">{formatCurrency(totalAmount)}</p>
                    </div>
                </div>
            </CardContent>
             <CardFooter className="flex-col gap-2">
               <p className="text-muted-foreground text-xs text-center px-4">
                 Your wallet must have sufficient funds ({formatCurrency(totalAmount)}) to be assigned a task.
               </p>
            </CardFooter>
        </Card>
    );
}

function AvailablePartners({ user, otherUsers, taskAmount, authUser }: { user: AppUser, otherUsers: AppUser[], taskAmount: number, authUser: FirebaseUser }) {
    const totalAmount = taskAmount + (taskAmount * 0.5);
    const availablePartners = otherUsers.filter(partner => 
        partner.status === 'waiting' && partner.taskAmount === taskAmount
    );

    const [selectedOpponent, setSelectedOpponent] = useState<AppUser | null>(null);

    return (
        <>
            <Card className="w-full shadow-2xl">
                <CardHeader>
                    <div className="flex items-center gap-3">
                        <Users className="h-6 w-6 text-primary" />
                        <CardTitle className="text-2xl font-bold">Available Partners</CardTitle>
                    </div>
                    <CardDescription>Select a partner to initiate a mutual skill verification.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[250px] pr-4">
                        <div className="flex flex-col gap-4">
                            {availablePartners.length > 0 ? (
                                availablePartners.map(opponent => (
                                    <div key={opponent.id} className="flex items-center justify-between rounded-lg border p-3">
                                        <div className="flex items-center gap-4">
                                            <Avatar>
                                                <AvatarImage src={opponent.avatarUrl} alt={opponent.name} data-ai-hint="avatar person" />
                                                <AvatarFallback>{opponent.name.slice(0, 2)}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="font-semibold">{opponent.name}</p>
                                                <p className="text-sm text-muted-foreground">Task Fee: {formatCurrency(opponent.taskAmount)}</p>
                                            </div>
                                        </div>
                                        <Button 
                                            size="sm" 
                                            onClick={() => setSelectedOpponent(opponent)}
                                            disabled={user.balance < totalAmount}
                                        >
                                            <Briefcase className="mr-2 h-4 w-4" />
                                            Request Task
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center text-muted-foreground py-10">
                                    No available partners for the selected task fee.
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                </CardContent>
            </Card>

            {selectedOpponent && (
                <AgreementDialog 
                    isOpen={!!selectedOpponent}
                    onOpenChange={() => setSelectedOpponent(null)}
                    user={user}
                    opponent={selectedOpponent}
                    taskAmount={taskAmount}
                    authUser={authUser}
                />
            )}
        </>
    )
}


interface AgreementDialogProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  user: AppUser;
  opponent: AppUser;
  taskAmount: number;
  authUser: FirebaseUser;
}

function AgreementDialog({ isOpen, onOpenChange, user, opponent, taskAmount, authUser }: AgreementDialogProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [userAgreed, setUserAgreed] = useState(false);
  
  // For demo purposes, we'll simulate the opponent agreeing after a short delay
  const [opponentAgreed, setOpponentAgreed] = useState(false);
  React.useEffect(() => {
    if(isOpen) {
        const timer = setTimeout(() => setOpponentAgreed(true), 1500);
        return () => clearTimeout(timer);
    }
  }, [isOpen]);


  const totalAmount = taskAmount + (taskAmount * 0.5);
  const reward = totalAmount * 2 * 0.9;
  const systemFee = taskAmount * 0.5;

  const handleConfirmAndStart = () => {
     startTransition(async () => {
        if(user.balance < totalAmount) {
          toast({ variant: 'destructive', title: 'Error', description: 'Insufficient funds in your wallet to start a task.' });
          return;
        }
         if(opponent.balance < totalAmount) {
          toast({ variant: 'destructive', title: 'Error', description: `${opponent.name} has insufficient funds.` });
          return;
        }

        const formData = new FormData();
        formData.append('userId', authUser.uid);
        formData.append('amount', taskAmount.toString());
        formData.append('opponentId', opponent.id);
        const result = await createTask(formData);
        
        if (result && result.error) {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
            return;
        }
        if (!result || !result.userClientSecret || !result.opponentClientSecret) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not create task.' });
            return;
        }
       
        toast({ title: 'Agreement Reached!', description: 'Redirecting to skill verification...'});
        router.push(`/challenge?amount=${taskAmount}&userClientSecret=${result.userClientSecret}&opponentClientSecret=${result.opponentClientSecret}&opponentId=${opponent.id}`);
    });
  };

  // Reset state when dialog closes
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setUserAgreed(false);
      setOpponentAgreed(false);
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-2xl text-center">Task Agreement</DialogTitle>
          <DialogDescription className="text-center">
            Both parties must agree to the terms before the skill verification task can begin.
          </DialogDescription>
        </DialogHeader>

        <Card className="bg-muted/50 p-4">
            <CardHeader className="p-0 pb-4">
                <CardTitle className="text-lg">Participants</CardTitle>
            </CardHeader>
            <CardContent className="p-0 grid grid-cols-2 gap-4">
                <div className="flex items-center gap-3 rounded-md border bg-background p-3">
                    <Avatar className="h-12 w-12">
                        <AvatarImage src={user.avatarUrl} alt={user.name} data-ai-hint="avatar person" />
                        <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p className="font-bold">{user.name}</p>
                        <p className="text-xs text-muted-foreground">(You)</p>
                    </div>
                </div>
                 <div className="flex items-center gap-3 rounded-md border bg-background p-3">
                    <Avatar className="h-12 w-12">
                        <AvatarImage src={opponent.avatarUrl} alt={opponent.name} data-ai-hint="avatar person" />
                        <AvatarFallback>{opponent.name.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                     <div>
                        <p className="font-bold">{opponent.name}</p>
                        <p className="text-xs text-muted-foreground">(Partner)</p>
                    </div>
                </div>
            </CardContent>
        </Card>

        <Card className="bg-muted/50 p-4">
             <CardContent className="p-0 grid gap-3 text-sm">
                 <h3 className="font-bold text-lg mb-2">Terms of Verification</h3>
                 <div className="flex justify-between items-start">
                     <p className="font-medium">Task Fee (per person):</p>
                     <span className="font-mono">{formatCurrency(taskAmount)}</span>
                 </div>
                 <div className="flex justify-between items-start">
                    <div>
                        <p className="font-medium">System Fee (per person):</p>
                        <p className="text-xs text-muted-foreground">(This is a fixed platform usage charge.)</p>
                    </div>
                     <span className="font-mono">{formatCurrency(systemFee)}</span>
                 </div>

                 <div className="flex justify-between font-bold border-t pt-2 mt-2">
                     <p>Total Commitment (per person):</p>
                     <span className="font-mono">{formatCurrency(totalAmount)}</span>
                 </div>
                 
                 <div className="flex flex-col text-green-600 font-bold border-t pt-2 mt-2">
                    <div className="flex justify-between">
                        <p>System-Provided Success Reward:</p>
                        <span className="font-mono">{formatCurrency(reward)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground font-normal mt-1">
                        (This reward is provided directly by the system, not by the other participant.)
                    </p>
                 </div>
             </CardContent>
         </Card>
         
        <Card className="bg-muted/50 p-4">
             <CardContent className="p-0 grid gap-2 text-xs">
                 <h3 className="font-bold text-lg mb-2">Important Notes</h3>
                 <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>The reward comes entirely from the system’s resources.</li>
                    <li>No participant’s fee is transferred to another participant.</li>
                    <li>The task is based solely on skill verification.</li>
                    <li>This agreement does not constitute gambling, betting, or any form of chance-based wagering.</li>
                 </ul>
             </CardContent>
        </Card>


        <div className="grid grid-cols-2 gap-6 my-4">
            <div className="flex items-center space-x-2">
                <Checkbox id="user-agree" checked={userAgreed} onCheckedChange={(checked) => setUserAgreed(!!checked)} />
                <Label htmlFor="user-agree" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    I agree to the terms.
                </Label>
            </div>
             <div className="flex items-center space-x-2">
                {opponentAgreed ? <CheckSquare className="text-green-600" /> : <Loader2 className="animate-spin" />}
                <Label htmlFor="opponent-agree" className="text-sm font-medium leading-none">
                    {opponentAgreed ? `${opponent.name} has agreed.` : `Waiting for ${opponent.name}...`}
                </Label>
            </div>
        </div>

        <DialogFooter>
          <Button onClick={handleConfirmAndStart} disabled={!userAgreed || !opponentAgreed || isPending} className="w-full">
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Confirm and Start Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}


function Header({ user, authUser }: { user: AppUser, authUser: FirebaseUser }) {
  const [isDepositOpen, setDepositOpen] = useState(false);
  const [isPayoutOpen, setPayoutOpen] = useState(false);
  const { logOut } = useAuth();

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
                <DropdownMenuItem onClick={() => setDepositOpen(true)}>
                  <ArrowLeftRight className="mr-2" /> Deposit
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPayoutOpen(true)}>
                  <Landmark className="mr-2" /> Payout
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex items-center gap-4">
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button asChild variant="ghost" size="icon" className="rounded-full">
                        <Link href="/practice">
                            <Dumbbell className="h-4 w-4" />
                            <span className="sr-only">Practice</span>
                        </Link>
                    </Button>
                </TooltipTrigger>
                <TooltipContent>Practice Mode</TooltipContent>
            </Tooltip>
        </TooltipProvider>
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
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <div className='flex items-center gap-3 cursor-pointer'>
                         <div className='text-right'>
                            <div className='font-bold text-sm'>{authUser.displayName || authUser.email}</div>
                            <div className='text-xs text-muted-foreground'>{formatCurrency(user.balance)}</div>
                        </div>
                        <Avatar>
                            <AvatarImage src={authUser.photoURL || user.avatarUrl} alt={user.name} data-ai-hint="avatar person" />
                            <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
                        </Avatar>
                    </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                    <DropdownMenuItem disabled>
                      Logged in as <strong>{authUser.email}</strong>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator/>
                    <DropdownMenuItem onClick={logOut}>
                      <LogOut className="mr-2" /> Log Out
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
      </div>
      <Elements stripe={stripePromise}>
        <DepositDialog isOpen={isDepositOpen} onOpenChange={setDepositOpen} authUser={authUser} />
        <PayoutDialog isOpen={isPayoutOpen} onOpenChange={setPayoutOpen} user={user} authUser={authUser} />
      </Elements>
    </header>
  );
}

function DepositDialog({ isOpen, onOpenChange, authUser }: { isOpen: boolean, onOpenChange: (isOpen: boolean) => void, authUser: FirebaseUser }) {
  const [amount, setAmount] = useState(1000); // $10
  const [isPending, startTransition] = useTransition();
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();

  const handleDeposit = async () => {
    if (!stripe || !elements) return;
    
    startTransition(async () => {
      const formData = new FormData();
      formData.append('userId', authUser.uid);
      formData.append('amount', amount.toString());
      const res = await addFundsToWallet(formData);

      if (res.error) {
        toast({ variant: 'destructive', title: 'Error', description: res.error });
        return;
      }
      if (!res.clientSecret) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not create payment intent.' });
        return;
      }

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        toast({ variant: 'destructive', title: 'Error', description: 'Card details not found.' });
        return;
      }

      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(res.clientSecret, {
        payment_method: {
          card: cardElement,
        },
      });

      if (stripeError) {
        toast({ variant: 'destructive', title: 'Payment Error', description: stripeError.message });
        return;
      }

      if (paymentIntent && paymentIntent.id) {
          const confirmationResult = await confirmDeposit(paymentIntent.id, authUser.uid);
          if (confirmationResult.error) {
              toast({ variant: 'destructive', title: 'Confirmation Error', description: confirmationResult.error });
          } else {
              toast({ title: 'Success!', description: `${formatCurrency(amount)} has been added to your wallet.` });
              onOpenChange(false);
          }
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deposit Funds</DialogTitle>
          <DialogDescription>Enter an amount and your card details to add funds to your wallet.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="amount" className="text-right">Amount</Label>
                <Input 
                    id="amount" 
                    type="number"
                    value={amount / 100} 
                    onChange={(e) => setAmount(Math.round(parseFloat(e.target.value) * 100))}
                    className="col-span-3"
                    step="0.01"
                />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
                 <Label className="text-right col-span-1">Card</Label>
                 <div className="col-span-3 p-2 border rounded-md">
                    <CardElement options={{style: { base: { fontSize: '16px' }}}} />
                 </div>
            </div>
        </div>
        <DialogFooter>
          <Button onClick={handleDeposit} disabled={isPending || !stripe}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Deposit {formatCurrency(amount)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PayoutDialog({ isOpen, onOpenChange, user, authUser }: { isOpen: boolean, onOpenChange: (isOpen: boolean) => void, user: AppUser, authUser: FirebaseUser }) {
  const [amount, setAmount] = useState(user.balance);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handlePayout = () => {
    startTransition(async () => {
      const formData = new FormData();
      formData.append('userId', authUser.uid);
      formData.append('amount', amount.toString());
      const result = await requestPayout(formData);

      if (result && result.error) {
        toast({ variant: 'destructive', title: 'Error', description: result.error });
        return;
      }
      
      if (result && result.accountLinkUrl) {
        // Open Stripe onboarding in a new tab
        window.open(result.accountLinkUrl, '_blank');
        toast({ title: 'Action Required', description: 'Please complete Stripe onboarding to enable payouts.'});
        onOpenChange(false);
        return;
      }

      if (result && result.success) {
        toast({ title: 'Success!', description: `${formatCurrency(amount)} is on its way to your bank account.` });
        onOpenChange(false);
      }
    });
  };
  
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.round(parseFloat(e.target.value) * 100);
    if (value > user.balance) {
      setAmount(user.balance);
    } else {
      setAmount(value);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request Payout</DialogTitle>
          <DialogDescription>
            Request a payout to your connected bank account. Payouts may take 3-5 business days.
          </DialogDescription>
        </DialogHeader>
        <form action={handlePayout}>
        <input type="hidden" name="userId" value={authUser.uid} />
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="payout-amount" className="text-right">
                Amount
              </Label>
              <Input
                id="payout-amount"
                name="amount"
                type="number"
                value={amount / 100}
                onChange={handleAmountChange}
                className="col-span-3"
                step="0.01"
                max={user.balance / 100}
              />
            </div>
            <div className="col-span-4 text-right text-xs text-muted-foreground">
              Available: {formatCurrency(user.balance)}
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending || amount <= 0}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Request Payout of {formatCurrency(amount)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function JoinMatchingPool({ taskAmount, user, authUser }: { taskAmount: number, user: AppUser, authUser: FirebaseUser }) {
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();

    const handleJoin = useCallback(() => {
        startTransition(async () => {
            const formData = new FormData();
            formData.append('amount', taskAmount.toString());
            // Note: joinWaitingList already accepts userId as the first parameter
            const result = await joinWaitingList(authUser.uid, formData);

            if (result.error) {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
            } else {
                toast({ title: 'Success!', description: 'You have been added to the matching pool.' });
            }
        });
    }, [taskAmount, toast, authUser.uid]);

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
                 <Button onClick={handleJoin} disabled={isPending || user.balance < (taskAmount + taskAmount * 0.5) || user.status === 'waiting'} className="w-full">
                    {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    {user.status === 'waiting' ? 'Waiting for a partner...' : 'Join Matching Pool'}
                 </Button>
            </CardFooter>
        </Card>
    );
}
