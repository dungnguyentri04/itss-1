/**
 * MemoPin - Component hiển thị memo text trên PDF page
 * Memo có thể được drag & drop và click để edit
 */

import React, { useState, useEffect, useRef } from 'react';

const MemoPin = ({ memo, position, bounds, scale, interactive = true, onClick, onDragEnd }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState(null);
  const dragStateRef = useRef({
    isDragging: false,
    hasMoved: false,
    startX: 0,
    startY: 0,
    startLeft: 0,
    startTop: 0
  });
  
  // Threshold để phân biệt click vs drag (pixels)
  const DRAG_THRESHOLD = 5;

  // Reset dragPosition khi position từ props thay đổi (sau khi API update xong)
  useEffect(() => {
    if (dragPosition !== null && !isDragging) {
      // Kiểm tra xem position mới có khác nhiều không (đã được update từ API)
      const diffX = Math.abs(position.x - dragPosition.x);
      const diffY = Math.abs(position.y - dragPosition.y);
      
      // Nếu position đã được update từ API (khác nhiều), reset dragPosition
      if (diffX <= 2 && diffY <= 2) {
        setDragPosition(null);
      }
    }
  }, [position, dragPosition, isDragging]);

  const lastScaleRef = useRef(scale);

  useEffect(() => {
    if (lastScaleRef.current !== scale) {
      lastScaleRef.current = scale;
      if (!isDragging && dragPosition !== null) {
        setDragPosition(null);
      }
    }
  }, [scale, isDragging, dragPosition]);

  const handleMouseDown = (e) => {
    if (!interactive) {
      return;
    }
    e.stopPropagation();
    e.preventDefault();
    
    // Lưu vị trí ban đầu của mouse
    const startX = e.clientX;
    const startY = e.clientY;
    const startLeft = position.x;
    const startTop = position.y;

    dragStateRef.current.startX = startX;
    dragStateRef.current.startY = startY;
    dragStateRef.current.startLeft = startLeft;
    dragStateRef.current.startTop = startTop;
    dragStateRef.current.isDragging = false;
    dragStateRef.current.hasMoved = false;

    setIsDragging(false);
    setDragPosition({ x: startLeft, y: startTop });

    const handleMouseMove = (moveEvent) => {
      moveEvent.preventDefault();
      
      // Tính toán khoảng cách di chuyển
      const deltaX = moveEvent.clientX - dragStateRef.current.startX;
      const deltaY = moveEvent.clientY - dragStateRef.current.startY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      
      // Chỉ bắt đầu drag nếu di chuyển đủ xa
      if (distance > DRAG_THRESHOLD) {
        if (!dragStateRef.current.isDragging) {
          dragStateRef.current.isDragging = true;
          setIsDragging(true);
        }
        dragStateRef.current.hasMoved = true;
        
        // Update visual position
        let nextX = dragStateRef.current.startLeft + deltaX;
        let nextY = dragStateRef.current.startTop + deltaY;

        if (bounds && Number.isFinite(bounds.width) && Number.isFinite(bounds.height)) {
          nextX = Math.max(0, Math.min(bounds.width, nextX));
          nextY = Math.max(0, Math.min(bounds.height, nextY));
        }

        setDragPosition({ x: nextX, y: nextY });
      }
    };

    const handleMouseUp = (upEvent) => {
      upEvent.preventDefault();
      upEvent.stopPropagation();
      
      // Cleanup listeners ngay lập tức
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      
      // Nếu đã drag (di chuyển đủ xa), thì update position
      const didDrag = dragStateRef.current.hasMoved && dragStateRef.current.isDragging;
      dragStateRef.current.isDragging = false;
      dragStateRef.current.hasMoved = false;

      if (didDrag) {
        // Giữ dragPosition để hiển thị vị trí mới cho đến khi API update xong
        setIsDragging(false);
        if (onDragEnd) {
          // Gọi callback với screen coordinates
          // dragPosition sẽ được reset khi component re-render với position mới từ props
          onDragEnd(memo.id, upEvent.clientX, upEvent.clientY);
        }
      } else {
        // Nếu chỉ click (không di chuyển hoặc di chuyển ít), thì mở editor
        setIsDragging(false);
        setDragPosition(null);
        if (onClick) {
          onClick(memo);
        }
      }
    };

    // Add listeners
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Sử dụng dragPosition nếu có (đang drag hoặc vừa drag xong chờ API update)
  // Nếu không có dragPosition thì dùng position từ props (đã được update từ API)
  const displayPosition = dragPosition !== null ? dragPosition : position;

  const parseMemoContent = (rawContent) => {
    if (typeof rawContent !== 'string' || !rawContent.trim()) {
      return { text: '', style: {} };
    }
    try {
      const parsed = JSON.parse(rawContent);
      if (parsed && typeof parsed === 'object' && typeof parsed.text === 'string') {
        return { text: parsed.text, style: parsed.style || {} };
      }
    } catch (error) {
      // Not JSON - treat as plain text
    }
    return { text: rawContent, style: {} };
  };

  const { text: displayText, style: memoStyle } = parseMemoContent(memo.content);
  const {
    bgColor = '#FFEB3B',
    fontSize = 12,
    bold = false,
    italic = false,
    strike = false
  } = memoStyle;

  // Truncate text nếu quá dài
  const maxLength = 50;
  const truncatedText = displayText.length > maxLength 
    ? `${displayText.substring(0, maxLength)}...` 
    : displayText;

  return (
    <div
      className="memo-pin"
      style={{
        position: 'absolute',
        left: `${displayPosition.x}px`,
        top: `${displayPosition.y}px`,
        cursor: interactive ? (isDragging ? 'grabbing' : 'grab') : 'default',
        zIndex: isDragging ? 2000 : 1000, // Higher z-index when dragging
        transform: 'translate(-50%, -50%)',
        transition: isDragging ? 'none' : 'transform 0.1s ease-out',
        maxWidth: '200px',
        minWidth: '100px',
        userSelect: 'none', // Prevent text selection
        pointerEvents: interactive ? 'auto' : 'none'
      }}
      onMouseDown={handleMouseDown}
      title={displayText || 'Click to edit, drag to move'}
    >
      {/* Memo Text Box */}
      <div
        style={{
          backgroundColor: bgColor,
          border: 'none',
          borderRadius: '4px',
          padding: '6px 8px',
          boxShadow: isDragging 
            ? '0 4px 8px rgba(0,0,0,0.3)' 
            : '0 2px 4px rgba(0,0,0,0.2)',
          fontSize: `${fontSize}px`,
          fontWeight: bold ? '700' : '400',
          fontStyle: italic ? 'italic' : 'normal',
          textDecoration: strike ? 'line-through' : 'none',
          lineHeight: '1.4',
          color: '#333',
          wordWrap: 'break-word',
          whiteSpace: 'pre-wrap',
          fontFamily: 'Arial, sans-serif',
          position: 'relative',
          opacity: interactive ? (isDragging ? 0.9 : 1) : 0.5,
          filter: interactive ? 'none' : 'grayscale(0.3)',
          transform: isDragging ? 'scale(1.05)' : 'scale(1)',
          transition: isDragging ? 'none' : 'all 0.2s ease'
        }}
      >
        {/* Text content */}
        <div style={{ marginBottom: '4px' }}>
          {truncatedText}
        </div>
        
        {/* Small indicator dot */}
        <div
          style={{
            position: 'absolute',
            top: '-6px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '8px',
            height: '8px',
            backgroundColor: '#FF9800',
            borderRadius: '50%',
            border: '1px solid #F57C00'
          }}
        />
      </div>
    </div>
  );
};

export default MemoPin;
