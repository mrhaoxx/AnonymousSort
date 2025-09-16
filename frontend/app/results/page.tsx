'use client';

import { useState, useEffect } from 'react';
import { navigateToHash } from '@/components/HashRouter';
import { apiService } from '@/lib/api';
import { SortOption } from '@/lib/types';

interface RankingResult {
  option: SortOption;
  score: number;
  rank: number;
}

export default function ResultsPage() {
  const [results, setResults] = useState<RankingResult[]>([]);
  const [submissionCount, setSubmissionCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      setLoading(true);
      const response = await apiService.getCurrentResults();
      
      if (response.success && response.data) {
        const { options, counts, submission_count } = response.data;
        
        // 计算排名结果
        const sortedResults = options
          .map(option => ({
            option,
            score: counts[option.id.toString()] || 0,
            rank: 0, // 后面计算
          }))
          .sort((a, b) => b.score - a.score); // 按分数降序排列

        // 处理并列排名
        const rankingResults: RankingResult[] = [];
        let currentRank = 1;
        
        for (let i = 0; i < sortedResults.length; i++) {
          const current = sortedResults[i];
          
          // 如果不是第一个且分数与前一个不同，更新排名
          if (i > 0 && current.score !== sortedResults[i - 1].score) {
            currentRank = i + 1;
          }
          
          rankingResults.push({
            ...current,
            rank: currentRank,
          });
        }

        setResults(rankingResults);
        setSubmissionCount(submission_count);
        setError('');
      } else {
        setError('获取结果失败');
      }
    } catch (err) {
      setError('连接服务器失败');
      console.error('Load results error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadResults();
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      default: return `#${rank}`;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 2: return 'bg-gray-100 text-gray-800 border-gray-200';
      case 3: return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>加载排序结果中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {showSuccess && (
          <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-6 py-4 rounded-lg animate-fade-in">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              排序提交成功！感谢您的参与。
            </div>
          </div>
        )}

        <div className="glass-card rounded-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                排序结果统计
              </h2>
              <p className="text-gray-600">
                共有 <span className="font-semibold text-blue-600">{submissionCount}</span> 人参与了排序投票
              </p>
            </div>
            <div className="flex space-x-3 mt-4 sm:mt-0">
              <button
                onClick={handleRefresh}
                className="btn-secondary flex items-center"
                disabled={loading}
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                刷新
              </button>
              <button
                onClick={() => navigateToHash('')}
                className="btn-primary"
              >
                返回首页
              </button>
            </div>
          </div>

          {error ? (
            <div className="text-center py-12">
              <div className="text-red-500 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">加载失败</h3>
              <p className="text-gray-600 mb-4">{error}</p>
              <button onClick={handleRefresh} className="btn-primary">
                重试
              </button>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-800 mb-2">暂无排序结果</h3>
              <p className="mt-2 text-xs text-gray-500 text-center">
                  超过 90% 的人投票完成后才会公开展示结果
            </p>
            </div>
          ) : (
            <div className="space-y-3">
              {results.map((result, index) => (
                <div
                  key={result.option.id}
                  className={`
                    glass-card rounded-lg p-4 transition-all duration-200 hover:shadow-lg border
                  `}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className={`
                        px-3 py-1 rounded-full border font-bold text-sm
                      `}>
                        {getRankIcon(result.rank)}
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-800">
                          {result.option.text}
                        </h3>
                      </div>
                    </div>
                    
                    {submissionCount > 0 && (
                      <div className="text-right">
                        <div className="text-2xl font-bold text-blue-600">
                          共{(result.score)}分
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 进度条
                  {submissionCount > 0 && (
                    <div className="mt-3">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${
                            'bg-blue-500'
                          }`}
                          style={{
                            width: `${(result.score / (submissionCount * results.length)) * 100}%`
                          }}
                        ></div>
                      </div>
                    </div>
                  )} */}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
