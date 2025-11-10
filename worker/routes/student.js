/**
 * Student routes for Cloudflare Workers
 */

import { getDatabase } from '../utils/db.js';
import { authenticate } from '../utils/auth.js';
import { jsonResponse, errorResponse } from '../utils/response.js';
import { ObjectId } from 'mongodb';

/**
 * Get student profile
 * GET /api/student/profile
 */
export async function getProfile(request, env) {
  try {
    // Authenticate student
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);

    const student = await db.collection('users').findOne(
      { _id: new ObjectId(payload.userId) },
      { projection: { password: 0 } }
    );

    if (!student) {
      return errorResponse('Student not found', 404);
    }

    return jsonResponse({ student });
  } catch (error) {
    console.error('Get profile error:', error);
    return errorResponse('Failed to fetch profile: ' + error.message, 500);
  }
}

/**
 * Get student's checklist for a specific month
 * GET /api/student/checklist/:year/:month
 */
export async function getChecklist(request, env, year, month) {
  try {
    // Authenticate student
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);

    // Verify user is a student
    const student = await db.collection('users').findOne({ _id: new ObjectId(payload.userId) });
    if (!student || student.role !== 'student') {
      return errorResponse('Access denied. Students only.', 403);
    }

    // Get checklist for the specified month
    const checklist = await db.collection('checklists').findOne({
      userId: new ObjectId(payload.userId),
      year: parseInt(year),
      month: parseInt(month),
    });

    if (!checklist) {
      return jsonResponse({
        checklist: {
          year: parseInt(year),
          month: parseInt(month),
          data: {},
        },
      });
    }

    return jsonResponse({
      checklist: {
        id: checklist._id.toString(),
        year: checklist.year,
        month: checklist.month,
        data: checklist.days || {},
      },
    });
  } catch (error) {
    console.error('Get checklist error:', error);
    return errorResponse('Failed to fetch checklist: ' + error.message, 500);
  }
}

/**
 * Save/Update student's checklist
 * POST /api/student/checklist
 */
export async function updateChecklist(request, env) {
  try {
    // Authenticate student
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const { year, month, data } = await request.json();

    if (year === undefined || month === undefined || !data) {
      return errorResponse('Year, month, and data are required', 400);
    }

    const db = await getDatabase(env);

    // Verify user is a student
    const student = await db.collection('users').findOne({ _id: new ObjectId(payload.userId) });
    if (!student || student.role !== 'student') {
      return errorResponse('Access denied. Students only.', 403);
    }

    // Find existing checklist or create new one
    const filter = {
      userId: new ObjectId(payload.userId),
      year: parseInt(year),
      month: parseInt(month),
    };

    const update = {
      $set: {
        userId: new ObjectId(payload.userId),
        year: parseInt(year),
        month: parseInt(month),
        days: data,
        updatedAt: new Date(),
      },
      $setOnInsert: {
        createdAt: new Date(),
      },
    };

    const result = await db.collection('checklists').updateOne(
      filter,
      update,
      { upsert: true }
    );

    return jsonResponse({
      message: 'Checklist saved successfully',
      checklist: {
        year: parseInt(year),
        month: parseInt(month),
      },
    });
  } catch (error) {
    console.error('Update checklist error:', error);
    return errorResponse('Failed to save checklist: ' + error.message, 500);
  }
}

/**
 * Save daily checklist data
 * POST /api/student/checklist/daily
 */
export async function saveDailyChecklist(request, env) {
  try {
    // Authenticate student
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const { date, tasks } = await request.json();

    if (!date || !tasks) {
      return errorResponse('Date and tasks are required', 400);
    }

    const db = await getDatabase(env);

    // Verify user is a student
    const student = await db.collection('users').findOne({ _id: new ObjectId(payload.userId) });
    if (!student || student.role !== 'student') {
      return errorResponse('Access denied. Students only.', 403);
    }

    // Parse date to get year and month
    const targetDate = new Date(date);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth(); // 0-based month

    console.log(`Saving daily checklist for ${student.name}: date=${date}, year=${year}, month=${month}`);
    console.log(`Tasks data:`, tasks);

    // Find existing checklist or create new one
    const filter = {
      userId: new ObjectId(payload.userId),
      year: year,
      month: month,
    };

    // Use $set to update only the specific day's data
    const update = {
      $set: {
        [`days.${date}`]: tasks,
        updatedAt: new Date(),
      },
      $setOnInsert: {
        userId: new ObjectId(payload.userId),
        year: year,
        month: month,
        createdAt: new Date(),
      },
    };

    const result = await db.collection('checklists').updateOne(
      filter,
      update,
      { upsert: true }
    );

    console.log(`Daily checklist saved successfully for ${date}`);

    return jsonResponse({
      message: 'Daily checklist saved successfully',
      date: date,
      tasksCount: Object.keys(tasks).length
    });
  } catch (error) {
    console.error('Save daily checklist error:', error);
    return errorResponse('Failed to save daily checklist: ' + error.message, 500);
  }
}

/**
 * Get student's completion stats
 * GET /api/student/stats
 */
export async function getStats(request, env) {
  try {
    // Authenticate student
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);

    // Get all checklists for the student
    const checklists = await db.collection('checklists')
      .find({ userId: new ObjectId(payload.userId) })
      .toArray();

    // Calculate stats
    let totalDays = 0;
    let completedTasks = 0;
    let totalTasks = 0;

    checklists.forEach(checklist => {
      if (checklist.days) {
        Object.values(checklist.days).forEach(day => {
          totalDays++;
          if (typeof day === 'object') {
            Object.values(day).forEach(taskCompleted => {
              totalTasks++;
              if (taskCompleted) {
                completedTasks++;
              }
            });
          }
        });
      }
    });

    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks * 100).toFixed(1) : 0;

    return jsonResponse({
      stats: {
        totalDays,
        totalTasks,
        completedTasks,
        completionRate: parseFloat(completionRate),
      },
    });
  } catch (error) {
    console.error('Get stats error:', error);
    return errorResponse('Failed to fetch stats: ' + error.message, 500);
  }
}
