/**
 * MemoTestPanel - Component đơn giản để test memo API
 * Component này chỉ để test, sẽ được thay thế bằng MemoLayer sau này
 */

import React, { useState, useEffect } from 'react';
import { getSlideNotes, createNote, updateNote, deleteNote } from '../../services/slideService.js';

const MemoTestPanel = ({ slideId }) => {
  const [memos, setMemos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Form state
  const [formData, setFormData] = useState({
    page: 1,
    content: '',
    posX: 0.5,
    posY: 0.1
  });
  const [editingMemoId, setEditingMemoId] = useState(null);

  // Fetch memos khi slideId thay đổi
  useEffect(() => {
    if (slideId) {
      fetchMemos();
    }
  }, [slideId]);

  const fetchMemos = async () => {
    if (!slideId) return;
    
    setLoading(true);
    setError(null);
    try {
      const response = await getSlideNotes(slideId);
      setMemos(response.data || []);
      console.log('✅ Fetched memos:', response.data);
    } catch (err) {
      setError(err.message);
      console.error('❌ Error fetching memos:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMemo = async (e) => {
    e.preventDefault();
    if (!slideId) return;

    setLoading(true);
    setError(null);
    try {
      const response = await createNote(
        slideId,
        formData.page,
        formData.content,
        formData.posX,
        formData.posY
      );
      console.log('✅ Created memo:', response.data);
      await fetchMemos(); // Refresh list
      setFormData({ page: 1, content: '', posX: 0.5, posY: 0.1 });
    } catch (err) {
      setError(err.message);
      console.error('❌ Error creating memo:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMemo = async (memoId) => {
    if (!slideId) return;

    setLoading(true);
    setError(null);
    try {
      const memo = memos.find(m => m.id === memoId);
      const newContent = prompt('Nhập nội dung mới:', memo.content);
      if (newContent === null) return; // User cancelled

      const response = await updateNote(slideId, memoId, {
        content: newContent
      });
      console.log('✅ Updated memo:', response.data);
      await fetchMemos(); // Refresh list
      setEditingMemoId(null);
    } catch (err) {
      setError(err.message);
      console.error('❌ Error updating memo:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMemo = async (memoId) => {
    if (!slideId) return;
    if (!confirm('Bạn có chắc muốn xóa memo này?')) return;

    setLoading(true);
    setError(null);
    try {
      await deleteNote(slideId, memoId);
      console.log('✅ Deleted memo:', memoId);
      await fetchMemos(); // Refresh list
    } catch (err) {
      setError(err.message);
      console.error('❌ Error deleting memo:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!slideId) {
    return <div className="p-4 text-gray-500">Chưa chọn slide</div>;
  }

  return (
    <div className="p-4 bg-white border rounded-lg shadow-sm">
      <h3 className="text-lg font-bold mb-4">Memo Test Panel</h3>
      
      {error && (
        <div className="mb-4 p-2 bg-red-100 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Form tạo memo mới */}
      <form onSubmit={handleCreateMemo} className="mb-6 p-4 bg-gray-50 rounded">
        <h4 className="font-semibold mb-2">Tạo Memo Mới</h4>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label className="block text-sm mb-1">Page:</label>
            <input
              type="number"
              min="1"
              value={formData.page}
              onChange={(e) => setFormData({ ...formData, page: parseInt(e.target.value) })}
              className="w-full px-2 py-1 border rounded"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">Content:</label>
            <input
              type="text"
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              className="w-full px-2 py-1 border rounded"
              placeholder="Nhập nội dung..."
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">PosX (0.0-1.0):</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={formData.posX}
              onChange={(e) => setFormData({ ...formData, posX: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 border rounded"
              required
            />
          </div>
          <div>
            <label className="block text-sm mb-1">PosY (0.0-1.0):</label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={formData.posY}
              onChange={(e) => setFormData({ ...formData, posY: parseFloat(e.target.value) })}
              className="w-full px-2 py-1 border rounded"
              required
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {loading ? 'Đang tạo...' : 'Tạo Memo'}
        </button>
      </form>

      {/* Danh sách memos */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <h4 className="font-semibold">Danh Sách Memos ({memos.length})</h4>
          <button
            onClick={fetchMemos}
            disabled={loading}
            className="px-3 py-1 text-sm bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {loading && <div className="text-gray-500">Đang tải...</div>}

        {!loading && memos.length === 0 && (
          <div className="text-gray-500 text-sm">Chưa có memo nào</div>
        )}

        {!loading && memos.length > 0 && (
          <div className="space-y-2">
            {memos.map((memo) => (
              <div
                key={memo.id}
                className="p-3 border rounded bg-white"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="text-sm font-semibold">
                      Page {memo.page} - ID: {memo.id}
                    </div>
                    <div className="text-sm text-gray-600 mt-1">
                      {memo.content}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Pos: ({memo.posX.toFixed(2)}, {memo.posY.toFixed(2)})
                    </div>
                    <div className="text-xs text-gray-400">
                      Created: {new Date(memo.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateMemo(memo.id)}
                      className="px-2 py-1 text-xs bg-yellow-500 text-white rounded hover:bg-yellow-600"
                    >
                      Sửa
                    </button>
                    <button
                      onClick={() => handleDeleteMemo(memo.id)}
                      className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MemoTestPanel;

