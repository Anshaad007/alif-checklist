/**
 * Teacher routes for Cloudflare Workers
 */

import { getDatabase } from '../utils/db.js';
import { authenticate } from '../utils/auth.js';
import { jsonResponse, errorResponse } from '../utils/response.js';
import { hashPassword } from '../utils/auth.js';
import { ObjectId } from 'mongodb';

/**
 * Get all students (with optional class filter)
 * GET /api/teacher/students
 */
export async function getStudents(request, env) {
  try {
    // Authenticate teacher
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

    // Get filters from query params
    const url = new URL(request.url);
    const classFilter = url.searchParams.get('class');
    const month = url.searchParams.get('month') || new Date().getMonth() + 1;
    const year = url.searchParams.get('year') || new Date().getFullYear();

    const query = { role: 'student' };
    if (classFilter) {
      query.class = classFilter;
    }

    const students = await db.collection('users')
      .find(query)
      .project({ password: 0 })
      .toArray();

    // Calculate daily checklist count for today for each student
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    const studentsWithProgress = await Promise.all(
      students.map(async (student) => {
        const checklist = await db.collection('checklists').findOne({
          userId: student._id,
          year: today.getFullYear(),
          month: today.getMonth(), // 0-based month for MongoDB
        });

        let dailyChecklistCount = 0;
        if (checklist && checklist.days) {
          // Try to find today's data
          let todayData = checklist.days[todayKey];
          
          // Also try day number format for backward compatibility
          if (!todayData) {
            const dayNum = today.getDate();
            todayData = checklist.days[dayNum.toString()];
          }
          
          if (todayData && typeof todayData === 'object') {
            // Count completed tasks for today
            dailyChecklistCount = Object.values(todayData).filter(task => task === true).length;
          }
        }

        return {
          id: student._id.toString(),
          name: student.name,
          email: student.email,
          class: student.class,
          dailyChecklistCount,
          lastActive: student.updatedAt || student.createdAt,
        };
      })
    );

    return jsonResponse({ students: studentsWithProgress });
  } catch (error) {
    console.error('Get students error:', error);
    return errorResponse('Failed to fetch students: ' + error.message, 500);
  }
}

/**
 * Get student's checklist for a specific month
 * GET /api/teacher/students/:id/checklist/:year/:month
 */
export async function getStudentChecklist(request, env, studentId, year, month) {
  try {
    // Authenticate teacher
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

    // Get student's checklist
    const checklist = await db.collection('checklists').findOne({
      userId: new ObjectId(studentId),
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
    console.error('Get student checklist error:', error);
    return errorResponse('Failed to fetch student checklist: ' + error.message, 500);
  }
}

/**
 * Get student's checklist for a specific day
 * GET /api/teacher/students/:id/checklist/day/:date
 */
export async function getStudentChecklistDay(request, env, studentId, date) {
  try {
    // Authenticate teacher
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

    // Verify student exists
    const student = await db.collection('users').findOne({ 
      _id: new ObjectId(studentId), 
      role: 'student' 
    });
    if (!student) {
      return errorResponse('Student not found', 404);
    }

    // Parse the date to get year and month
    const targetDate = new Date(date);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth(); // 0-based month for MongoDB query

    // Get student's checklist for that month
    const checklist = await db.collection('checklists').findOne({
      userId: new ObjectId(studentId),
      year: year,
      month: month,
    });

    let dayData = {};
    if (checklist && checklist.days) {
      // Try to find data for the specific date
      const dateKey = date; // date is already in YYYY-MM-DD format
      if (checklist.days[dateKey]) {
        dayData[dateKey] = checklist.days[dateKey];
      }
      // Also try day number format for backward compatibility
      const dayNum = targetDate.getDate();
      if (!dayData[dateKey] && checklist.days[dayNum.toString()]) {
        dayData[dayNum.toString()] = checklist.days[dayNum.toString()];
      }
    }

    return jsonResponse({
      student: {
        id: student._id.toString(),
        name: student.name,
        email: student.email,
        class: student.class
      },
      checklist: Object.keys(dayData).length > 0 ? {
        data: dayData
      } : null
    });
  } catch (error) {
    console.error('Get student checklist day error:', error);
    return errorResponse('Failed to fetch student checklist day: ' + error.message, 500);
  }
}

/**
 * Get student's checklist for a specific week
 * GET /api/teacher/students/:id/checklist/week/:year/:week
 */
export async function getStudentChecklistWeek(request, env, studentId, year, week) {
  try {
    // Authenticate teacher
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

    // Verify student exists
    const student = await db.collection('users').findOne({ 
      _id: new ObjectId(studentId), 
      role: 'student' 
    });
    if (!student) {
      return errorResponse('Student not found', 404);
    }

    // Calculate week start and end dates
    const weekStart = getDateOfWeek(parseInt(week), parseInt(year));
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    // Get all checklists that might contain data for this week
    const startMonth = weekStart.getMonth();
    const endMonth = weekEnd.getMonth();
    const months = startMonth === endMonth ? [startMonth] : [startMonth, endMonth];

    const checklists = await db.collection('checklists')
      .find({
        userId: new ObjectId(studentId),
        year: parseInt(year),
        month: { $in: months }
      })
      .toArray();

    // Collect data for the week
    let weekData = {};
    checklists.forEach(checklist => {
      if (checklist.days) {
        Object.keys(checklist.days).forEach(dateKey => {
          const date = new Date(dateKey);
          if (date >= weekStart && date <= weekEnd) {
            weekData[dateKey] = checklist.days[dateKey];
          }
        });
      }
    });

    return jsonResponse({
      student: {
        id: student._id.toString(),
        name: student.name,
        email: student.email,
        class: student.class
      },
      checklist: Object.keys(weekData).length > 0 ? {
        data: weekData
      } : null
    });
  } catch (error) {
    console.error('Get student checklist week error:', error);
    return errorResponse('Failed to fetch student checklist week: ' + error.message, 500);
  }
}

// Helper function to get the start date of a week
function getDateOfWeek(week, year) {
  const simple = new Date(year, 0, 1 + (week - 1) * 7);
  const dow = simple.getDay();
  const ISOweekStart = simple;
  if (dow <= 4)
    ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
  else
    ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
  return ISOweekStart;
}


/**
 * Create new student account
 * POST /api/teacher/students
 */
export async function createStudent(request, env) {
  try {
    // Authenticate teacher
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

    const { name, email, password, class: userClass } = await request.json();

    // Validation
    if (!name || !email || !password || !userClass) {
      return errorResponse('All fields are required');
    }

    if (password.length < 6) {
      return errorResponse('Password must be at least 6 characters');
    }

    // Check if email exists
    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return errorResponse('Email already exists');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create student
    const student = {
      name,
      email,
      password: hashedPassword,
      role: 'student',
      class: userClass,
      createdAt: new Date(),
    };

    const result = await db.collection('users').insertOne(student);

    return jsonResponse({
      message: 'Student created successfully',
      student: {
        id: result.insertedId.toString(),
        name: student.name,
        email: student.email,
        role: student.role,
        class: student.class,
      },
    }, 201);
  } catch (error) {
    console.error('Create student error:', error);
    return errorResponse('Failed to create student: ' + error.message, 500);
  }
}

/**
 * Update student
 * PUT /api/teacher/students/:id
 */
export async function updateStudent(request, env, studentId) {
  try {
    // Authenticate teacher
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

    const updateData = await request.json();
    const { name, email, password, class: studentClass } = updateData;

    // Build update object
    const update = { $set: {} };
    if (name) update.$set.name = name;
    if (email) update.$set.email = email;
    if (studentClass) update.$set.class = studentClass;
    if (password) {
      const { hashPassword } = await import('../utils/auth.js');
      update.$set.password = await hashPassword(password);
    }
    update.$set.updatedAt = new Date();

    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(studentId), role: 'student' },
      update
    );

    if (result.matchedCount === 0) {
      return errorResponse('Student not found', 404);
    }

    return jsonResponse({ message: 'Student updated successfully' });
  } catch (error) {
    console.error('Update student error:', error);
    return errorResponse('Failed to update student: ' + error.message, 500);
  }
}

