import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiGet, apiPost } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/navbar";

interface Question {
  id: number;
  question: string;
  options: string[] | string;
  correctIndex: number;
}

interface Quiz {
  id: number;
  title: string;
  courseId: number;
  questions: Question[];
}

export default function QuizDetailPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const [showReview, setShowReview] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { user } = useAuth();

  // ============================
  // LOAD QUIZ
  // ============================
  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const data = await apiGet<Quiz>(`/quizzes/${quizId}`);

        data.questions = data.questions.map((q) => ({
          ...q,
          options: typeof q.options === "string" ? JSON.parse(q.options) : q.options,
        }));

        setQuiz(data);

        const init: Record<number, number | null> = {};
        data.questions.forEach((q) => (init[q.id] = null));
        setAnswers(init);
      } catch (err) {
        setError("Không thể tải bài kiểm tra");
      }
    };

    fetchQuiz();
  }, [quizId]);

  // ============================
  // CHỌN ĐÁP ÁN
  // ============================
  const handleSelect = (id: number, index: number) => {
    if (result) return;
    setAnswers((prev) => ({ ...prev, [id]: index }));
  };

  // ============================
  // SUBMIT
  // ============================
  const handleSubmit = async () => {
    if (!quiz || !user) return;

    setSubmitting(true);
    setError("");

    try {
      const payload = {
        userId: user.id,
        answers: quiz.questions.map((q) => ({
          QuestionID: q.id,
          answerIndex: answers[q.id] ?? null,
        })),
      };

      const res = await apiPost(`/quizzes/${quiz.id}/submit`, payload);

      setResult({
        score: Math.round(res.Score),
        total: quiz.questions.length,
      });
    } catch (err) {
      setError("Có lỗi xảy ra khi nộp bài");
    } finally {
      setSubmitting(false);
    }
  };

  if (!quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Đang tải...</p>
      </div>
    );
  }

  // =================================================================
  // ========================= JSX ===================================
  // =================================================================
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-6 py-10">
        <button onClick={() => navigate(-1)} className="text-blue-600 mb-6">
          ← Quay lại
        </button>

        <h1 className="text-3xl font-bold mb-6">{quiz.title}</h1>

        {/* ============================ CÂU HỎI ============================ */}
        {!showReview && (
          <>
            <div className="space-y-6">
              {quiz.questions.map((q, index) => (
                <div key={q.id} className="bg-white p-6 rounded-xl shadow">
                  <p className="font-bold mb-3">
                    Câu {index + 1}: {q.question}
                  </p>

                  {(q.options as string[]).map((opt, optIndex) => {
                    const selected = answers[q.id] === optIndex;
                    return (
                      <button
                        key={optIndex}
                        onClick={() => handleSelect(q.id, optIndex)}
                        className={`w-full text-left px-4 py-3 mb-2 border rounded-lg ${
                          selected ? "bg-blue-100 border-blue-500" : "border-gray-300"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <button
              disabled={submitting || !!result}
              onClick={handleSubmit}
              className="mt-8 px-6 py-3 bg-blue-600 text-white rounded-xl"
            >
              {result ? "Đã nộp bài" : submitting ? "Đang nộp..." : "Nộp bài"}
            </button>
          </>
        )}

        {/* ============================ POPUP KẾT QUẢ ============================ */}
        {result && !showReview && (
          <>
            <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm z-40"></div>

            <div className="fixed inset-0 z-50 flex items-center justify-center">
              <div className="bg-white p-8 rounded-2xl shadow-2xl w-[90%] max-w-md text-center">
                <h2 className="text-3xl font-bold text-green-600 mb-4">🎉 Kết quả bài làm</h2>

                <p className="text-gray-800 text-xl mb-2">
                  Điểm số: <span className="font-bold text-blue-600">{result.score}%</span>
                </p>

                <p className="text-gray-700 text-lg">
                  Số câu đúng:{" "}
                  <span className="font-semibold text-green-600 ml-1">
                    {Math.round((result.score / 100) * result.total)}
                  </span>
                  / {result.total}
                </p>

                <button
                  onClick={() => setShowReview(true)}
                  className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-xl 
                    hover:bg-blue-700 transition-all duration-200 shadow-md w-full"
                >
                  Xem lại bài làm
                </button>
              </div>
            </div>
          </>
        )}

        {/* ============================ REVIEW CÂU ĐÚNG / SAI ============================ */}
        {showReview && (
          <div className="mt-10 space-y-6">
            <h2 className="text-2xl font-bold mb-4">Kết quả chi tiết</h2>

            {quiz.questions.map((q, index) => {
              const userAns = answers[q.id];
              const isCorrect = userAns === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className={`p-6 rounded-xl border-2 ${
                    isCorrect ? "border-green-500 bg-green-50" : "border-red-500 bg-red-50"
                  }`}
                >
                  <p className="font-bold mb-3 text-lg">
                    Câu {index + 1}: {q.question}
                  </p>

                  {(q.options as string[]).map((opt, optIndex) => {
                    const selected = userAns === optIndex;
                    const correct = q.correctIndex === optIndex;

                    return (
                      <div
                        key={optIndex}
                        className={`px-4 py-3 mb-2 rounded-lg border ${
                          correct
                            ? "border-green-600 bg-green-100"
                            : selected
                            ? "border-red-600 bg-red-100"
                            : "border-gray-300 bg-white"
                        }`}
                      >
                        {opt}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            <button
              onClick={() => navigate("/quizzes")}
              className="mt-6 px-6 py-3 bg-blue-600 text-white rounded-xl 
                hover:bg-blue-700 transition-all duration-200 shadow-md w-full"
            >
              Quay lại danh sách bài kiểm tra
            </button>
          </div>
        )}

        {error && <p className="mt-4 text-red-600 font-semibold">{error}</p>}
      </div>
    </div>
  );
}
