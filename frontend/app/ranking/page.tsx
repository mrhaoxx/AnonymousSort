'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  MouseSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { restrictToVerticalAxis, restrictToWindowEdges } from '@dnd-kit/modifiers';

import SortableItem from '@/components/SortableItem';
import ConfirmationModal from '@/components/ConfirmationModal';
import { apiService } from '@/lib/api';
import { SortOption } from '@/lib/types';

interface RankingData {
  name: string;
  options: SortOption[];
}

export default function RankingPage() {
  const [rankingData, setRankingData] = useState<RankingData | null>(null);
  const [options, setOptions] = useState<SortOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const router = useRouter();

  // 简化的传感器配置
  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: {
        distance: 8, // 稍大的移动距离，避免误触
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 70, // 更长延迟，确保不与滚动冲突
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    // 从localStorage获取排序数据
    const stored = localStorage.getItem('rankingData');
    if (stored) {
      const data: RankingData = JSON.parse(stored);
      setRankingData(data);
      setOptions(data.options);
    } else {
      // 如果没有数据，跳转回首页
      router.push('/');
    }
  }, [router]);

  const handleDragStart = (event: DragStartEvent) => {
    // setActiveId(Number(event.active.id)); // Removed activeId state
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setOptions((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);

        return arrayMove(items, oldIndex, newIndex);
      });
    }

    // setActiveId(null); // Removed activeId state
  };

  const handleMoveToTop = (optionId: number) => {
    setOptions((items) => {
      const targetIndex = items.findIndex((item) => item.id === optionId);
      if (targetIndex > 0) {
        const newItems = [...items];
        const [movedItem] = newItems.splice(targetIndex, 1);
        newItems.unshift(movedItem);
        return newItems;
      }
      return items;
    });
  };

  const handleSubmit = () => {
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    if (!rankingData) return;

    setSubmitting(true);
    setError('');

    try {
      const response = await apiService.submitRanking({
        name: rankingData.name,
        sorted_options: options,
      });

      if (response.success) {
        // 清除localStorage数据
        localStorage.removeItem('rankingData');
        // 关闭弹窗
        setShowConfirmModal(false);
        // 跳转到结果页面
        router.push('/results?submitted=true');
      } else {
        setError(response.message || '提交失败');
        setShowConfirmModal(false);
      }
    } catch (err: any) {
      setShowConfirmModal(false);
      if (err.response?.status === 409) {
        setError('您已经提交过排序了');
      } else if (err.response?.status === 400) {
        setError('提交数据有误，请检查排序是否完整');
      } else {
        setError('提交失败，请稍后重试');
      }
      console.error('Submit ranking error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    if (!submitting) {
      setShowConfirmModal(false);
      setError('');
    }
  };

  const handleReset = () => {
    if (rankingData) {
      setOptions([...rankingData.options]);
    }
  };

  const handleBack = () => {
    router.push('/');
  };

  if (!rankingData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="glass-card rounded-2xl p-6 mb-6">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">
              排序投票
            </h2>
            <p className="text-gray-600">
              您好，<span className="font-semibold text-blue-600">{rankingData.name}</span>同学！
              请对其它同学按照思想政治、学习态度、诚信记录、班级贡献方面进行排名
            </p>
          </div>

          {/* <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <svg className="w-5 h-5 text-blue-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm text-blue-800">
                  <strong>排序说明：</strong>
                </p>
                <ul className="text-sm text-blue-700 mt-1 space-y-1">
                  <li>• 第1名（顶部）是您最喜欢的选项</li>
                  <li>• 最后一名（底部）是您最不喜欢的选项</li>
                  <li>• 长按并拖拽选项来重新排序</li>
                </ul>
              </div>
            </div>
          </div> */}

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={options} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {options.map((option, index) => (
                  <SortableItem
                    key={option.id}
                    option={option}
                    index={index}
                    onMoveToTop={handleMoveToTop}
                    onMoveUp={(id) => {
                      setOptions((items) => {
                        const i = items.findIndex(it => it.id === id);
                        if (i > 0) {
                          const newItems = [...items];
                          [newItems[i - 1], newItems[i]] = [newItems[i], newItems[i - 1]];
                          return newItems;
                        }
                        return items;
                      });
                    }}
                    onMoveDown={(id) => {
                      setOptions((items) => {
                        const i = items.findIndex(it => it.id === id);
                        if (i >= 0 && i < items.length - 1) {
                          const newItems = [...items];
                          [newItems[i], newItems[i + 1]] = [newItems[i + 1], newItems[i]];
                          return newItems;
                        }
                        return items;
                      });
                    }}
                    isFirst={index === 0}
                    isLast={index === options.length - 1}
                  />
                ))}
              </div>
            </SortableContext>
            
            {/* Removed DragOverlay */}
          </DndContext>

          {error && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 mt-8">
            {/* <button
              onClick={handleBack}
              className="flex-1 btn-secondary"
            >
              返回首页
            </button> */}
            {/* <button
              onClick={handleReset}
              className="flex-1 btn-secondary"
              disabled={submitting}
            >
              重置排序
            </button> */}
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className={`flex-1 btn-primary ${
                submitting ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {submitting ? (
                <div className="flex items-center justify-center">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  提交中...
                </div>
              ) : (
                '提交排序'
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 确认弹窗 */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={handleCloseModal}
        onConfirm={handleConfirmSubmit}
        options={options}
        userName={rankingData?.name || ''}
        loading={submitting}
      />
    </div>
  );
}
