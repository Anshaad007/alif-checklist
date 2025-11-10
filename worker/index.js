/**
 * Cloudflare Workers Entry Point
 * Complete backend API for ALIF Checklist
 */

import { Router } from 'itty-router';
import { corsResponse, jsonResponse, errorResponse } from './utils/response.js';

// Import route handlers
import { register, login } from './routes/auth.js';
import { getChecklist, updateChecklist } from './routes/checklist.js';
import { 
  getStudents, 
  getStudentChecklist, 
  getStudentChecklistDay,
  getStudentChecklistWeek,
  getClassDateView,
  createStudent,
  updateStudent,
  deleteStudent,
  getClasses,
  createClass,
  deleteClass 
} from './routes/teacher.js';
import { 
  getProfile, 
  getStats, 
  getChecklist as getStudentChecklistData, 
  updateChecklist as updateStudentChecklistData,
  saveDailyChecklist 
} from './routes/student.js';

// Create router
const router = Router();

// CORS preflight handler
router.options('*', () => corsResponse());

// Health check
router.get('/api/health', () => {
  return jsonResponse({ 
    status: 'ok', 
    message: 'ALIF Checklist API running on Cloudflare Workers',
    timestamp: new Date().toISOString()
  });
});

// ============================================
// Authentication Routes
// ============================================
router.post('/api/auth/register', (request, env) => register(request, env));
router.post('/api/auth/login', (request, env) => login(request, env));

// ============================================
// Student Checklist Routes
// ============================================
router.get('/api/checklist/:year/:month', (request, env) => {
  return getChecklist(request, env, request.params.year, request.params.month);
});

router.put('/api/checklist/:year/:month', (request, env) => {
  return updateChecklist(request, env, request.params.year, request.params.month);
});

// ============================================
// Student Routes
// ============================================
router.get('/api/student/profile', (request, env) => getProfile(request, env));
router.get('/api/student/stats', (request, env) => getStats(request, env));
router.get('/api/student/checklist/:year/:month', (request, env) => {
  return getStudentChecklistData(request, env, request.params.year, request.params.month);
});
router.post('/api/student/checklist', (request, env) => updateStudentChecklistData(request, env));
router.post('/api/student/checklist/daily', (request, env) => saveDailyChecklist(request, env));

// ============================================
// Teacher Routes
// ============================================
router.get('/api/teacher/students', (request, env) => getStudents(request, env));

router.get('/api/teacher/students/:id/checklist/:year/:month', (request, env) => {
  return getStudentChecklist(
    request, 
    env, 
    request.params.id,
    request.params.year,
    request.params.month
  );
});

router.get('/api/teacher/students/:id/checklist/day/:date', (request, env) => {
  return getStudentChecklistDay(
    request, 
    env, 
    request.params.id,
    request.params.date
  );
});

router.get('/api/teacher/students/:id/checklist/week/:year/:week', (request, env) => {
  return getStudentChecklistWeek(
    request, 
    env, 
    request.params.id,
    request.params.year,
    request.params.week
  );
});


// Debug endpoint to check database contents
router.get('/api/debug/checklists/:userId', async (request, env) => {
  try {
    const { getDatabase } = await import('./utils/db.js');
    const { ObjectId } = await import('mongodb');
    
    const db = await getDatabase(env);
    const checklists = await db.collection('checklists')
      .find({ userId: new ObjectId(request.params.userId) })
      .toArray();
    
    return jsonResponse({ checklists });
  } catch (error) {
    return errorResponse('Debug error: ' + error.message, 500);
  }
});

router.post('/api/teacher/students', (request, env) => createStudent(request, env));
router.put('/api/teacher/students/:id', (request, env) => {
  return updateStudent(request, env, request.params.id);
});
router.delete('/api/teacher/students/:id', (request, env) => {
  return deleteStudent(request, env, request.params.id);
});

router.get('/api/teacher/classes', (request, env) => getClasses(request, env));
router.post('/api/teacher/classes', (request, env) => createClass(request, env));
router.delete('/api/teacher/classes/:id', (request, env) => {
  return deleteClass(request, env, request.params.id);
});


// ============================================
// Reset Routes
// ============================================
router.post('/api/reset/students-only', async (request, env) => {
  try {
    const { authenticate } = await import('./utils/auth.js');
    const { getDatabase } = await import('./utils/db.js');
    
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);
    
    // Verify user is a teacher
    const teacher = await db.collection('users').findOne({ _id: new ObjectId(payload.userId) });
    if (!teacher || teacher.role !== 'teacher') {
      return errorResponse('Access denied. Teachers only.', 403);
    }

    const result = await db.collection('users').deleteMany({ role: 'student' });

    return jsonResponse({ 
      message: 'All students deleted successfully',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Reset students error:', error);
    return errorResponse('Failed to reset students: ' + error.message, 500);
  }
});

router.post('/api/reset/checklists-only', async (request, env) => {
  try {
    const { authenticate } = await import('./utils/auth.js');
    const { getDatabase } = await import('./utils/db.js');
    
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);
    
    // Verify user is a teacher
    const teacher = await db.collection('users').findOne({ _id: new ObjectId(payload.userId) });
    if (!teacher || teacher.role !== 'teacher') {
      return errorResponse('Access denied. Teachers only.', 403);
    }

    const result = await db.collection('checklists').deleteMany({});

    return jsonResponse({ 
      message: 'All checklists deleted successfully',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Reset checklists error:', error);
    return errorResponse('Failed to reset checklists: ' + error.message, 500);
  }
});

router.post('/api/reset/checklist/:year/:month', async (request, env) => {
  try {
    const { authenticate } = await import('./utils/auth.js');
    const { getDatabase } = await import('./utils/db.js');
    const { ObjectId } = await import('mongodb');
    
    const payload = await authenticate(request, env);
    if (!payload) {
      return errorResponse('Unauthorized', 401);
    }

    const db = await getDatabase(env);
    const { year, month } = request.params;

    const result = await db.collection('checklists').deleteOne({
      userId: new ObjectId(payload.userId),
      year: parseInt(year),
      month: parseInt(month)
    });

    return jsonResponse({ 
      message: 'Checklist reset successfully',
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Reset error:', error);
    return errorResponse('Failed to reset checklist: ' + error.message, 500);
  }
});

// Catch all 404
router.all('*', () => {
  return errorResponse('Route not found', 404);
});

// ============================================
// Main Worker Handler
// ============================================
export default {
  async fetch(request, env, ctx) {
    try {
      // Validate required environment variables
      if (!env.MONGODB_URI || !env.JWT_SECRET) {
        return errorResponse('Server configuration error: Missing environment variables', 500);
      }

      return await router.handle(request, env, ctx);
    } catch (error) {
      console.error('Worker error:', error);
      return errorResponse('Internal server error: ' + error.message, 500);
    }
  },
};
