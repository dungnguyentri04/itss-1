import React, { useState, useEffect, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import MemoLayer from '../../components/slide/MemoLayer.jsx';
import { getSlideNotes, createNote, updateNote, deleteNote } from '../../services/slideService.js';

// Configure worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const PDFViewer = ({ fileUrl, slideId }) => {
    const [numPages, setNumPages] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [scale, setScale] = useState(1.0);
    const [memos, setMemos] = useState([]);
    const [loadingMemos, setLoadingMemos] = useState(false);
    const [pageDimensions, setPageDimensions] = useState({});
    const [isMemoMode, setIsMemoMode] = useState(false); // Toggle memo layer
    const pageRefs = useRef({});

    // Fetch memos khi slideId thay đổi
    useEffect(() => {
        if (slideId) {
            fetchMemos();
        }
    }, [slideId]);

    // Fetch memos từ API
    const fetchMemos = async () => {
        if (!slideId) return;
        
        setLoadingMemos(true);
        try {
            const response = await getSlideNotes(slideId);
            const memosData = response.data || [];
            setMemos(memosData);
        } catch (error) {
            console.error('❌ Error fetching memos:', error);
        } finally {
            setLoadingMemos(false);
        }
    };

    // Handle document load success
    function onDocumentLoadSuccess({ numPages }) {
        setNumPages(numPages);
        setCurrentPage(1);
    }

    // Handle page load success - lấy dimensions
    const onPageLoadSuccess = (pageNumber) => (page) => {
        const viewport = page.getViewport({ scale: 1.0 });
        setPageDimensions(prev => ({
            ...prev,
            [pageNumber]: {
                width: viewport.width,
                height: viewport.height
            }
        }));
    };

    // Navigation handlers
    const goToPreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(prev => prev - 1);
            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const goToNextPage = () => {
        if (currentPage < numPages) {
            setCurrentPage(prev => prev + 1);
            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    // Keyboard navigation
    useEffect(() => {
        const handleKeyPress = (e) => {
            if (e.key === 'ArrowLeft') {
                goToPreviousPage();
            } else if (e.key === 'ArrowRight') {
                goToNextPage();
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [currentPage, numPages]);

    // Scale controls
    const changeScale = (delta) => {
        setScale(prevScale => Math.min(Math.max(0.5, prevScale + delta), 3.0));
    };

    // Memo handlers
    const handleCreateMemo = async (page, content, posX, posY) => {
        if (!slideId) return;
        
        try {
            await createNote(slideId, page, content, posX, posY);
            await fetchMemos(); // Refresh memos
        } catch (error) {
            console.error('Error creating memo:', error);
            alert('Lỗi khi tạo memo: ' + error.message);
        }
    };

    const handleUpdateMemo = async (memoId, content, posX, posY) => {
        if (!slideId) return;
        
        try {
            const updates = {};
            if (content !== null && content !== undefined) updates.content = content;
            if (posX !== null && posX !== undefined) updates.posX = posX;
            if (posY !== null && posY !== undefined) updates.posY = posY;
            
            console.log('🔄 Updating memo:', { memoId, updates });
            
            await updateNote(slideId, memoId, updates);
            
            // Refresh memos để cập nhật UI
            await fetchMemos();
        } catch (error) {
            console.error('❌ Error updating memo:', error);
            alert('Lỗi khi cập nhật memo: ' + error.message);
        }
    };

    const handleDeleteMemo = async (memoId) => {
        if (!slideId) return;
        
        try {
            await deleteNote(slideId, memoId);
            await fetchMemos(); // Refresh memos
        } catch (error) {
            console.error('Error deleting memo:', error);
            alert('Lỗi khi xóa memo: ' + error.message);
        }
    };

    return (
        <div className="pdf-viewer-container" style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            height: '100%',
            backgroundColor: '#f5f5f5',
            padding: '20px',
            paddingBottom: '140px',
            position: 'relative',
            overflow: 'auto'
        }}>
            {/* Controls */}
            <div className="controls" style={{
                position: 'fixed',
                bottom: '60px',
                left: '50%',
                transform: 'translateX(-50%)',
                marginBottom: 0,
                padding: '10px',
                backgroundColor: 'white',
                borderRadius: '8px',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                display: 'flex',
                gap: '15px',
                alignItems: 'center',
                zIndex: 10000,
                maxWidth: 'calc(100% - 40px)'
            }}>
                {/* Page Navigation */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                        onClick={goToPreviousPage}
                        disabled={currentPage <= 1}
                        style={{
                            padding: '5px 10px',
                            cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                            opacity: currentPage <= 1 ? 0.5 : 1,
                            border: '1px solid #ccc',
                            borderRadius: '4px',
                            backgroundColor: 'white'
                        }}
                    >
                        ← Prev
                    </button>
                    <span style={{ fontWeight: 'bold', color: '#555', minWidth: '80px', textAlign: 'center' }}>
                        {numPages ? `Page ${currentPage} / ${numPages}` : 'Loading...'}
                    </span>
                    <button
                        onClick={goToNextPage}
                        disabled={currentPage >= numPages}
                        style={{
                            padding: '5px 10px',
                            cursor: currentPage >= numPages ? 'not-allowed' : 'pointer',
                            opacity: currentPage >= numPages ? 0.5 : 1,
                            border: '1px solid #ccc',
                            borderRadius: '4px',
                            backgroundColor: 'white'
                        }}
                    >
                        Next →
                    </button>
                </div>

                <div style={{ width: '1px', height: '20px', backgroundColor: '#ccc' }}></div>

                {/* Zoom Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <button
                        onClick={() => changeScale(-0.1)}
                        style={{ padding: '5px 10px', cursor: 'pointer', border: '1px solid #ccc', borderRadius: '4px', backgroundColor: 'white' }}
                    >
                        -
                    </button>
                    <span style={{ minWidth: '50px', textAlign: 'center' }}>{Math.round(scale * 100)}%</span>
                    <button
                        onClick={() => changeScale(0.1)}
                        style={{ padding: '5px 10px', cursor: 'pointer', border: '1px solid #ccc', borderRadius: '4px', backgroundColor: 'white' }}
                    >
                        +
                    </button>
                </div>

                <div style={{ width: '1px', height: '20px', backgroundColor: '#ccc' }}></div>

                {/* Memo Mode Toggle */}
                <button
                    onClick={() => setIsMemoMode(!isMemoMode)}
                    style={{
                        padding: '6px 12px',
                        cursor: 'pointer',
                        border: '1px solid #ccc',
                        borderRadius: '4px',
                        backgroundColor: isMemoMode ? '#4A90E2' : 'white',
                        color: isMemoMode ? 'white' : '#333',
                        fontWeight: '500',
                        fontSize: '13px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.2s'
                    }}
                    title={isMemoMode ? 'Tắt chế độ memo (cho phép select text)' : 'Bật chế độ memo (thêm/sửa memo)'}
                >
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>
                        {isMemoMode ? 'note' : 'note_add'}
                    </span>
                    <span>{isMemoMode ? 'Memo Mode ON' : 'Memo Mode OFF'}</span>
                </button>

                {/* Memo Status (backend-only, no UI) */}
            </div>

            {/* Document - Single Page Render */}
            <div style={{ paddingBottom: '50px', position: 'relative' }}>
                <Document
                    file={fileUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                    loading={<div style={{ padding: '20px' }}>Loading PDF...</div>}
                    error={<div style={{ padding: '20px', color: 'red' }}>Failed to load PDF. Please try again.</div>}
                >
                    {numPages && (
                        <div
                            key={`page_${currentPage}`}
                            style={{
                                position: 'relative',
                                marginBottom: '20px',
                                boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
                                display: 'inline-block'
                            }}
                        >
                            <div
                                ref={(ref) => {
                                    if (ref) {
                                        pageRefs.current[currentPage] = ref;
                                    }
                                }}
                                style={{ position: 'relative', display: 'inline-block' }}
                            >
                                <Page
                                    pageNumber={currentPage}
                                    scale={scale}
                                    renderTextLayer={true}
                                    renderAnnotationLayer={true}
                                    onLoadSuccess={onPageLoadSuccess(currentPage)}
                                />
                                
                                {/* MemoLayer Overlay - Render inside page container */}
                                {pageDimensions[currentPage] && pageRefs.current[currentPage] && (
                                    <MemoLayer
                                        pageNumber={currentPage}
                                        memos={memos}
                                        pageRef={pageRefs.current[currentPage]}
                                        scale={scale}
                                        pageWidth={pageDimensions[currentPage].width}
                                        pageHeight={pageDimensions[currentPage].height}
                                        interactive={isMemoMode}
                                        onCreateMemo={handleCreateMemo}
                                        onUpdateMemo={handleUpdateMemo}
                                        onDeleteMemo={handleDeleteMemo}
                                    />
                                )}
                            </div>
                        </div>
                    )}
                </Document>
            </div>
        </div>
    );
};

export default PDFViewer;
