import Slide from '../models/slide/Slide.js';
import Tag from '../models/slide/Tag.js';
import SlideTag from '../models/slide/SlideTag.js';
import SlideNote from '../models/slide/SlideNote.js';
import { uploadFileToDrive } from '../services/slide/googleDriveService.js';

// Validate Google Drive link format
const validateGoogleDriveLink = (link) => {
    const patterns = [
        /^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)\/?(view|edit)?/,
        /^https:\/\/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/,
        /^https:\/\/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/
    ];
    return patterns.some(pattern => pattern.test(link));
};

// Convert Google Drive link to embed URL
const convertToEmbedUrl = (link) => {
    // Extract file ID from various Google Drive URL formats
    let fileId = null;

    const match1 = link.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    const match2 = link.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    const match3 = link.match(/\/(document|spreadsheets|presentation)\/d\/([a-zA-Z0-9_-]+)/);

    if (match1) fileId = match1[1];
    else if (match2) fileId = match2[1];
    else if (match3) fileId = match3[2];

    if (fileId) {
        return `https://drive.google.com/file/d/${fileId}/preview`;
    }
    return link;
};

// Create a new slide
export const createSlide = async (req, res) => {
    try {
        const { title, link, tags, description, userId } = req.body;
        const authorId = userId || 1; // Use provided userId or default to 1

        let finalLink = link;

        // Handle File Upload
        if (req.file) {
            const driveResponse = await uploadFileToDrive(req.file);
            // Use webViewLink but convert to preview for embedding
            finalLink = driveResponse.webViewLink;
        } else {
            // Validate Google Drive link if manually entered
            if (!title || !link) {
                return res.status(400).json({
                    success: false,
                    message: 'タイトルとリンク（またはファイル）は必須です'
                });
            }

            if (!validateGoogleDriveLink(link)) {
                return res.status(400).json({
                    success: false,
                    message: '有効なGoogle Driveのリンクを入力してください'
                });
            }
        }

        // Convert to embed URL
        const embedUrl = convertToEmbedUrl(finalLink);

        // Create slide
        const slide = await Slide.create({
            userId: authorId,
            title,
            filepath: embedUrl,
            description: description || ''
        });

        // Handle tags
        if (tags && Array.isArray(tags) && tags.length > 0) {
            for (const tagName of tags) {
                // Find or create tag (convert to lowercase)
                const [tag] = await Tag.findOrCreate({
                    where: { name: tagName.trim().toLowerCase() }
                });

                // Associate tag with slide
                await SlideTag.create({
                    slideId: slide.id,
                    tagId: tag.id
                });
            }
        }

        // Fetch slide with tags
        const slideWithTags = await Slide.findByPk(slide.id, {
            include: [{
                model: Tag,
                as: 'tags',
                through: { attributes: [] }
            }]
        });

        res.status(201).json({
            success: true,
            message: 'スライドが正常にアップロードされました',
            data: slideWithTags
        });
    } catch (error) {
        console.error('Error creating slide:', error);
        res.status(500).json({
            success: false,
            message: 'スライドのアップロードに失敗しました',
            error: error.message
        });
    }
};

// Get all slides
export const getAllSlides = async (req, res) => {
    try {
        const slides = await Slide.findAll({
            include: [{
                model: Tag,
                as: 'tags',
                through: { attributes: [] }
            }],
            order: [['createdAt', 'DESC']]
        });

        res.status(200).json({
            success: true,
            data: slides
        });
    } catch (error) {
        console.error('Error fetching slides:', error);
        res.status(500).json({
            success: false,
            message: 'スライドの取得に失敗しました',
            error: error.message
        });
    }
};

// Get slide by ID
export const getSlideById = async (req, res) => {
    try {
        const { id } = req.params;

        const slide = await Slide.findByPk(id, {
            include: [{
                model: Tag,
                as: 'tags',
                through: { attributes: [] }
            }]
        });

        if (!slide) {
            return res.status(404).json({
                success: false,
                message: 'スライドが見つかりません'
            });
        }

        res.status(200).json({
            success: true,
            data: slide
        });
    } catch (error) {
        console.error('Error fetching slide:', error);
        res.status(500).json({
            success: false,
            message: 'スライドの取得に失敗しました',
            error: error.message
        });
    }
};

