/**
 * MemoLayer - Overlay layer trên PDF page để hiển thị và quản lý memos
 */

import React, { useState, useEffect, useRef } from 'react';
import MemoPin from './MemoPin.jsx';
import MemoEditor from './MemoEditor.jsx';

const MemoLayer = ({
  pageNumber,
  memos,
  pageRef,
  scale,
  pageWidth,
  pageHeight,
  interactive = true,
  onCreateMemo,
  onUpdateMemo,
  onDeleteMemo
}) => {
  const [editingMemo, setEditingMemo] = useState(null);
  const [editorPosition, setEditorPosition] = useState({ x: 0, y: 0 });
  const layerRef = useRef(null);

  // Filter memos cho page này
  const pageMemos = memos.filter(memo => memo.page === pageNumber);

  // Handle click trên page để tạo memo mới
  const handlePageClick = (e) => {
    if (!interactive) {
      return;
    }
    // Không tạo memo nếu đang click vào pin hoặc editor
    if (e.target.closest('.memo-pin') || e.target.closest('.memo-editor')) {
      return;
    }

    const pageElement = pageRef?.current || pageRef;
    if (!pageElement || !pageWidth || !pageHeight) return;

    // Get page container element
    const containerElement = pageElement.closest?.('.react-pdf__Page') || pageElement;
    const rect = containerElement.getBoundingClientRect();
    
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Normalize coordinates (0.0 - 1.0) based on actual rendered size
    const renderedWidth = pageWidth * scale;
    const renderedHeight = pageHeight * scale;
    
    const normalizedX = Math.max(0.0, Math.min(1.0, clickX / renderedWidth));
    const normalizedY = Math.max(0.0, Math.min(1.0, clickY / renderedHeight));

    // Open editor tại vị trí click
    setEditorPosition({ x: e.clientX, y: e.clientY });
    setEditingMemo({ page: pageNumber, posX: normalizedX, posY: normalizedY });
  };

  // Handle click pin để edit
  const handlePinClick = (memo) => {
    if (!interactive) {
      return;
    }
    // Calculate screen position for editor
    const pageElement = pageRef?.current || pageRef;
    if (!pageElement || !pageWidth || !pageHeight) return;

    const containerElement = pageElement.closest?.('.react-pdf__Page') || pageElement;
    const rect = containerElement.getBoundingClientRect();
    
    const renderedWidth = pageWidth * scale;
    const renderedHeight = pageHeight * scale;
    
    const pixelX = memo.posX * renderedWidth;
    const pixelY = memo.posY * renderedHeight;
    
    setEditorPosition({
      x: rect.left + pixelX,
      y: rect.top + pixelY
    });
    setEditingMemo(memo);
  };

  // Handle drag end của pin
  const handlePinDragEnd = (memoId, newScreenX, newScreenY) => {
    if (!interactive) {
      return;
    }
    const pageElement = pageRef?.current || pageRef;
    if (!pageElement || !pageWidth || !pageHeight) {
      console.warn('Cannot update memo position: missing page element or dimensions');
      return;
    }

    // Tìm page container element
    const containerElement = pageElement.closest?.('.react-pdf__Page') || pageElement;
    const rect = containerElement.getBoundingClientRect();
    
    // Tính toán relative position từ screen coordinates
    const relativeX = newScreenX - rect.left;
    const relativeY = newScreenY - rect.top;

    // Normalize based on rendered size
    const renderedWidth = pageWidth * scale;
    const renderedHeight = pageHeight * scale;
    
    // Normalize coordinates (0.0 - 1.0)
    const posX = Math.max(0.0, Math.min(1.0, relativeX / renderedWidth));
    const posY = Math.max(0.0, Math.min(1.0, relativeY / renderedHeight));

    console.log('📍 Drag end:', {
      memoId,
      screenCoords: { x: newScreenX, y: newScreenY },
      relativeCoords: { x: relativeX, y: relativeY },
      normalizedCoords: { x: posX, y: posY },
      renderedSize: { width: renderedWidth, height: renderedHeight },
      pageRect: rect
    });

    // Update memo position (không đổi content)
    if (onUpdateMemo) {
      onUpdateMemo(memoId, null, posX, posY);
    }
  };

  // Handle save editor
  const handleSave = (content) => {
    if (editingMemo.id) {
      // Update existing memo
      if (onUpdateMemo) {
        onUpdateMemo(editingMemo.id, content, editingMemo.posX, editingMemo.posY);
      }
    } else {
      // Create new memo
      if (onCreateMemo) {
        onCreateMemo(editingMemo.page, content, editingMemo.posX, editingMemo.posY);
      }
    }
    setEditingMemo(null);
  };

  // Handle delete memo
  const handleDelete = () => {
    if (editingMemo?.id && onDeleteMemo) {
      onDeleteMemo(editingMemo.id);
    }
    setEditingMemo(null);
  };

  // Handle cancel editor
  const handleCancel = () => {
    setEditingMemo(null);
  };

  // Close editor khi click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (interactive && editingMemo && !e.target.closest('.memo-editor') && !e.target.closest('.memo-pin')) {
        setEditingMemo(null);
      }
    };

    if (editingMemo && interactive) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [editingMemo]);

  // Early return nếu thiếu data
  if (!pageWidth || !pageHeight) {
    return null;
  }

  // pageRef có thể là ref object hoặc DOM element
  const pageElement = pageRef?.current || pageRef;
  if (!pageElement) {
    return null;
  }

  const renderedWidth = pageWidth * scale;
  const renderedHeight = pageHeight * scale;

  return (
    <>
      {/* Overlay layer */}
      <div
        ref={layerRef}
        className="memo-layer"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: `${renderedWidth}px`,
          height: `${renderedHeight}px`,
          pointerEvents: 'auto', // Block pointer events để có thể click tạo memo
          zIndex: 100,
          pointerEvents: interactive ? 'auto' : 'none',
          backgroundColor: 'transparent'
        }}
        onClick={handlePageClick}
      >
        {/* Render pins */}
        {pageMemos.map((memo) => {
          // Calculate pixel position from normalized coordinates
          const pixelX = memo.posX * renderedWidth;
          const pixelY = memo.posY * renderedHeight;

          return (
            <MemoPin
              key={memo.id}
              memo={memo}
              position={{ x: pixelX, y: pixelY }}
              bounds={{ width: renderedWidth, height: renderedHeight }}
              scale={scale}
              interactive={interactive}
              onClick={handlePinClick}
              onDragEnd={handlePinDragEnd}
            />
          );
        })}
      </div>

      {/* Editor popup */}
      {editingMemo && interactive && (
        <MemoEditor
          memo={editingMemo.id ? editingMemo : null}
          position={editorPosition}
          onSave={handleSave}
          onDelete={handleDelete}
          onCancel={handleCancel}
        />
      )}
    </>
  );
};

export default MemoLayer;

