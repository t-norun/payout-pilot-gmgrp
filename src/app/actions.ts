
'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { stripe } from '@/lib/stripe';
import { getUser, updateUser, resetUsers, getOtherUsers, getUserById } from '@/lib/user';
import type { User } from '@/lib/user';
import { collection, getDocs, writeBatch, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { auth } from '@/lib/firebase';

/** helper: FormData から userId を抜いて Firestore から読み込む */
async function getUserFromForm(formData: FormData): Promise<User> {
  const userId = formData.get('userId') as string;
  if (!userId) {
    throw new Error('User ID is missing from the form submission.');
  }
  const user = await getUserById(userId);
  if (!user) {
    throw new Error(`User not found for ID: ${userId}`);
  }
  return user;
}


async function createStripeAccount(user: User) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!appUrl) {
    throw new Error('NEXT_PUBLIC_APP_URL is not set in the environment variables.');
  }
  
  const account = await stripe.accounts.create({
    type: 'express',
    business_type: 'individual',
    email: user.email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
    business_profile: {
      url: appUrl,
      mcc: '5734', 
      product_description: 'Receiving payouts for tasks on Payout Pilot',
    },
  });
  await updateUser({ id: user.id, stripeAccountId: account.id });
  return account;
}

export async function addFundsToWallet(formData: FormData) {
  const user = await getUserFromForm(formData);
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

export async function confirmDeposit(paymentIntentId: string, userId: string) {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (paymentIntent.status === 'succeeded') {
        const user = await getUserById(userId);
        if (!user) {
             return { error: 'User not found.' };
        }
        await updateUser({ id: user.id, balance: user.balance + paymentIntent.amount });
        revalidatePath('/');
        return { success: true, newBalance: user.balance + paymentIntent.amount };
    }
    return { error: 'Payment not successful.' };
}


export async function requestPayout(formData: FormData) {
  const user = await getUserFromForm(formData);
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
      return { accountLinkUrl: accountLink.url };
    }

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

export async function createTask(formData: FormData) {
  const user = await getUserFromForm(formData);
  const opponentId = formData.get('opponentId') as string;
  const opponent = await getUserById(opponentId);
  const amount = parseInt(formData.get('amount') as string, 10);
  const fee = amount * 0.5;
  const totalStake = amount + fee;

  if (user.balance < totalStake || opponent.balance < totalStake) {
      return { error: 'A user has insufficient funds.' };
  }

  try {
      // Set both users to 'in-task' so they are removed from matching
      await updateUser({ id: user.id, status: 'in-task' });
      await updateUser({ id: opponent.id, status: 'in-task' });
      
      // For the demo, we don't need to process real payments for the task itself
      // The client secrets are just to move the user to the challenge page
      return {
          userClientSecret: 'fake_secret_for_demo_1',
          opponentClientSecret: 'fake_secret_for_demo_2'
      };

  } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Failed to create task: ${errorMessage}` };
  }
}


export async function joinWaitingList(userId: string, formData: FormData) {
    if (!userId) {
        return { error: 'User not authenticated.' };
    }
    const user = await getUserById(userId);
    const taskAmount = parseInt(formData.get('amount') as string, 10);
    const totalAmount = taskAmount + taskAmount * 0.5;

    if (user.balance < totalAmount) {
        return { error: `Insufficient funds. You need ${formatCurrency(totalAmount)} to join.` };
    }

    try {
        await updateUser({ 
            id: user.id, 
            status: 'waiting', 
            taskAmount: taskAmount 
        });
        revalidatePath('/');
        return { success: true };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { error: `Failed to join waiting list: ${errorMessage}` };
    }
}


export async function completeTask(formData: FormData) {
    const winnerId = formData.get('winnerId') as string;
    const taskAmount = parseInt(formData.get('taskAmount') as string, 10);
    const fee = taskAmount * 0.5;
    const totalStake = taskAmount + fee;
    const reward = totalStake * 2 * 0.9; // 90% of the total pot

    const user = await getUserFromForm(formData);
    const opponentId = formData.get('opponentId') as string;
    const opponent = await getUserById(opponentId);

    if (winnerId === user.id) {
        await updateUser({ id: user.id, balance: user.balance - totalStake + reward, status: 'available', taskAmount: 0 });
        await updateUser({ id: opponent.id, balance: opponent.balance - totalStake, status: 'available', taskAmount: 0 });
    } else {
        await updateUser({ id: opponent.id, balance: opponent.balance - totalStake + reward, status: 'available', taskAmount: 0 });
        await updateUser({ id: user.id, balance: user.balance - totalStake, status: 'available', taskAmount: 0 });
    }

    revalidatePath('/');
    revalidatePath('/task');
    return { success: `Task complete. ${winnerId === user.id ? user.name : opponent.name} won ${formatCurrency(reward)}.` };
}

export async function resetDemo() {
  await resetUsers();
  revalidatePath('/');
  revalidatePath('/task');
}

function formatCurrency(amount: number) {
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
