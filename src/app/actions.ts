
'use server';

import { revalidatePath } from 'next/cache';
import { stripe } from '@/lib/stripe';
import { getUser, updateUser } from '@/lib/user';
import type { User } from '@/lib/user';

async function createStripeAccount(user: User) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    throw new Error('NEXT_PUBLIC_APP_URL is not set in the environment variables.');
  }
  
  const account = await stripe.accounts.create({
    type: 'express',
    country: 'US',
    business_type: 'individual',
    email: user.email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
    business_profile: {
      url: appUrl,
      mcc: '5734', 
      product_description: 'Receiving payouts from challenges on Payout Pilot',
    },
  });
  await updateUser({ id: user.id, stripeAccountId: account.id });
  return account;
}

export async function addFundsToWallet(formData: FormData) {
  const user = await getUser();
  const amount = parseInt(formData.get('amount') as string, 10);

  if (isNaN(amount) || amount <= 0) {
    return { error: 'Invalid amount.' };
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount,
      currency: 'usd',
      metadata: { userId: user.id },
    });
    return { clientSecret: paymentIntent.client_secret };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Failed to create payment intent: ${errorMessage}` };
  }
}

export async function confirmDeposit(paymentIntentId: string) {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (paymentIntent.status === 'succeeded') {
        const user = await getUser();
        await updateUser({ id: user.id, balance: user.balance + paymentIntent.amount });
        revalidatePath('/');
        return { success: true, newBalance: user.balance + paymentIntent.amount };
    }
    return { error: 'Payment not successful.' };
}


export async function requestPayout(formData: FormData) {
  const user = await getUser();
  const amount = parseInt(formData.get('amount') as string, 10);

  if (isNaN(amount) || amount <= 0) {
    return { error: 'Invalid payout amount.' };
  }

  if (user.balance < amount) {
    return { error: 'Insufficient funds.' };
  }

  try {
    let accountId = user.stripeAccountId;
    if (!accountId) {
      const newAccount = await createStripeAccount(user);
      accountId = newAccount.id;
    }

    const account = await stripe.accounts.retrieve(accountId);

    // If payouts are not yet enabled, the user needs to complete onboarding.
    if (!account.payouts_enabled) {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL;
      if (!appUrl) {
        throw new Error('NEXT_PUBLIC_APP_URL is not set in the environment variables.');
      }
      const accountLink = await stripe.accountLinks.create({
        account: account.id,
        refresh_url: `${appUrl}/refresh`,
        return_url: `${appUrl}/return`,
        type: 'account_onboarding',
      });
      // Return the URL for the frontend to redirect the user
      return { accountLinkUrl: accountLink.url };
    }

    // Payouts are enabled, so create the transfer.
    await stripe.transfers.create({
      amount: amount,
      currency: 'usd',
      destination: accountId,
    });

    await updateUser({ id: user.id, balance: user.balance - amount });
    revalidatePath('/');
    return { success: true };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Payout Failed: ${errorMessage}` };
  }
}

export async function createChallenge(formData: FormData) {
  // This function is kept for potential future use but is not currently active.
  return { error: "This feature is not currently enabled." };
}

export async function completeChallenge(formData: FormData) {
    // This function is kept for potential future use but is not currently active.
    return { error: "This feature is not currently enabled." };
}

export async function resetDemo() {
  const user = await getUser();
  // We need to fetch the original user template to reset correctly
   const originalUsers: User[] = [
    {
      id: 'user_1',
      name: 'Satoshi Nakamoto',
      email: 'satoshi@payout.pilot',
      avatarUrl: 'https://placehold.co/100x100.png',
      balance: 50000,
      stripeAccountId: null,
    },
    {
      id: 'user_2',
      name: 'Vitalik Buterin',
      email: 'vitalik@payout.pilot',
      avatarUrl: 'https://placehold.co/100x100.png',
      balance: 50000,
      stripeAccountId: null,
    }
  ];
  const userToReset = originalUsers.find(u => u.id === user.id) || originalUsers[0];
  await updateUser({ ...userToReset });
  revalidatePath('/');
  revalidatePath('/challenge');
}

function formatCurrency(amount: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount / 100);
}
