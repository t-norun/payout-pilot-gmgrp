import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getUser } from "@/lib/user";
import { PayoutForm } from "@/components/payout-form";
import { Logo } from "@/components/icons";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RefreshCw } from "lucide-react";
import { resetUser as resetUserAction } from "@/app/actions";

export default async function Home() {
  const user = await getUser();

  const formattedBalance = new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
  }).format(user.balance);

  return (
    <div className="flex min-h-screen w-full flex-col items-center bg-background text-foreground">
      <header className="sticky top-0 z-10 flex h-16 w-full items-center justify-between border-b bg-background/80 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-3">
          <Logo className="h-7 w-7 text-primary" />
          <h1 className="text-xl font-bold tracking-tight text-primary">
            Payout Pilot
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <form action={resetUserAction}>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <RefreshCw className="h-4 w-4" />
                    <span className="sr-only">Reset Demo</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Reset Demo Data</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </form>
          <Avatar>
            <AvatarImage src="https://placehold.co/100x100.png" alt={user.name} data-ai-hint="avatar person" />
            <AvatarFallback>{user.name.slice(0, 2)}</AvatarFallback>
          </Avatar>
        </div>
      </header>

      <main className="flex w-full max-w-2xl flex-1 flex-col items-center justify-center p-4">
        <Card className="w-full text-center shadow-2xl shadow-primary/10">
          <CardHeader>
            <CardDescription className="text-lg">Your Balance</CardDescription>
            <CardTitle className="text-6xl font-extrabold tracking-tighter text-primary">
              {formattedBalance}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6">
            <p className="text-muted-foreground">
              {user.stripeAccountId
                ? "Your Stripe account is connected. You can now receive payouts."
                : "To receive payouts, you'll need to connect a Stripe account."}
            </p>
            <PayoutForm balance={user.balance} />
          </CardContent>
        </Card>
        <footer className="py-8 text-center text-sm text-muted-foreground">
          <p>This is a demo application. Payouts are simulated.</p>
          <p>Powered by Stripe Connect and Next.js</p>
        </footer>
      </main>
    </div>
  );
}
