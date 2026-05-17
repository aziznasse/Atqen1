import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy, onSnapshot } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Grade, Subject, Lesson, Enrollment } from '../types';

export function useGrades() {
  const [grades, setGrades] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    const q = query(collection(db, 'grades'));
    return onSnapshot(q, (snapshot) => {
      setGrades(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Grade)));
      setLoading(false);
    }, (e) => handleFirestoreError(e, OperationType.GET, 'grades'));
  }, [auth.currentUser]);

  return { grades, loading };
}

export function useSubjects(gradeId?: string) {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!gradeId || !auth.currentUser) {
      setSubjects([]);
      setLoading(false);
      return;
    }
    const q = query(collection(db, 'subjects'), where('gradeId', '==', gradeId));
    return onSnapshot(q, (snapshot) => {
      setSubjects(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Subject)));
      setLoading(false);
    }, (e) => handleFirestoreError(e, OperationType.GET, 'subjects'));
  }, [gradeId, auth.currentUser]);

  return { subjects, loading };
}

export function useLessons(subjectId?: string) {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;

    let q;
    if (subjectId) {
      q = query(collection(db, 'lessons'), where('subjectId', '==', subjectId), orderBy('order', 'asc'));
    } else {
      q = query(collection(db, 'lessons'), orderBy('createdAt', 'desc'));
    }
    
    return onSnapshot(q, (snapshot) => {
      setLessons(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lesson)));
      setLoading(false);
    }, (e) => handleFirestoreError(e, OperationType.GET, 'lessons'));
  }, [subjectId, auth.currentUser]);

  return { lessons, loading };
}

export function useEnrollments(userId?: string) {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !auth.currentUser) {
      setEnrollments([]);
      setLoading(false);
      return;
    }
    const q = query(collection(db, 'enrollments'), where('userId', '==', userId));
    return onSnapshot(q, (snapshot) => {
      setEnrollments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Enrollment)));
      setLoading(false);
    }, (e) => handleFirestoreError(e, OperationType.GET, 'enrollments'));
  }, [userId, auth.currentUser]);

  return { enrollments, loading };
}
