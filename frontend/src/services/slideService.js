/**
 * Slide Service - API functions for slide operations
 * Includes memo (slide note) operations
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Get authentication token from localStorage
 */
const getAuthToken = () => {
  return localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
};

/**
 * Get all slides
 */
export const getAllSlides = async () => {
  try {
    const response = await fetch(`${API_URL}/api/slides`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch slides');
    }

    return data;
  } catch (error) {
    console.error('Error fetching slides:', error);
    throw error;
  }
};

/**
 * Get slide by ID
 */
export const getSlideById = async (slideId) => {
  try {
    const response = await fetch(`${API_URL}/api/slides/${slideId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch slide');
    }

    return data;
  } catch (error) {
    console.error('Error fetching slide:', error);
    throw error;
  }
};

// ============================================================================
// MEMO (SLIDE NOTE) API FUNCTIONS
// ============================================================================

/**
 * Get all memos for a slide (of current user)
 * GET /api/slides/:slideId/notes
 */
export const getSlideNotes = async (slideId) => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_URL}/api/slides/${slideId}/notes`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to fetch slide notes');
    }

    return data;
  } catch (error) {
    console.error('Error fetching slide notes:', error);
    throw error;
  }
};

/**
 * Create a new memo
 * POST /api/slides/:slideId/notes
 */
export const createNote = async (slideId, page, content, posX, posY) => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_URL}/api/slides/${slideId}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        page,
        content,
        posX,
        posY,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to create note');
    }

    return data;
  } catch (error) {
    console.error('Error creating note:', error);
    throw error;
  }
};

/**
 * Update memo (content or position)
 * PUT /api/slides/:slideId/notes/:noteId
 */
export const updateNote = async (slideId, noteId, updates) => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    // Only include fields that are provided
    const body = {};
    if (updates.content !== undefined) body.content = updates.content;
    if (updates.posX !== undefined) body.posX = updates.posX;
    if (updates.posY !== undefined) body.posY = updates.posY;

    const response = await fetch(`${API_URL}/api/slides/${slideId}/notes/${noteId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to update note');
    }

    return data;
  } catch (error) {
    console.error('Error updating note:', error);
    throw error;
  }
};

/**
 * Delete memo
 * DELETE /api/slides/:slideId/notes/:noteId
 */
export const deleteNote = async (slideId, noteId) => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_URL}/api/slides/${slideId}/notes/${noteId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Failed to delete note');
    }

    return data;
  } catch (error) {
    console.error('Error deleting note:', error);
    throw error;
  }
};

