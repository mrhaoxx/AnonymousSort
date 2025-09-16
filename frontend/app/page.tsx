'use client';

import { useState, useEffect } from 'react';
import { apiService } from '@/lib/api';
import { useHashRouter, navigateToHash } from '@/components/HashRouter';
import RankingPage from './ranking/page';
import ResultsPage from './results/page';

function HomeContent() {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      setError('请输入您的姓名');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await apiService.startRanking(name.trim());
      if (response.success && response.data) {
        // 将数据存储到localStorage，然后导航到排序页面
        localStorage.setItem('rankingData', JSON.stringify({
          name: name.trim(),
          options: response.data,
        }));
        navigateToHash('ranking');
      } else {
        setError(response.message || '获取排序选项失败');
      }
    } catch (err: any) {
      if (err.response?.status === 400) {
        setError('姓名无效：必须是可选选项之一');
      } else if (err.response?.status === 409) {
        setError('该姓名已经提交过排序了');
      } else {
        setError('连接服务器失败，请检查服务器是否正常运行');
      }
      console.error('Start ranking error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="glass-card rounded-2xl p-8 animate-fade-in">
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">🗳️</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              开始匿名排序
            </h2>
            <p className="text-gray-600">
              输入您的姓名开始排序投票
            </p>
          </div>

          <form onSubmit={handleStart} className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                您的姓名 *
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="请输入您的姓名"
                className="input-field"
                disabled={loading}
                autoComplete="name"
              />
              <p className="text-xs text-gray-500 mt-2">
                姓名必须是可选项之一
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg animate-slide-up">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className={`w-full btn-primary ${
                loading || !name.trim() 
                  ? 'opacity-50 cursor-not-allowed transform-none' 
                  : ''
              }`}
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  获取排序选项中...
                </div>
              ) : (
                '开始排序'
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={() => navigateToHash('results')}
              className="w-full btn-secondary"
            >
              查看排序结果
            </button>
            <p className="mt-2 text-xs text-gray-500 text-center">
              超过 90% 的人投票完成后才会公开展示结果
            </p>
          </div>
        </div>

        <div className="text-center mt-6">
          <p className="text-sm text-gray-500">
            程序不会记录您的具体排序内容，只会统计总体排名
          </p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { currentHash } = useHashRouter();

  switch (currentHash) {
    case 'ranking':
      return <RankingPage />;
    case 'results':
      return <ResultsPage />;
    default:
      return <HomeContent />;
  }
}
