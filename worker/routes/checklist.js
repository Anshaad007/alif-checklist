/**
 * Checklist routes for Cloudflare Workers
 */

import { getDatabase } from '../utils/db.js';
import { authenticate } from '../utils/auth.js';
import { jsonResponse, errorResponse } from '../utils/response.js';
import { ObjectId } from 'mongodb';

/**
 * Get checklist for a specific month
 * GET /api/checklist/:year/:month
 */
export async function getChecklist(request, env, year, month) {
  try {
    // Authenticate user
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);

    // Find user's checklist
    const checklist = await db.collection('checklists').findOne({
      userId: new ObjectId(payload.userId),
      year: parseInt(year),
      month: parseInt(month),
    });

    if (!checklist) {
      return jsonResponse({
        year: parseInt(year),
        month: parseInt(month),
        days: {},
      });
    }

    return jsonResponse(checklist);
  } catch (error) {
    console.error('Get checklist error:', error);
    return errorResponse('Failed to fetch checklist: ' + error.message, 500);
  }
}

/**
 * Update checklist for a specific month
 * PUT /api/checklist/:year/:month
 */
export async function updateChecklist(request, env, year, month) {
  try {
    // Authenticate user
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const { days } = await request.json();
    if (!days) {
      return errorResponse('Days data is required');
    }

    const db = await getDatabase(env);

    // Upsert checklist
    const result = await db.collection('checklists').updateOne(
      {
        userId: new ObjectId(payload.userId),
        year: parseInt(year),
        month: parseInt(month),
      },
      {
        $set: {
          days,
          updatedAt: new Date(),
        },
        $setOnInsert: {
          userId: new ObjectId(payload.userId),
          year: parseInt(year),
          month: parseInt(month),
          createdAt: new Date(),
        },
      },
      { upsert: true }
    );

    return jsonResponse({
      message: 'Checklist updated successfully',
      modifiedCount: result.modifiedCount,
      upsertedCount: result.upsertedCount,
    });
  } catch (error) {
    console.error('Update checklist error:', error);
    return errorResponse('Failed to update checklist: ' + error.message, 500);
  }
}
