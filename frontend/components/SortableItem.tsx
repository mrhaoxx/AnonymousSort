'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SortOption } from '@/lib/types';

interface SortableItemProps {
  option: SortOption;
  index: number;
  onMoveToTop?: (optionId: number) => void;
  onMoveUp?: (optionId: number) => void;
  onMoveDown?: (optionId: number) => void;
  isFirst?: boolean;
  isLast?: boolean;
}

export default function SortableItem({ option, index, onMoveToTop, onMoveUp, onMoveDown, isFirst, isLast }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: option.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleMoveToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onMoveToTop) {
      onMoveToTop(option.id);
    }
  };

  const handleMoveUp = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onMoveUp) {
      onMoveUp(option.id);
    }
  };

  const handleMoveDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onMoveDown) {
      onMoveDown(option.id);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`
        glass-card rounded-lg p-4 cursor-grab active:cursor-grabbing
        ${isDragging ? 'opacity-50' : 'hover:shadow-lg'}
        touch-optimized
      `}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div 
            className="flex-shrink-0 w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-bold text-sm"
          >
            {index + 1}
          </div>
          <span className="text-lg font-medium text-gray-800">
            {option.text}
          </span>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* 微调排序：上移/下移 */}
          <button
            onClick={handleMoveUp}
            onPointerDown={(e) => e.stopPropagation()}
            disabled={isFirst}
            className={`px-2 py-1 rounded-md text-sm font-medium border ${isFirst ? 'text-gray-300 border-gray-200' : 'text-gray-700 hover:bg-gray-100 border-gray-200'}`}
            title="上移一位"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            onClick={handleMoveDown}
            onPointerDown={(e) => e.stopPropagation()}
            disabled={isLast}
            className={`px-2 py-1 rounded-md text-sm font-medium border ${isLast ? 'text-gray-300 border-gray-200' : 'text-gray-700 hover:bg-gray-100 border-gray-200'}`}
            title="下移一位"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* 置顶 */}
          {index > 0 && (
            <button
              onClick={handleMoveToTop}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex items-center space-x-1 px-2 py-1 bg-green-100 hover:bg-green-200 text-green-700 rounded-md transition-colors text-sm font-medium"
              title="置顶"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11l5-5m0 0l5 5m-5-5v12" />
              </svg>
            </button>
          )}

          {/* 拖拽手柄图标（仅作视觉提示，不承担监听） */}
          <div 
            className="text-gray-400 p-2"
            title="拖拽排序"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
