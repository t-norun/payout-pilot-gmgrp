'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RefreshCw, Loader2, Trophy, Home } from "lucide-react";
import { Logo } from "@/components/icons";
import { useToast } from '@/hooks/use-toast';
import { completeChallenge, resetDemo } from '@/app/actions';
import type { User } from '@/lib/user';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface ChallengeClientProps {
  user: User;
  opponent: User;
  challengeAmount: number;
  userClientSecret: string;
  opponentClientSecret: string;
}

enum GameState {
  Countdown,
  InProgress,
  Finished,
}

const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount / 100);

export function ChallengeClient({ user, opponent, challengeAmount }: ChallengeClientProps) {
  const [gameState, setGameState] = useState<GameState>(GameState.Countdown);
  
  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-background text-foreground">
      <Header />
      <main className="flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-8 p-4">
        <TypingChallenge 
          user={user} 
          opponent={opponent} 
          gameState={gameState} 
          setGameState={setGameState} 
          challengeAmount={challengeAmount}
        />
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

interface TypingGameProps {
  user: User;
  opponent: User;
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  challengeAmount: number;
}

function TypingChallenge({ user, opponent, gameState, setGameState, challengeAmount }: TypingGameProps) {
  const [challengeNumber, setChallengeNumber] = useState('');
  const [userInput, setUserInput] = useState('');
  const [opponentInput, setOpponentInput] = useState('');
  const [winner, setWinner] = useState<User | null>(null);
  const [countdown, setCountdown] = useState(3);
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  // Generate challenge number
  useEffect(() => {
    setChallengeNumber(Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join(''));
  }, []);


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
        formData.append('rewardAmount', challengeAmount.toString());
        const result = await completeChallenge(formData);
        if (result.error) {
          toast({ variant: 'destructive', title: 'Payout Failed', description: result.error });
        } else if (result.success) {
          toast({ title: 'Challenge Complete!', description: result.success });
        }
      });
    }
  }, [gameState, winner, toast, challengeAmount]);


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
