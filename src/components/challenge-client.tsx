'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RefreshCw, AlertTriangle, Loader2, Trophy, Swords, ShieldX, Home } from "lucide-react";
import { Logo } from "@/components/icons";
import { useToast } from '@/hooks/use-toast';
import { createChallenge, completeChallenge, resetDemo } from '@/app/actions';
import type { User } from '@/lib/user';
import { cn } from '@/lib/utils';
import Link from 'next/link';

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : Promise.resolve(null);

interface ChallengeClientProps {
  user: User;
  opponent: User;
  isStripeConfigured: boolean;
  challengeAmount: number;
}

enum GameState {
  Idle,
  Paying,
  Countdown,
  InProgress,
  Finished,
}

const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount / 100);

export function ChallengeClient({ user, opponent, isStripeConfigured, challengeAmount }: ChallengeClientProps) {
  const [gameState, setGameState] = useState<GameState>(GameState.Paying);
  
  if (!isStripeConfigured) {
    return <StripeWarning />;
  }

  const feeAmount = challengeAmount * 0.5;
  const totalAmount = challengeAmount + feeAmount;

  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-background text-foreground">
      <Header />
      <main className="flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 p-4">
        <Elements stripe={stripePromise}>
            <div className="w-full">
                <TypingChallenge user={user} opponent={opponent} gameState={gameState} setGameState={setGameState} />
                <GameControls 
                    gameState={gameState} 
                    setGameState={setGameState} 
                    challengeAmount={challengeAmount}
                    totalAmount={totalAmount}
                 />
            </div>
        </Elements>
      </main>
    </div>
  );
}

// --- Sub-components ---

function Header() {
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
         <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button asChild variant="ghost" size="icon" className="rounded-full">
                    <Link href="/">
                        <Home className="h-4 w-4" />
                        <span className="sr-only">Home</span>
                    </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Return to Home</TooltipContent>
            </Tooltip>
          </TooltipProvider>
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
                <Button asChild className="w-full max-w-xs">
                    <Link href="/">Go Back Home</Link>
                </Button>
                </CardContent>
            </Card>
        </div>
    );
}


interface TypingGameProps {
  user: User;
  opponent: User;
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}

function TypingChallenge({ user, opponent, gameState, setGameState }: TypingGameProps) {
  const [challengeNumber, setChallengeNumber] = useState('');
  const [userInput, setUserInput] = useState('');
  const [opponentInput, setOpponentInput] = useState('');
  const [winner, setWinner] = useState<User | null>(null);
  const [countdown, setCountdown] = useState(3);
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  // Generate challenge number
  useEffect(() => {
    if (gameState === GameState.Paying) {
        setChallengeNumber(Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join(''));
    }
  }, [gameState]);


  // Handle Countdown
  useEffect(() => {
    if (gameState === GameState.Countdown) {
      if (countdown > 0) {
        const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
        return () => clearTimeout(timer);
      } else {
        setGameState(GameState.InProgress);
      }
    }
  }, [gameState, countdown, setGameState]);

  // Simulate opponent typing
  useEffect(() => {
    if (gameState === GameState.InProgress) {
      const opponentInterval = setInterval(() => {
        setOpponentInput(prev => {
          if (prev.length < challengeNumber.length) {
            return challengeNumber.substring(0, prev.length + 1);
          }
          clearInterval(opponentInterval);
          if (!winner) {
            setWinner(opponent);
          }
          return prev;
        });
      }, 300 + Math.random() * 200); // Simulate typing speed
      return () => clearInterval(opponentInterval);
    }
  }, [gameState, challengeNumber, winner, opponent]);
  
  const handleUserInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const typedValue = e.target.value;
    if (gameState !== GameState.InProgress || winner) return;

    if (challengeNumber.startsWith(typedValue)) {
      setUserInput(typedValue);
      if (typedValue.length === challengeNumber.length) {
        setWinner(user);
      }
    }
  };
  
  useEffect(() => {
    if (winner) {
      setGameState(GameState.Finished);
    }
  }, [winner, setGameState]);

  useEffect(() => {
    if (gameState === GameState.Finished && winner) {
      startTransition(async () => {
        const formData = new FormData();
        formData.append('winnerId', winner.id);
        const result = await completeChallenge(formData);
        if (result.error) {
          toast({ variant: 'destructive', title: 'Payout Failed', description: result.error });
        } else if (result.success) {
          toast({ title: 'Challenge Complete!', description: result.success });
        }
      });
    }
  }, [gameState, winner, toast]);


  return (
    <div className="grid w-full grid-cols-1 gap-8 md:grid-cols-2">
      <PlayerCard 
        player={user} 
        inputValue={userInput}
        challengeNumber={challengeNumber}
        isWinner={winner?.id === user.id}
        isLoser={!!winner && winner.id !== user.id}
        gameState={gameState}
        countdown={countdown}
        handleInputChange={handleUserInputChange}
      />
      <PlayerCard 
        player={opponent}
        inputValue={opponentInput} 
        challengeNumber={challengeNumber}
        isWinner={winner?.id === opponent.id}
        isLoser={!!winner && winner.id !== opponent.id}
        gameState={gameState}
        countdown={countdown}
      />
    </div>
  );
}