// Update slide
export const updateSlide = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, link, tags, description } = req.body;

        const slide = await Slide.findByPk(id);

        if (!slide) {
            return res.status(404).json({
                success: false,
                message: 'スライドが見つかりません'
            });
        }

        // Validate Google Drive link if provided
        if (link && !validateGoogleDriveLink(link)) {
            return res.status(400).json({
                success: false,
                message: '有効なGoogle Driveのリンクを入力してください'
            });
        }

        // Update slide fields
        if (title) slide.title = title;
        if (link) slide.filepath = convertToEmbedUrl(link);
        if (description !== undefined) slide.description = description;

        await slide.save();

        // Update tags if provided
        if (tags && Array.isArray(tags)) {
            // Remove existing tags
            await SlideTag.destroy({ where: { slideId: id } });

            // Add new tags
            for (const tagName of tags) {
                const [tag] = await Tag.findOrCreate({
                    where: { name: tagName.trim().toLowerCase() }
                });

                await SlideTag.create({
                    slideId: slide.id,
                    tagId: tag.id
                });
            }
        }

        // Fetch updated slide with tags
        const updatedSlide = await Slide.findByPk(id, {
            include: [{
                model: Tag,
                as: 'tags',
                through: { attributes: [] }
            }]
        });

        res.status(200).json({
            success: true,
            message: 'スライドが正常に更新されました',
            data: updatedSlide
        });
    } catch (error) {
        console.error('Error updating slide:', error);
        res.status(500).json({
            success: false,
            message: 'スライドの更新に失敗しました',
            error: error.message
        });
    }
};

// Delete slide
export const deleteSlide = async (req, res) => {
    try {
        const { id } = req.params;

        const slide = await Slide.findByPk(id);

        if (!slide) {
            return res.status(404).json({
                success: false,
                message: 'スライドが見つかりません'
            });
        }

        // Delete associated tags
        await SlideTag.destroy({ where: { slideId: id } });

        // Delete slide
        await slide.destroy();

        res.status(200).json({
            success: true,
            message: 'スライドが正常に削除されました'
        });
    } catch (error) {
        console.error('Error deleting slide:', error);
        res.status(500).json({
            success: false,
            message: 'スライドの削除に失敗しました',
            error: error.message
        });
    }
};

// Get all unique tags
export const getAllTags = async (req, res) => {
    try {
        const tags = await Tag.findAll({
            order: [['name', 'ASC']]
        });

        res.status(200).json({
            success: true,
            data: tags
        });
    } catch (error) {
        console.error('Error fetching tags:', error);
        res.status(500).json({
            success: false,
            message: 'タグの取得に失敗しました',
            error: error.message
        });
    }
};

// Stream PDF file
export const getSlidePdf = async (req, res) => {
    try {
        const { id } = req.params;
        const slide = await Slide.findByPk(id);

        if (!slide) {
            return res.status(404).json({
                success: false,
                message: 'スライドが見つかりません'
            });
        }

        // Extract File ID from filepath (embed URL)
        // Format: https://drive.google.com/file/d/FILE_ID/preview
        const match = slide.filepath.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
        if (!match) {
            return res.status(400).json({
                success: false,
                message: '有効なGoogle DriveファイルIDが見つかりません'
            });
        }

        const fileId = match[1];
        const { getFileStream } = await import('../services/slide/googleDriveService.js');
        const stream = await getFileStream(fileId);

        res.setHeader('Content-Type', 'application/pdf');
        stream.pipe(res);

    } catch (error) {
        console.error('Error streaming PDF:', error);
        res.status(500).json({
            success: false,
            message: 'PDFの取得に失敗しました',
            error: error.message
        });
    }
};

// ============================================================================
// MEMO (SLIDE NOTE) CONTROLLERS
// ============================================================================

/**
 * Get all memos for a slide (of current user)
 * GET /api/slides/:id/notes
 */
export const getSlideNotes = async (req, res) => {
    try {
        const { id: slideId } = req.params;
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: User not authenticated'
            });
        }

        // Validate slide exists
        const slide = await Slide.findByPk(slideId);
        if (!slide) {
            return res.status(404).json({
                success: false,
                message: 'スライドが見つかりません'
            });
        }

        // Get all memos for this slide and user
        const notes = await SlideNote.findAll({
            where: {
                slideId: slideId,
                userId: userId
            },
            order: [
                ['page', 'ASC'],
                ['createdAt', 'ASC']
            ],
            attributes: ['id', 'page', 'content', 'posX', 'posY', 'createdAt', 'updatedAt']
        });

        res.status(200).json({
            success: true,
            data: notes.map(note => ({
                id: note.id,
                page: note.page,
                content: note.content,
                posX: parseFloat(note.posX),
                posY: parseFloat(note.posY),
                createdAt: note.createdAt,
                updatedAt: note.updatedAt
            }))
        });
    } catch (error) {
        console.error('Error fetching slide notes:', error);
        res.status(500).json({
            success: false,
            message: 'メモの取得に失敗しました',
            error: error.message
        });
    }
};

/**
 * Create a new memo
 * POST /api/slides/:id/notes
 */
