import { useState } from 'react';
import { useStore } from '../stores/useStore';
import { api, setToken } from '../api/client';

type Step = 'auth' | 'nickname';

export default function SettingsModal() {
  const { initialized, setAuthenticated, setInitialized, setNickname, setView } = useStore();
  const [step, setStep] = useState<Step>('auth');
  const [password, setPassword] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [nickname, setNicknameInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [tempToken, setTempToken] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!initialized) {
        if (!password || !apiKey) { setError('请填写密码和 API Key'); setLoading(false); return; }
        const data = await api.post<{ needNickname: boolean; tempToken: string }>('/auth/setup', { password, apiKey });
        setInitialized(true);
        setTempToken(data.tempToken);
      } else {
        if (!password) { setError('请输入密码'); setLoading(false); return; }
        const data = await api.post<{ needNickname: boolean; tempToken: string }>('/auth/login', { password });
        setTempToken(data.tempToken);
      }
      setStep('nickname');
    } catch (err: any) {
      setError(err.message || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  const handleNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) { setError('请输入昵称'); return; }
    setError('');
    setLoading(true);

    try {
      const data = await api.post<{ token: string; nickname: string }>('/auth/set-nickname', { nickname: nickname.trim(), tempToken });
      setToken(data.token);
      localStorage.setItem('nickname', data.nickname);
      setNickname(data.nickname);
      setAuthenticated(true);
      setView('projects');
    } catch (err: any) {
      setError(err.message || '操作失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        {step === 'auth' ? (
          <>
            <div className="modal-header">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect x="2" y="2" width="28" height="28" rx="6" fill="#e6f4ff" stroke="#1677ff" strokeWidth="1.5"/>
                <path d="M10 16h12M14 12l-4 4 4 4M18 12l4 4-4 4" stroke="#1677ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <h2>{initialized ? '登录 FlowCraft' : '初始化 FlowCraft'}</h2>
            </div>
            <p className="modal-desc">
              {initialized ? '输入密码以继续使用' : '首次使用，请设置访问密码并绑定 DeepSeek API Key'}
            </p>
            <form onSubmit={handleAuth} className="modal-form">
              <div className="form-group">
                <label>访问密码</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder={initialized ? '输入密码' : '设置一个访问密码'} autoFocus />
              </div>
              {!initialized && (
                <div className="form-group">
                  <label>DeepSeek API Key</label>
                  <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..." />
                  <span className="form-hint">从 <a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noreferrer">platform.deepseek.com</a> 获取</span>
                </div>
              )}
              {error && <div className="form-error">{error}</div>}
              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? '处理中...' : '下一步'}
              </button>
            </form>
          </>
        ) : (
          <>
            <div className="modal-header">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="12" r="5" stroke="#1677ff" strokeWidth="1.5" fill="#e6f4ff"/>
                <path d="M6 26c0-5.523 4.477-10 10-10s10 4.477 10 10" stroke="#1677ff" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
              </svg>
              <h2>你是谁？</h2>
            </div>
            <p className="modal-desc">输入你的昵称，用于标识你创建的项目</p>
            <form onSubmit={handleNickname} className="modal-form">
              <div className="form-group">
                <label>昵称</label>
                <input type="text" value={nickname} onChange={e => setNicknameInput(e.target.value)} placeholder="例如：小明" autoFocus />
              </div>
              {error && <div className="form-error">{error}</div>}
              <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                {loading ? '处理中...' : '进入'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
