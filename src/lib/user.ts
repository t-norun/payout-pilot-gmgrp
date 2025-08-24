// This is a mock in-memory "database" for demonstration purposes.
// In a real application, you would use a proper database like Firestore, PostgreSQL, etc.

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  balance: number; // in cents
  stripeAccountId: string | null;
};

// Initialize with two mock users.
let mockUsers: User[] = [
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


// In this demo, we'll always treat user_1 as the main user 
// and user_2 as their opponent.

export async function getUser(): Promise<User> {
  // Simulate async database call
  return Promise.resolve(mockUsers[0]);
}

export async function getOpponent(): Promise<User> {
    // Simulate async database call
    return Promise.resolve(mockUsers[1]);
}

export async function updateUser(updates: Partial<User> & { id: string }): Promise<User> {
  const userIndex = mockUsers.findIndex(u => u.id === updates.id);
  if (userIndex !== -1) {
    mockUsers[userIndex] = { ...mockUsers[userIndex], ...updates };
  } else {
    // This case shouldn't happen in the demo, but it's good practice
    throw new Error(`User with id ${updates.id} not found.`);
  }
  // Simulate async database call
  return Promise.resolve(mockUsers[userIndex]);
}

// NOTE: This function in `user.ts` is being deprecated in favor of the one in `actions.ts`
// to ensure all state mutations are handled via server actions.
// It is left here to avoid breaking any other potential dependencies but should not be used.
export async function resetUsers(): Promise<void> {
    mockUsers = [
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
    return Promise.resolve();
}
