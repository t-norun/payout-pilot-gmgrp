'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { stripe } from '@/lib/stripe';
import { getUser, updateUser, resetUser as resetUserDb } from '@/lib/user';

export async function requestPayout() {
  const user = await getUser();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    throw new Error('NEXT_PUBLIC_APP_URL is not set in environment variables.');
  }

  if (user.balance <= 0) {
    return { error: 'Your balance is zero.' };
  }

  let accountLinkUrl: string | null = null;

  try {
    if (!user.stripeAccountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        country: 'JP',
        email: user.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      });

      await updateUser({ stripeAccountId: account.id });

      const accountLink = await stripe.accountLinks.create({
        account: account.id,
        refresh_url: `${appUrl}/refresh`,
        return_url: `${appUrl}/return`,
        type: 'account_onboarding',
      });
      
      accountLinkUrl = accountLink.url;

    } else {
      const account = await stripe.accounts.retrieve(user.stripeAccountId);
      if (!account.details_submitted) {
        const accountLink = await stripe.accountLinks.create({
          account: user.stripeAccountId,
          refresh_url: `${appUrl}/refresh`,
          return_url: `${appUrl}/return`,
          type: 'account_onboarding',
        });
        accountLinkUrl = accountLink.url;
      } else {
        await stripe.transfers.create({
          amount: user.balance,
          currency: 'jpy',
          destination: user.stripeAccountId,
        });

        await updateUser({ balance: 0 });
        
        revalidatePath('/');
        return { success: 'Payout successful! Your balance has been transferred.' };
      }
    }
  } catch (error) {
    console.error('Payout error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Payout failed: ${errorMessage}` };
  }

  if (accountLinkUrl) {
    redirect(accountLinkUrl);
  }
}

export async function resetUser() {
  await resetUserDb();
  revalidatePath('/');
}
