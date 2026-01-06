/**
 * MemoEditor - Popup editor để tạo/sửa memo
 */

import React, { useState, useEffect, useRef } from 'react';

const MemoEditor = ({ memo, position, onSave, onDelete, onCancel }) => {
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

  const defaultStyle = {
    bgColor: '#FFEB3B',
    fontSize: 12,
    bold: false,
    italic: false,
    strike: false
  };

  const initialParsed = parseMemoContent(memo?.content || '');
  const [text, setText] = useState(initialParsed.text);
  const [style, setStyle] = useState({ ...defaultStyle, ...initialParsed.style });
  const textareaRef = useRef(null);

  useEffect(() => {
    // Auto-focus vào textarea khi mở
    if (textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, []);

  useEffect(() => {
    const parsed = parseMemoContent(memo?.content || '');
    setText(parsed.text);
    setStyle({ ...defaultStyle, ...parsed.style });
  }, [memo]);

  const handleSave = () => {
    const trimmed = text.trim();
    if (trimmed) {
      onSave(JSON.stringify({ text: trimmed, style }));
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleSave();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div
      className="memo-editor"
      style={{
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        backgroundColor: 'white',
        border: '2px solid #4A90E2',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        padding: '12px',
        minWidth: '250px',
        maxWidth: '400px',
        zIndex: 2000,
        transform: 'translate(-50%, -100%)',
        marginTop: '-10px'
      }}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div style={{ marginBottom: '8px', fontSize: '12px', color: '#666' }}>
        {memo ? 'Edit Memo' : 'New Memo'}
      </div>

      {/* Text controls */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
        <label style={{ fontSize: '11px', color: '#666' }}>
          BG:
          <input
            type="color"
            value={style.bgColor}
            onChange={(e) => setStyle((prev) => ({ ...prev, bgColor: e.target.value }))}
            style={{ marginLeft: '6px', verticalAlign: 'middle' }}
          />
        </label>
        <label style={{ fontSize: '11px', color: '#666' }}>
          Size:
          <select
            value={style.fontSize}
            onChange={(e) => setStyle((prev) => ({ ...prev, fontSize: Number(e.target.value) }))}
            style={{ marginLeft: '6px' }}
          >
            {[10, 12, 14, 16, 18, 20, 22, 24].map((size) => (
              <option key={size} value={size}>{size}px</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setStyle((prev) => ({ ...prev, bold: !prev.bold }))}
          style={{
            padding: '4px 8px',
            borderRadius: '4px',
            border: '1px solid #ccc',
            backgroundColor: style.bold ? '#4A90E2' : 'white',
            color: style.bold ? 'white' : '#333',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          B
        </button>
        <button
          type="button"
          onClick={() => setStyle((prev) => ({ ...prev, italic: !prev.italic }))}
          style={{
            padding: '4px 8px',
            borderRadius: '4px',
            border: '1px solid #ccc',
            backgroundColor: style.italic ? '#4A90E2' : 'white',
            color: style.italic ? 'white' : '#333',
            fontStyle: 'italic',
            cursor: 'pointer'
          }}
        >
          I
        </button>
        <button
          type="button"
          onClick={() => setStyle((prev) => ({ ...prev, strike: !prev.strike }))}
          style={{
            padding: '4px 8px',
            borderRadius: '4px',
            border: '1px solid #ccc',
            backgroundColor: style.strike ? '#4A90E2' : 'white',
            color: style.strike ? 'white' : '#333',
            textDecoration: 'line-through',
            cursor: 'pointer'
          }}
        >
          S
        </button>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Nhập nội dung memo..."
        style={{
          width: '100%',
          minHeight: '80px',
          padding: '8px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          fontSize: `${style.fontSize}px`,
          fontWeight: style.bold ? '700' : '400',
          fontStyle: style.italic ? 'italic' : 'normal',
          textDecoration: style.strike ? 'line-through' : 'none',
          fontFamily: 'inherit',
          resize: 'vertical',
          outline: 'none'
        }}
        autoFocus
      />

      {/* Actions */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '8px', justifyContent: 'flex-end' }}>
        {memo && (
          <button
            onClick={onDelete}
            style={{
              padding: '6px 12px',
              backgroundColor: '#ff4444',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '500'
            }}
          >
            Xóa
          </button>
        )}
        <button
          onClick={onCancel}
          style={{
            padding: '6px 12px',
            backgroundColor: '#f0f0f0',
            color: '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: '500'
          }}
        >
          Hủy
        </button>
        <button
          onClick={handleSave}
          disabled={!text.trim()}
          style={{
            padding: '6px 12px',
            backgroundColor: text.trim() ? '#4A90E2' : '#ccc',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: text.trim() ? 'pointer' : 'not-allowed',
            fontSize: '12px',
            fontWeight: '500'
          }}
        >
          Lưu
        </button>
      </div>

      {/* Hint */}
      <div style={{ fontSize: '10px', color: '#999', marginTop: '4px' }}>
        Ctrl+Enter để lưu, Esc để hủy
      </div>
    </div>
  );
};

export default MemoEditor;

