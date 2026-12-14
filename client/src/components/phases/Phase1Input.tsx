import { useState, useEffect } from 'react';
import { useStore } from '../../stores/useStore';
import { streamPost } from '../../api/client';
import { IS_DEMO } from '../../demo/flag';
import { demoScenarioInput } from '../../demo/mockBackend';

export default function Phase1Input() {
  const { rawInput, setRawInput, setFlowchart, setCurrentPhase, aiStreaming, setAiStreaming, setStreamContent } = useStore();
  const initial = rawInput || (IS_DEMO ? demoScenarioInput() : '');
  const [input, setInput] = useState(initial);

  useEffect(() => {
    setInput(rawInput || (IS_DEMO ? demoScenarioInput() : ''));
  }, [rawInput]);

  const handleSubmit = async () => {
    if (!input.trim() || aiStreaming) return;
    setRawInput(input.trim());
    setAiStreaming(true);
    setStreamContent('');

    await streamPost(
      '/ai/parse-flow',
      { input: input.trim() },
      (chunk) => {
        useStore.getState().appendStreamContent(chunk);
      },
      (fullContent) => {
        try {
          const cleaned = fullContent.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          const parsed = JSON.parse(cleaned);
          setFlowchart(parsed);
          setCurrentPhase(2);
        } catch (e) {
          console.error('Failed to parse flowchart JSON:', e);
          alert('AI 返回的格式无法解析，请重试');
        }
        setAiStreaming(false);
      },
      (error) => {
        alert('AI 调用失败: ' + error);
        setAiStreaming(false);
      }
    );
  };

  return (
    <div className="phase-content">
      <div className="input-area">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="请描述你的业务流程..."
        />
      </div>
      <div className="input-hint">
        {IS_DEMO
          ? '演示版：已预填示例描述，AI 解析结果为预录内容，修改描述不会改变结果。'
          : '提示：描述清楚每个步骤的动作和参与方，AI 会自动提取流程节点和分支条件。'}
      </div>
      <div className="btn-row">
        <button
          className="btn btn-primary"
          onClick={handleSubmit}
          disabled={aiStreaming || !input.trim()}
        >
          {aiStreaming ? (
            <>
              <span className="loading-spinner small" />
              AI 解析中...
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                <path d="M2 8h12M10 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              AI 解析流程
            </>
          )}
        </button>
      </div>
    </div>
  );
}
