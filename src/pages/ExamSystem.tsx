import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSubjects } from '../hooks/useLMSData';
import { Timer, AlertTriangle, CheckCircle2, ChevronRight, ChevronLeft } from 'lucide-react';
import { Exam } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import book from '../png/book.png';

export default function ExamSystem() {

  const { profile } = useAuth();

  const { subjects } = useSubjects(profile?.gradeId);

  const [activeExam, setActiveExam] = useState<Exam | null>(null);

  const [examStarted, setExamStarted] = useState(false);

  const [timeLeft, setTimeLeft] = useState(0);

  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);

  const [answers, setAnswers] = useState<Record<string, string | number>>({});

  const [examResult, setExamResult] = useState<{
    score: number;
    total: number;
  } | null>(null);

  useEffect(() => {

    let timer: NodeJS.Timeout;

    if (examStarted && timeLeft > 0) {

      timer = setInterval(() => {
        setTimeLeft(t => t - 1);
      }, 1000);

    } else if (timeLeft === 0 && examStarted) {

      handleSubmitExam();

    }

    return () => clearInterval(timer);

  }, [examStarted, timeLeft]);

  const startExam = async (subjectId: string) => {

    const subject = subjects.find(s => s.id === subjectId);

    if (!subject) {
      alert("المادة غير موجودة");
      return;
    }

    try {

      const response = await fetch("https://atqen-api.onrender.com/api/generate-exam", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject: subject.nameAr,
          grade: profile?.gradeId || "grade-1"
        }),
      });

      if (!response.ok) {
        throw new Error("فشل إنشاء الاختبار");
      }

      const data = await response.json();

      setActiveExam(data);

      setTimeLeft(data.durationMinutes * 60);

      setExamStarted(true);

      setExamResult(null);

      setCurrentQuestionIdx(0);

      setAnswers({});

    } catch (error) {

      console.error(error);

      alert("فشل إنشاء الاختبار");

    }
  };

  const handleSubmitExam = async () => {

    let score = 0;

    activeExam?.questions.forEach(q => {

      if (answers[q.id] === q.correctAnswer) {
        score++;
      }

    });

    setExamResult({
      score,
      total: activeExam?.questions.length || 0
    });

    setExamStarted(false);
  };

  const formatTime = (seconds: number) => {

    const m = Math.floor(seconds / 60);

    const s = seconds % 60;

    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 py-8">

      {!examStarted && !examResult ? (

        <div className="text-center space-y-12">

          <header className="space-y-4">
            <h1 className="text-4xl font-extrabold text-slate-900">
              نظام الامتحانات الوزارية
            </h1>

            <p className="text-slate-600 text-lg">
              اختر المادة لبدء الاختبار الذكي
            </p>
          </header>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">

            {subjects.map(subject => (

              <button
                key={subject.id}
                onClick={() => startExam(subject.id)}
                className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:border-brand hover:-translate-y-1 transition-all group"
              >

                <div className="text-4xl mb-4 group-hover:scale-125 transition-transform flex justify-center">

                  <img
                    src={book}
                    width="60"
                    height="60"
                  />

                </div>

                <h3 className="text-xl font-bold">
                  {subject.nameAr}
                </h3>

                <p className="text-sm text-slate-500 mt-2">
                  اختبار ذكي بالذكاء الاصطناعي
                </p>

              </button>

            ))}

          </div>

          <div className="bg-amber-50 border border-amber-200 p-6 rounded-3xl flex items-start gap-4 text-right">

            <AlertTriangle
              className="text-amber-600 shrink-0"
              size={24}
            />

            <div>

              <p className="font-bold text-amber-900 mb-1">
                تنبيه مهم
              </p>

              <p className="text-amber-700 text-sm">
                يمنع الخروج من صفحة الاختبار أثناء الحل.
              </p>

            </div>

          </div>

        </div>

      ) : examStarted ? (

        <div className="space-y-6">

          <div className="sticky top-20 z-40 bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-slate-200 flex justify-between items-center shadow-lg">

            <div className="flex items-center gap-3 font-bold text-slate-700">

              <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-sm">
                {currentQuestionIdx + 1}
              </span>

              <span>
                {activeExam?.title}
              </span>

            </div>

            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-xl font-bold ${timeLeft < 300 ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-brand-light text-brand'}`}>

              <Timer size={20} />

              {formatTime(timeLeft)}

            </div>

          </div>

          <div className="bg-white p-10 rounded-3xl border border-slate-100 shadow-xl min-h-[400px] flex flex-col justify-between">

            <AnimatePresence mode="wait">

              <motion.div
                key={currentQuestionIdx}
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="space-y-8"
              >

                <h2 className="text-2xl font-bold text-slate-900 leading-tight">

                  {activeExam?.questions[currentQuestionIdx].text}

                </h2>

                <div className="grid gap-4">

                  {activeExam?.questions[currentQuestionIdx].options?.map((option, idx) => (

                    <button
                      key={idx}
                      onClick={() =>
                        setAnswers({
                          ...answers,
                          [activeExam!.questions[currentQuestionIdx].id]: idx
                        })
                      }
                      className={cn(
                        "text-right p-5 rounded-2xl border-2 transition-all font-bold text-lg",
                        answers[activeExam!.questions[currentQuestionIdx].id] === idx
                          ? "border-brand bg-brand-light text-brand shadow-md"
                          : "border-slate-100 hover:border-brand/30 hover:bg-slate-50"
                      )}
                    >

                      {option}

                    </button>

                  ))}

                </div>

              </motion.div>

            </AnimatePresence>

            <div className="flex items-center justify-between mt-12 pt-8 border-t border-slate-100">

              <button
                disabled={currentQuestionIdx === 0}
                onClick={() => setCurrentQuestionIdx(i => i - 1)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-slate-400 hover:text-slate-900 disabled:opacity-0 transition-all"
              >

                <ChevronRight size={20} />

                السابق

              </button>

              {currentQuestionIdx < (activeExam?.questions.length || 0) - 1 ? (

                <button
                  onClick={() => setCurrentQuestionIdx(i => i + 1)}
                  className="flex items-center gap-2 px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all"
                >

                  التالي

                  <ChevronLeft size={20} />

                </button>

              ) : (

                <button
                  onClick={handleSubmitExam}
                  className="px-10 py-3 bg-brand text-white rounded-xl font-bold shadow-lg shadow-brand/20 hover:scale-105 transition-all"
                >

                  إنهاء الاختبار

                </button>

              )}

            </div>

          </div>

        </div>

      ) : (

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white rounded-3xl border border-slate-100 shadow-2xl p-12 text-center max-w-2xl mx-auto"
        >

          <div className="w-24 h-24 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">

            <CheckCircle2 size={56} />

          </div>

          <h2 className="text-3xl font-extrabold mb-2">
            اكتمل الاختبار
          </h2>

          <p className="text-slate-500 mb-8 font-bold text-lg">
            أحسنت 👏
          </p>

          <div className="grid grid-cols-2 gap-4 mb-10">

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">

              <p className="text-slate-500 text-sm mb-1">
                النتيجة
              </p>

              <p className="text-4xl font-black text-slate-900">

                {examResult?.score} / {examResult?.total}

              </p>

            </div>

            <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">

              <p className="text-slate-500 text-sm mb-1">
                النسبة
              </p>

              <p className="text-4xl font-black text-brand">

                {Math.round(
                  (examResult!.score / examResult!.total) * 100
                )}%

              </p>

            </div>

          </div>

          <button
            onClick={() => setExamResult(null)}
            className="px-8 py-3 bg-brand text-white rounded-xl font-bold"
          >

            العودة

          </button>

        </motion.div>

      )}

    </div>
  );
}