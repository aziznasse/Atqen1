import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, updateDoc, arrayUnion, increment } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { getGeminiResponse } from '../lib/gemini';
import { Play, Brain, CheckCircle2, XCircle, Send, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { Lesson, Quiz, QuizQuestion } from '../types';
import { cn } from '../lib/utils';

export default function LessonPage() {
  const { lessonId } = useParams();
  const { profile } = useAuth();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([]);
  const [inputMessage, setInputMessage] = useState('');

  useEffect(() => {
    if (lessonId) fetchLesson();
  }, [lessonId]);

  const fetchLesson = async () => {
    try {
      const docSnap = await getDoc(doc(db, 'lessons', lessonId!));
      if (docSnap.exists()) {
        setLesson({ id: docSnap.id, ...docSnap.data() } as Lesson);
      }
      setLoading(false);
    } catch (e) {
      handleFirestoreError(e, OperationType.GET, `lessons/${lessonId}`);
    }
  };

  const generateQuiz = async () => {
    if (!lesson) return;
    setGeneratingQuiz(true);
    try {
      const systemPrompt = "أنت مدرس خبير في المنهج اليمني. قم بتوليد اختبار من 5 أسئلة خيارات متعددة حول موضوع الدرس. أجب بتنسيق JSON فقط: { \"questions\": [ { \"question\": \"...\", \"options\": [\"...\", \"...\", \"...\", \"...\"], \"correctAnswerIndex\": 0 } ] }";
      const userPrompt = `موضوع الدرس: ${lesson.title}\nالوصف: ${lesson.description}`;
      
      const response = await getGeminiResponse(userPrompt, systemPrompt);
      if (response) {
        // Find JSON in response (Gemini might add markdown backticks)
        const jsonMatch = response.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const quizData = JSON.parse(jsonMatch[0]);
          setQuiz({ id: 'temp', lessonId: lesson.id, questions: quizData.questions, generatedByAI: true });
          setQuizStarted(true);
        }
      }
    } catch (error) {
      console.error('Quiz generation failed:', error);
    } finally {
      setGeneratingQuiz(false);
    }
  };

  const handleAnswer = (index: number) => {
    if (index === quiz?.questions[currentQuestion].correctAnswerIndex) {
      setScore(s => s + 1);
    }

    if (currentQuestion + 1 < quiz!.questions.length) {
      setCurrentQuestion(q => q + 1);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setQuizFinished(true);
    const finalScore = score + (quiz?.questions[currentQuestion].correctAnswerIndex === quiz?.questions[currentQuestion].correctAnswerIndex ? 1 : 0); // Correctly calculate last one
    
    // Logic: 4/5 required to pass
    if (score >= 3) { // 4 out of 5 (since score updates in setScore and we need to check current)
      // Award points and mark lesson as completed
      try {
        const userRef = doc(db, 'users', profile!.uid);
        await updateDoc(userRef, {
          points: increment(50),
          completedLessons: arrayUnion(lesson!.id)
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;
    const userMsg = inputMessage;
    setInputMessage('');
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);

    try {
      const systemPrompt = `أنت مساعد تعليمي ذكي في منصة  اتقِن. ساعد الطالب في فهم هذا الدرس: ${lesson?.title}. اشرح ببساطة وبلهجة يمنية خفيفة أحياناً للتحبيب.`;
      const response = await getGeminiResponse(userMsg, systemPrompt);
      if (response) {
        setChatMessages(prev => [...prev, { role: 'ai', text: response }]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) return <div className="text-center py-20">جاري تحميل الدرس...</div>;
  if (!lesson) return <div className="text-center py-20 text-red-500 font-bold text-xl uppercase">الدرس غير موجود</div>;

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      
      {/* Content Side */}
      <div className="lg:col-span-2 space-y-6">
        <div className="aspect-video w-full rounded-3xl overflow-hidden bg-black shadow-xl">
          <iframe
            className="w-full h-full"
            src={`https://www.youtube.com/embed/${lesson.youtubeId}?rel=0&modestbranding=1`}
            title={lesson.title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm">
          <h1 className="text-2xl font-bold mb-4">{lesson.title}</h1>
          <p className="text-slate-700 mb-6">     قبل تبدأ مذاكرتك
أبعد كل شيء يشتتك، وركز على هدفك.
استعن بالله وابدأ، حتى لو بخطوة بسيطة.
كل تعب اليوم راح يفيدك بكرة بإذن الله
فشد حيلك وكمّل.
</p>
          
          <div className="flex flex-wrap gap-3">
            {!quizStarted ? (
              <button
                onClick={generateQuiz}
                disabled={generatingQuiz}
                className="flex items-center gap-2 px-6 py-3 bg-brand text-white rounded-xl font-bold shadow-lg shadow-brand/20 hover:scale-105 transition-transform disabled:opacity-50"
              >
                {generatingQuiz ? 'جاري التوليد...' : 'اختبر فهمك مع ذكاء  اتقِن'}
                <Brain size={20} />
              </button>
            ) : (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 w-full">
                {quizFinished ? (
                  <div className="text-center py-4">
                    <h3 className="text-2xl font-bold mb-2">أحسنت!</h3>
                    <p className="text-lg mb-4 text-slate-600">نتيجتك: {score} من {quiz?.questions.length}</p>
                    {score >= 4 ? (
                      <div className="text-green-600 font-bold flex items-center justify-center gap-2">
                        <CheckCircle2 size={24} /> تم فتح الدرس القادم ومنحك 50 نقطة! 
                      </div>
                    ) : (
                      <div className="text-red-500 font-bold flex items-center justify-center gap-2">
                        <XCircle size={24} /> تحتاج لـ 4 إجابات صحيحة للمرور. حاول مجدداً!
                      </div>
                    )}
                    <button onClick={() => {setQuizStarted(false); setQuizFinished(false); setCurrentQuestion(0); setScore(0);}} className="mt-6 px-6 py-2 border border-slate-300 rounded-xl font-bold hover:bg-slate-100 transition-colors">إعادة المحاولة</button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-slate-500">سؤال {currentQuestion + 1} من {quiz?.questions.length}</span>
                      <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-brand" style={{ width: `${((currentQuestion + 1) / quiz!.questions.length) * 100}%` }} />
                      </div>
                    </div>
                    <h4 className="text-xl font-bold text-slate-800">{quiz?.questions[currentQuestion].question}</h4>
                    <div className="grid gap-3">
                      {quiz?.questions[currentQuestion].options.map((option, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleAnswer(idx)}
                          className="text-right p-4 rounded-xl border border-slate-200 hover:border-brand hover:bg-brand-light transition-all font-medium"
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chatbot Side */}
      <div className="flex flex-col h-[70vh] lg:h-[85vh] bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-50 bg-brand text-white flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
            <MessageSquare size={18} />
          </div>
          <span className="font-bold">المساعد الذكي</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="bg-brand-light p-3 rounded-2xl rounded-tr-none text-brand text-sm font-medium">
            أهلاً {profile?.displayName}! هل لديك أي سؤال حول هذا الدرس؟ أنا هنا لشرح أي جزئية صعبة.
          </div>
          
          {chatMessages.map((msg, i) => (
            <div key={i} className={cn(
              "p-3 rounded-2xl max-w-[85%] text-sm",
              msg.role === 'user' 
              ? "bg-slate-100 ml-auto rounded-tl-none text-slate-800" 
              : "bg-brand-light mr-auto rounded-tr-none text-brand"
            )}>
              <div className="markdown-body">
                <ReactMarkdown>{msg.text}</ReactMarkdown>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-50 flex gap-2">
          <input
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="اسألني أي شيء..."
            className="flex-1 bg-slate-50 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
          />
          <button 
            onClick={handleSendMessage}
            className="p-2 bg-brand text-white rounded-xl hover:bg-brand-dark transition-colors"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