interface PlayerCardProps {
    player: User;
    inputValue: string;
    challengeNumber: string;
    isWinner: boolean;
    isLoser: boolean;
    gameState: GameState;
    countdown: number;
    handleInputChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function PlayerCard({ player, inputValue, challengeNumber, isWinner, isLoser, gameState, countdown, handleInputChange }: PlayerCardProps) {
  const isFinished = gameState === GameState.Finished;
  const cardStateClass = cn({
    'border-green-500 shadow-green-500/20': isWinner,
    'border-red-500 shadow-red-500/20': isLoser,
    'shadow-primary/10': !isWinner && !isLoser,
  });

  return (
    <Card className={`relative w-full text-center shadow-2xl transition-all duration-500 ${cardStateClass}`}>
      {isWinner && <Trophy className="absolute -top-5 -right-5 h-12 w-12 text-yellow-400 rotate-12" />}
      <CardHeader>
        <div className="flex items-center justify-center gap-4">
          <Avatar className="h-16 w-16 border-2">
            <AvatarImage src={player.avatarUrl} alt={player.name} data-ai-hint="avatar person" />
            <AvatarFallback>{player.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
          <div className="text-left">
            <CardTitle className="text-2xl">{player.name}</CardTitle>
            <CardDescription className="text-lg">{formatCurrency(player.balance)}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="h-16 w-full rounded-md border bg-muted p-4 font-mono text-3xl tracking-widest">
            {gameState === GameState.Paying && <div className="text-muted-foreground text-sm flex items-center justify-center h-full"><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Waiting for payment...</div>}
            {gameState === GameState.Countdown && <div className="flex justify-center items-center h-full">{countdown}</div>}
            {(gameState === GameState.InProgress || isFinished) && challengeNumber}
        </div>
        <Input 
          type="text" 
          placeholder="Type the number above" 
          className="font-mono text-3xl tracking-widest h-16 text-center"
          value={inputValue}
          onChange={handleInputChange}
          disabled={gameState !== GameState.InProgress}
          readOnly={!handleInputChange}
        />
      </CardContent>
    </Card>
  )
}

function GameControls({ gameState, setGameState, challengeAmount, totalAmount }: { 
    gameState: GameState;
    setGameState: React.Dispatch<React.SetStateAction<GameState>>;
    challengeAmount: number;
    totalAmount: number;
  }) {
    const [isPending, startTransition] = useTransition();
    const { toast } = useToast();
    const stripe = useStripe();
    const elements = useElements();
    const [clientSecrets, setClientSecrets] = useState<{userClientSecret: string | null, opponentClientSecret: string | null}>({userClientSecret: null, opponentClientSecret: null});

    useEffect(() => {
        if (gameState !== GameState.Paying) return;
        
        startTransition(async () => {
            const formData = new FormData();
            formData.append('amount', challengeAmount.toString());
            const result = await createChallenge(formData);
            
            if (result.accountLinkUrl) {
                window.open(result.accountLinkUrl, '_blank');
                setGameState(GameState.Idle)
                return;
            }
            if (result.error) {
                toast({ variant: 'destructive', title: 'Error', description: result.error });
                setGameState(GameState.Idle)
            }
            if (result.userClientSecret && result.opponentClientSecret) {
                setClientSecrets({userClientSecret: result.userClientSecret, opponentClientSecret: result.opponentClientSecret});
            }
        });
    }, [gameState, setGameState, challengeAmount, toast])

    const handlePayAndStart = async () => {
      if (!stripe || !elements || !clientSecrets.userClientSecret || !clientSecrets.opponentClientSecret) {
        toast({ variant: 'destructive', title: 'Error', description: 'Stripe is not ready. Client secrets are missing.' });
        return;
      }

      startTransition(async () => {
        const cardElement = elements.getElement(CardElement);
        if (!cardElement) {
           toast({ variant: 'destructive', title: 'Error', description: 'Card details not found.' });
           return;
        }
        
        const { error: userError } = await stripe.confirmCardPayment(clientSecrets.userClientSecret, {
          payment_method: { card: cardElement },
        });
        if (userError) {
          toast({ variant: 'destructive', title: 'User Payment Failed', description: userError.message ?? "An unknown error occurred." });
          setGameState(GameState.Idle);
          return;
        }

        const { error: opponentError } = await stripe.confirmCardPayment(clientSecrets.opponentClientSecret, {
          payment_method: { card: cardElement },
        });
        if (opponentError) {
          toast({ variant: 'destructive', title: 'Opponent Payment Failed', description: opponentError.message ?? "An unknown error occurred." });
          setGameState(GameState.Idle);
          return;
        }
        
        toast({ title: 'Payments Successful!', description: 'The challenge will begin shortly.'});
        setGameState(GameState.Countdown);
      });
    }

    if (gameState === GameState.Paying) {
        return (
          <Card className="max-w-md mx-auto mt-8 animate-in fade-in-50 duration-500">
            <CardHeader>
                <CardTitle>Enter Payment Details</CardTitle>
                <CardDescription>Both players will be charged {formatCurrency(totalAmount)} to start.</CardDescription>
            </CardHeader>
            <CardContent>
              <CardElement options={{style: { base: { fontSize: '16px', color: '#424770', '::placeholder': {color: '#aab7c4'} }}}}/>
            </CardContent>
            <CardFooter>
              <Button onClick={handlePayAndStart} disabled={isPending || !stripe || !elements || !clientSecrets.userClientSecret} className="w-full">
                  {(isPending || !clientSecrets.userClientSecret) && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                  Pay and Begin Challenge
              </Button>
            </CardFooter>
          </Card>
        )
    }

    return null;
}
