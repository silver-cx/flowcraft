import { useEffect, useState } from 'react';
import { useStore } from '../../stores/useStore';
import { streamPost } from '../../api/client';

export default function Phase2Branch() {
  const { flowchart, branchQuestions, setBranchQuestions, answerQuestion, excludeQuestion, setCurrentPhase, aiStreaming, setAiStreaming } = useStore();
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (loaded || branchQuestions.length > 0 || !flowchart || aiStreaming) return;
    setLoaded(true);
    setAiStreaming(true);

    streamPost(
      '/ai/ask-branches',
      { flowchart },
      () => {},
      (fullContent) => {
        try {
          const cleaned = fullContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const parsed = JSON.parse(cleaned);
          setBranchQuestions(parsed.questions || []);
        } catch (e) {
          console.error('Failed to parse branch questions:', e);
        }
        setAiStreaming(false);
      },
      (error) => {
        console.error('Branch generation error:', error);
        setAiStreaming(false);
      }
    );
  }, [flowchart, loaded, branchQuestions.length, aiStreaming, setBranchQuestions, setAiStreaming]);

  const allHandled = branchQuestions.length > 0 && branchQuestions.every(q => q.answer || q.excluded);

  return (
    <div className="phase-content">
      {aiStreaming && branchQuestions.length === 0 ? (
        <div className="ai-loading">
          <span className="loading-spinner" />
          <p>AI 正在分析可能遗漏的分支场景...</p>
        </div>
      ) : (
        <>
          {branchQuestions.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              onAnswer={(ans) => answerQuestion(q.id, ans)}
              onExclude={() => excludeQuestion(q.id)}
            />
          ))}
          {allHandled && (
            <div className="btn-row" style={{ marginTop: 16 }}>
              <button className="btn btn-primary" onClick={() => setCurrentPhase(3)}>
                下一步：补充界面形态
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function QuestionCard({ question, onAnswer, onExclude }: {
  question: { id: string; question: string; options: string[]; answer?: string; excluded?: boolean };
  onAnswer: (answer: string) => void;
  onExclude: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(question.answer || null);
  const [customText, setCustomText] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const isDone = !!question.answer || question.excluded;

  const handleConfirm = () => {
    if (showCustom && customText.trim()) {
      onAnswer(customText.trim());
    } else if (selected) {
      onAnswer(selected);
    }
  };

  if (question.excluded) {
    return (
      <div className="question-card excluded">
        <div className="q-title">{question.question}</div>
        <span className="q-status excluded">— 无此场景，已排除</span>
      </div>
    );
  }

  if (question.answer) {
    return (
      <div className="question-card answered">
        <div className="q-title">{question.question}</div>
        <div className="q-answer-preview">{question.answer}</div>
        <span className="q-status done">✓ 已确认</span>
      </div>
    );
  }

  return (
    <div className="question-card">
      <div className="q-title">{question.question}</div>
      <div className="q-options">
        {question.options.map((opt, i) => (
          <div
            key={i}
            className={`q-opt ${selected === opt && !showCustom ? 'selected' : ''}`}
            onClick={() => { setSelected(opt); setShowCustom(false); }}
          >
            <span className="q-opt-radio" />
            {opt}
          </div>
        ))}
        <div
          className={`q-opt ${showCustom ? 'selected' : ''}`}
          onClick={() => setShowCustom(true)}
        >
          <span className="q-opt-radio" />
          自定义方案
        </div>
      </div>
      {showCustom && (
        <div className="q-custom-input show">
          <textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="输入你的自定义方案..."
            autoFocus
          />
        </div>
      )}
      <div className="q-actions">
        <button className="btn btn-primary btn-sm" onClick={handleConfirm} disabled={isDone || (!selected && !showCustom)}>
          确认
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onExclude}>
          无此场景，跳过
        </button>
      </div>
    </div>
  );
}
