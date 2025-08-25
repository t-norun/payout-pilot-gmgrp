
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

const firstNames = ['Ada', 'Grace', 'Vint', 'Tim', 'Margaret', 'John', 'Jane'];
const lastNames = ['Lovelace', 'Hopper', 'Cerf', 'Berners-Lee', 'Hamilton', 'Doe', 'Smith'];

function generateMockUsers(): User[] {
  const users: User[] = [
    {
      id: 'user_1',
      name: 'Satoshi Nakamoto',
      email: 'satoshi@payout.pilot',
      avatarUrl: 'https://placehold.co/100x100.png',
      balance: 50000, // $500
      stripeAccountId: null,
    },
    {
      id: 'user_2',
      name: 'Vitalik Buterin',
      email: 'vitalik@payout.pilot',
      avatarUrl: 'https://placehold.co/100x100.png',
      balance: 50000, // $500
      stripeAccountId: null,
    }
  ];

  // Generate 100 test users for task fees from $1 to $100
  for (let i = 1; i <= 100; i++) {
    const taskFee = i * 100; // $1 to $100 in cents
    const totalCommitment = taskFee + (taskFee * 0.5);
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const name = `${firstName} ${lastName}`;
    
    users.push({
      id: `user_test_${i + 2}`,
      name: name,
      email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
      avatarUrl: `https://placehold.co/100x100.png`,
      balance: totalCommitment,
      stripeAccountId: null,
    });
  }
  
  return users;
}


let mockUsers: User[] = generateMockUsers();


// In this demo, we'll always treat user_1 as the main user 
export async function getUser(): Promise<User> {
  // Simulate async database call
  return Promise.resolve(mockUsers[0]);
}

export async function getOpponent(): Promise<User> {
    // For the challenge screen, we'll still need a static opponent.
    // In a real app, this would be the selected partner.
    return Promise.resolve(mockUsers[1]);
}

export async function getOtherUsers(): Promise<User[]> {
  // Returns all users except the main user (user_1)
  return Promise.resolve(mockUsers.slice(1));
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

export function resetUsers() {
    mockUsers = generateMockUsers();
}