/**
 * Delete student
 * DELETE /api/teacher/students/:id
 */
export async function deleteStudent(request, env, studentId) {
  try {
    // Authenticate teacher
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

    // Delete student and their checklists
    const studentResult = await db.collection('users').deleteOne({
      _id: new ObjectId(studentId),
      role: 'student'
    });

    if (studentResult.deletedCount === 0) {
      return errorResponse('Student not found', 404);
    }

    // Also delete their checklists
    await db.collection('checklists').deleteMany({
      userId: new ObjectId(studentId)
    });

    return jsonResponse({ message: 'Student deleted successfully' });
  } catch (error) {
    console.error('Delete student error:', error);
    return errorResponse('Failed to delete student: ' + error.message, 500);
  }
}

/**
 * Get all classes
 * GET /api/teacher/classes
 */
export async function getClasses(request, env) {
  try {
    // Authenticate teacher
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

    const classes = await db.collection('classes').find({}).toArray();

    return jsonResponse({ classes });
  } catch (error) {
    console.error('Get classes error:', error);
    return errorResponse('Failed to fetch classes: ' + error.message, 500);
  }
}

/**
 * Create new class
 * POST /api/teacher/classes
 */
export async function createClass(request, env) {
  try {
    // Authenticate teacher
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

    const { name } = await request.json();

    if (!name) {
      return errorResponse('Class name is required');
    }

    // Check if class exists
    const existingClass = await db.collection('classes').findOne({ name });
    if (existingClass) {
      return errorResponse('Class already exists');
    }

    const newClass = {
      name,
      createdAt: new Date(),
    };

    const result = await db.collection('classes').insertOne(newClass);

    return jsonResponse({
      message: 'Class created successfully',
      class: {
        id: result.insertedId.toString(),
        name: newClass.name,
      },
    }, 201);
  } catch (error) {
    console.error('Create class error:', error);
    return errorResponse('Failed to create class: ' + error.message, 500);
  }
}

/**
 * Delete class
 * DELETE /api/teacher/classes/:id
 */
export async function deleteClass(request, env, classId) {
  try {
    // Authenticate teacher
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

    const result = await db.collection('classes').deleteOne({ _id: new ObjectId(classId) });

    if (result.deletedCount === 0) {
      return errorResponse('Class not found', 404);
    }

    return jsonResponse({ message: 'Class deleted successfully' });
  } catch (error) {
    console.error('Delete class error:', error);
    return errorResponse('Failed to delete class: ' + error.message, 500);
  }
}
