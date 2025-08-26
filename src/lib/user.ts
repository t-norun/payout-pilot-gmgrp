
// src/lib/user.ts

import { db } from '@/lib/firebase';
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  setDoc,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { auth } from '@/lib/firebase';
import { User as FirebaseUser } from 'firebase/auth';

// Firestoreのコレクション参照
const usersCollection = collection(db, 'users');
const waitingTasksCollection = collection(db, 'waitingTasks');


export type User = {
  id: string; // This will be the Firebase Auth UID
  name: string;
  email: string;
  avatarUrl: string;
  balance: number; // in cents
  stripeAccountId: string | null;
  [key: string]: any; // Allow other properties
};

function toPlainObject(docData: any): User {
    const plainObject: any = {};
    for (const key in docData) {
        if (docData.hasOwnProperty(key)) {
            const value = docData[key];
            if (value instanceof Timestamp) {
                plainObject[key] = value.toDate().toISOString();
            } else {
                plainObject[key] = value;
            }
        }
    }
    return plainObject as User;
}


/**
 * Firestoreから現在のユーザー情報を取得、または新規作成する
 */
export async function getUser(): Promise<User> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) {
    throw new Error("User not authenticated.");
  }

  const userRef = doc(usersCollection, firebaseUser.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    // FirestoreのドキュメントからUser型にキャストする
    const userData = userSnap.data();
    return toPlainObject(userData);
  } else {
    // 新規ユーザーの場合、Firestoreにデータを追加します。
    const newUser: User = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || 'Guest User',
      email: firebaseUser.email || '',
      avatarUrl: firebaseUser.photoURL || '',
      balance: 50000, // 初期残高
      stripeAccountId: null,
    };
    await setDoc(userRef, newUser);
    return newUser;
  }
}

/**
 * FirestoreからIDでユーザー情報を取得する
 */
export async function getUserById(userId: string): Promise<User> {
  if (!userId) {
    throw new Error("User ID is required.");
  }
  const userRef = doc(usersCollection, userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("User not found.");
  }
   // FirestoreのドキュメントからUser型にキャストする
  const userData = userSnap.data();
  return toPlainObject(userData);
}


/**
 * Firestoreからランダムな対戦相手を取得する
 */
export async function getOpponent(): Promise<User | null> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return null;

  // 現在のユーザーIDを除外するクエリ
  const q = query(usersCollection, where('id', '!=', firebaseUser.uid));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  // ランダムなユーザーを1人選択
  const randomIndex = Math.floor(Math.random() * querySnapshot.size);
  const opponentData = querySnapshot.docs[randomIndex].data();

  return toPlainObject(opponentData);
}

/**
 * Firestoreから他のすべてのユーザーを取得する
 */
export async function getOtherUsers(): Promise<User[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];

  const q = query(usersCollection, where('id', '!=', firebaseUser.uid));
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(doc => toPlainObject(doc.data()));
}


/**
 * Firestoreでユーザー情報を更新する
 */
export async function updateUser(updates: Partial<User> & { id: string }): Promise<void> {
  const userRef = doc(usersCollection, updates.id);
  await updateDoc(userRef, updates);
}

/**
 * StripeアカウントIDでユーザーを検索する
 */
export async function findUserByStripeAccountId(stripeAccountId: string): Promise<User | null> {
  const q = query(usersCollection, where('stripeAccountId', '==', stripeAccountId));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  return toPlainObject(querySnapshot.docs[0].data());
}

/**
 * ユーザーを待機リストに追加する
 */
export async function joinWaitingList(userId: string, taskAmount: number): Promise<void> {
  const waitingRef = doc(waitingTasksCollection, userId);
  await setDoc(waitingRef, {
    userId,
    taskAmount,
    createdAt: serverTimestamp(),
  });
}


/**
 * 全ユーザーの残高をリセットする
 */
export async function resetUsers() {
  const batch = writeBatch(db);
  const querySnapshot = await getDocs(usersCollection);

  querySnapshot.forEach((doc) => {
    batch.update(doc.ref, { balance: 50000 });
  });

  await batch.commit();
}
