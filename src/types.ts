export enum UserRole {
  STUDENT = 'student',
  ADMIN = 'admin',
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  gradeId?: string;
  points: number;
  streakCount: number;
  lastStudyDate?: string;
  createdAt: string;
}

export interface Grade {
  id: string;
  nameAr: string;
  nameEn?: string;
}

export interface Subject {
  id: string;
  nameAr: string;
  nameEn?: string;
  gradeId: string;
  icon?: string;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  youtubeId: string;
  gradeId: string;
  subjectId: string;
  order: number;
  unitName?: string;
  unitOrder?: number;
  resources?: { title: string; url: string }[];
}

export interface Quiz {
  id: string;
  lessonId: string;
  questions: QuizQuestion[];
  generatedByAI: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswerIndex: number;
}

export interface Enrollment {
  id: string;
  userId: string;
  subjectId: string;
  progress: number;
  completedLessons: string[];
}

export interface Exam {
  id: string;
  title: string;
  gradeId: string;
  subjectId?: string; // Optional if it's a general grade exam
  durationMinutes: number;
  questions: ExamQuestion[];
}

export interface ExamQuestion {
  id: string;
  type: 'mcq' | 'boolean';
  text: string;
  options?: string[];
  correctAnswer: string | number;
}

export interface StudyPlan {
  id?: string;
  userId: string;
  startDate: string;
  endDate: string;
  dailyHours: number;
  blackoutDates: string[];
  selectedSubjects: string[];
  schedule: DailySchedule[];
  createdAt: string;
}

export interface DailySchedule {
  dayLabel: string;
  date: string;
  tasks: StudyTask[];
}

export interface StudyTask {
  subject: string;
  topic: string;
  duration: string;
}

export interface ReferenceMaterial {
  id?: string;
  title: string;
  subjectId: string;
  fileName: string;
  fileUrl: string;
  status: 'processing' | 'ready' | 'error';
  createdAt: string;
}

export interface ExamArchive {
  id?: string;
  title: string;
  subjectId: string;
  year: string;
  session: string;
  fileUrl: string;
  createdAt: string;
}

export interface VectorChunk {
  id?: string;
  materialId: string;
  subjectId: string;
  content: string;
  embedding: number[];
  order: number;
}
