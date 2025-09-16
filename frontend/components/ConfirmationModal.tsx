'use client';

import { SortOption } from '@/lib/types';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  options: SortOption[];
  userName: string;
  loading?: boolean;
}

export default function ConfirmationModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  options, 
  userName, 
  loading = false 
}: ConfirmationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="glass-card rounded-2xl max-w-md w-full my-8">
        <div className="p-6">
          <div className="text-center mb-6">
            <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">
              确认提交排序
            </h3>
            {/* <p className="text-gray-600">
              <br />请确认您的排序结果：
            </p> */}
          </div>

          <div className="max-h-[50vh] overflow-y-auto mb-6">
            <div className="space-y-2">
              {options.map((option, index) => (
                <div 
                  key={option.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                      {index + 1}
                    </div>
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                      {option.text}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <strong>提交说明：</strong>
                </p>
                <ul className="text-sm text-blue-700 dark:text-blue-300 mt-1 space-y-1">
                  <li>• 第1名将获得{options.length}分</li>
                  <li>• 第2名将获得{options.length - 1}分，以此类推</li>
                  <li>• 提交后无法修改，每人只能提交一次</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 btn-secondary"
            >
              取消
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 btn-primary ${
                loading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  提交中...
                </div>
              ) : (
                '确认提交'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
