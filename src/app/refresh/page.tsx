import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/icons";

export default function RefreshPage() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-4">
        <div className="absolute top-4 left-4 flex items-center gap-3">
          <Logo className="h-7 w-7 text-primary" />
          <h1 className="text-xl font-bold tracking-tight text-primary">
            Payout Pilot
          </h1>
        </div>
      <Card className="w-full max-w-md text-center">
        <CardHeader>
           <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
            <AlertTriangle className="h-10 w-10 text-yellow-600" />
          </div>
          <CardTitle className="mt-4 text-2xl font-bold">Link Expired</CardTitle>
          <CardDescription>
            The secure link to connect your account has expired for security reasons.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-4">
          <p className="text-muted-foreground">
            No problem, just go back to your dashboard and try the payout process again to generate a new link.
          </p>
          <Button asChild className="w-full max-w-xs">
            <Link href="/">Go to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