export const createNote = async (req, res) => {
    try {
        const { id: slideId } = req.params;
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: User not authenticated'
            });
        }

        const { page, content, posX, posY } = req.body;

        // Validate slide exists
        const slide = await Slide.findByPk(slideId);
        if (!slide) {
            return res.status(404).json({
                success: false,
                message: 'スライドが見つかりません'
            });
        }

        // Validation: Page number
        if (!page || page <= 0 || !Number.isInteger(page)) {
            return res.status(400).json({
                success: false,
                message: 'Page number phải là số nguyên dương'
            });
        }

        // Validation: Content
        if (!content || typeof content !== 'string' || content.trim().length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Content không được rỗng'
            });
        }

        // Validation: Normalized coordinates
        const normalizedX = parseFloat(posX);
        const normalizedY = parseFloat(posY);

        if (isNaN(normalizedX) || isNaN(normalizedY)) {
            return res.status(400).json({
                success: false,
                message: 'Position phải là số hợp lệ'
            });
        }

        if (normalizedX < 0.0 || normalizedX > 1.0 || normalizedY < 0.0 || normalizedY > 1.0) {
            return res.status(400).json({
                success: false,
                message: 'Position phải trong range [0.0, 1.0]'
            });
        }

        // Note: PDF numPages validation skipped - frontend should handle this
        // If needed, can add PDF metadata caching in future

        // Create memo
        const note = await SlideNote.create({
            slideId: slideId,
            userId: userId,
            page: page,
            content: content.trim(),
            posX: normalizedX,
            posY: normalizedY
        });

        res.status(201).json({
            success: true,
            message: 'Memo đã được tạo thành công',
            data: {
                id: note.id,
                page: note.page,
                content: note.content,
                posX: parseFloat(note.posX),
                posY: parseFloat(note.posY),
                createdAt: note.createdAt,
                updatedAt: note.updatedAt
            }
        });
    } catch (error) {
        console.error('Error creating note:', error);
        res.status(500).json({
            success: false,
            message: 'メモの作成に失敗しました',
            error: error.message
        });
    }
};

/**
 * Update memo (content or position)
 * PUT /api/slides/:id/notes/:noteId
 */
export const updateNote = async (req, res) => {
    try {
        const { id: slideId, noteId } = req.params;
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: User not authenticated'
            });
        }

        const { content, posX, posY } = req.body;

        // Ownership check: Find memo with noteId and userId
        const note = await SlideNote.findOne({
            where: {
                id: noteId,
                slideId: slideId,
                userId: userId
            }
        });

        if (!note) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền sửa memo này hoặc memo không tồn tại'
            });
        }

        // Update fields if provided
        let hasUpdates = false;

        if (content !== undefined) {
            if (typeof content !== 'string' || content.trim().length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Content không được rỗng'
                });
            }
            note.content = content.trim();
            hasUpdates = true;
        }

        if (posX !== undefined || posY !== undefined) {
            const normalizedX = posX !== undefined ? parseFloat(posX) : parseFloat(note.posX);
            const normalizedY = posY !== undefined ? parseFloat(posY) : parseFloat(note.posY);

            if (isNaN(normalizedX) || isNaN(normalizedY)) {
                return res.status(400).json({
                    success: false,
                    message: 'Position phải là số hợp lệ'
                });
            }

            if (normalizedX < 0.0 || normalizedX > 1.0 || normalizedY < 0.0 || normalizedY > 1.0) {
                return res.status(400).json({
                    success: false,
                    message: 'Position phải trong range [0.0, 1.0]'
                });
            }

            note.posX = normalizedX;
            note.posY = normalizedY;
            hasUpdates = true;
        }

        if (!hasUpdates) {
            return res.status(400).json({
                success: false,
                message: 'Không có thay đổi nào được cung cấp'
            });
        }

        // Save updates (updatedAt will be auto-updated by Sequelize)
        await note.save();

        res.status(200).json({
            success: true,
            message: 'Memo đã được cập nhật thành công',
            data: {
                id: note.id,
                page: note.page,
                content: note.content,
                posX: parseFloat(note.posX),
                posY: parseFloat(note.posY),
                createdAt: note.createdAt,
                updatedAt: note.updatedAt
            }
        });
    } catch (error) {
        console.error('Error updating note:', error);
        res.status(500).json({
            success: false,
            message: 'メモの更新に失敗しました',
            error: error.message
        });
    }
};

/**
 * Delete memo
 * DELETE /api/slides/:id/notes/:noteId
 */
export const deleteNote = async (req, res) => {
    try {
        const { id: slideId, noteId } = req.params;
        const userId = req.user?.id;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: 'Unauthorized: User not authenticated'
            });
        }

        // Ownership check: Find memo with noteId and userId
        const note = await SlideNote.findOne({
            where: {
                id: noteId,
                slideId: slideId,
                userId: userId
            }
        });

        if (!note) {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền xóa memo này hoặc memo không tồn tại'
            });
        }

        // Delete memo
        await note.destroy();

        res.status(200).json({
            success: true,
            message: 'Memo đã được xóa thành công'
        });
    } catch (error) {
        console.error('Error deleting note:', error);
        res.status(500).json({
            success: false,
            message: 'メモの削除に失敗しました',
            error: error.message
        });
    }
};
