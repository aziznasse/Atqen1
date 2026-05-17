import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return auth.onAuthStateChanged(async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        
        // Listen to profile changes
        const unsubscribe = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            // New user registration
            const isAdminEmail = firebaseUser.email === 'azizalahmadi2004@gmail.com' || firebaseUser.email === 'azizalahmadi2004@gmail.com' || firebaseUser.email === 'admin@taqan.com';
            
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'طالب جديد',
              photoURL: firebaseUser.photoURL || '',
              role: isAdminEmail ? UserRole.ADMIN : UserRole.STUDENT,
              points: 0,
              gradeId: 'kUlGE2TGjCqcV1MgSs5M', // Default grade ID, should be updated based on actual logic
              streakCount: 1,
              lastStudyDate: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            };
            setDoc(userRef, newProfile).catch(e => {
              console.error('Error creating user profile:', e);
              // We don't call handleFirestoreError here to avoid hard crashing the registration flow
            });
            setProfile(newProfile);
          }
          setLoading(false);
        }, (error) => {
          console.error('Profile Snapshot Error:', error);
          // If profile fails to load, we still want to stop loading
          setLoading(false);
          // Only throw if it's not a permission error or if we really want to block the app
          if (error.code !== 'permission-denied') {
            handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          }
        });
        
        return () => unsubscribe();
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
  }, []);

  const value = {
    user,
    profile,
    loading,
    isAdmin: profile?.role === UserRole.ADMIN,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
