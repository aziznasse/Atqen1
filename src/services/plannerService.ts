import { collection, getDocs, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ai } from '../lib/gemini';
import { Lesson, Subject, DailySchedule } from '../types';
import { Type } from "@google/genai";

export async function generateStudyPlanWithAI(
  userId: string,
  startDate: string,
  endDate: string,
  dailyHours: number,
  blackoutDates: string[],
  selectedSubjectIds: string[]
): Promise<DailySchedule[]> {
  // 1. Fetch Curriculum Data for selected subjects
  const subjectsData: { subject: Subject; lessons: Lesson[] }[] = [];
  
  for (const subjectId of selectedSubjectIds) {
    const subjectDoc = await getDocs(query(collection(db, 'subjects'), where('__name__', '==', subjectId)));
    if (subjectDoc.empty) continue;
    
    const subject = { id: subjectDoc.docs[0].id, ...subjectDoc.docs[0].data() } as Subject;
    
    const lessonsDoc = await getDocs(query(collection(db, 'lessons'), where('subjectId', '==', subjectId)));
    const lessons = lessonsDoc.docs.map(doc => ({ id: doc.id, ...doc.data() } as Lesson))
      .sort((a, b) => (a.unitOrder || 0) - (b.unitOrder || 0) || a.order - b.order);
      
    subjectsData.push({ subject, lessons });
  }

  // 2. Prepare Payload for AI
  const curriculumSummary = subjectsData.map(s => ({
    subjectName: s.subject.nameAr,
    totalLessons: s.lessons.length,
    units: Array.from(new Set(s.lessons.map(l => l.unitName || 'عام'))).map(unitName => ({
      name: unitName,
      lessons: s.lessons.filter(l => (l.unitName || 'عام') === unitName).map(l => l.title)
    }))
  }));

  const systemInstructions = `
    أنت خبير في التخطيط الدراسي والذكاء الاصطناعي، متخصص في المنهج اليمني للصف الثالث الثانوي.
    مهمتك هي إنشاء خطة دراسية متوازنة وواقعية للطالب بناءً على المعطيات التالية.
    يجب أن تكون الخطة باللغة العربية وتراعي أيام الاستثناء (الإجازات).
    وزع الدروس بشكل منطقي بحيث ينهي الطالب المنهج قبل تاريخ الانتهاء.
    ركز على الجودة وليس مجرد إنهاء المحتوى.
    مخرجاتك يجب أن تكون بتنسيق JSON حصراً كما هو محدد في الـ Schema.
  `;

  const prompt = `
    المعطيات:
    - تاريخ البدء: ${startDate}
    - تاريخ الانتهاء: ${endDate}
    - ساعات المذاكرة اليومية: ${dailyHours}
    - أيام الاستثناء (لا مذاكرة فيها): ${blackoutDates.join(', ')}
    - المواد المطلوبة: ${subjectsData.map(s => s.subject.nameAr).join(', ')}
    
    تفاصيل المنهج المتبقي:
    ${JSON.stringify(curriculumSummary, null, 2)}
    
    المطلوب:
    توزيع هذه الدروس على الأيام المتاحة (من تاريخ البدء إلى تاريخ الانتهاء، مع استبعاد أيام الاستثناء).
    يجب أن يحتوي كل يوم على "tasks" (مهام) محددة.
  `;

  // 3. Call Gemini with Response Schema
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: systemInstructions,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          schedule: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                dayLabel: { type: Type.STRING, description: "اسم اليوم بالعربية (مثلاً: اليوم 1، السبت 15 أكتوبر)" },
                date: { type: Type.STRING, description: "التاريخ بصيغة YYYY-MM-DD" },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      subject: { type: Type.STRING, description: "اسم المادة" },
                      topic: { type: Type.STRING, description: "عنوان الدرس أو الوحدة" },
                      duration: { type: Type.STRING, description: "الوقت المقدر (مثلاً: ساعة واحدة)" }
                    },
                    required: ["subject", "topic"]
                  }
                }
              },
              required: ["dayLabel", "tasks"]
            }
          }
        },
        required: ["schedule"]
      }
    },
  });
  
  try {
    const result = JSON.parse(response.text);
    return result.schedule;
  } catch (error) {
    console.error("Failed to parse AI response:", error);
    throw new Error("حدث خطأ أثناء معالجة خطة المذاكرة. يرجى المحاولة مرة أخرى.");
  }
}
