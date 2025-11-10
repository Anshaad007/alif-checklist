const express = require('express');
const router = express.Router();
const { authenticate, isTeacher } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Checklist = require('../models/Checklist');
const Class = require('../models/Class');
const ChecklistTemplate = require('../models/ChecklistTemplate');

// @route   GET /api/teacher/students
// @desc    Get all students (optionally filter by class)
// @access  Private (Teacher)
router.get('/students', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { class: className } = req.query;
        
        const filter = { role: 'student' };
        if (className) {
            filter.class = className;
        }

        const students = await User.find(filter).select('-password');

        // Get total number of active tasks
        const activeTasks = await ChecklistTemplate.find({ status: 'active' });
        const totalTasks = activeTasks.length;

        // Get progress for each student for specified month
        const { month: monthParam, year: yearParam } = req.query;
        const year = yearParam ? parseInt(yearParam) : new Date().getFullYear();
        const month = monthParam ? parseInt(monthParam) - 1 : new Date().getMonth(); // Convert from 1-12 to 0-11

        const studentsWithProgress = await Promise.all(
            students.map(async (student) => {
                const checklist = await Checklist.findOne({
                    userId: student._id,
                    year,
                    month
                });

                // Calculate today's progress
                let dailyChecklistCount = 0;
                if (checklist) {
                    const today = new Date();
                    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                    
                    console.log('\n=== DAILY PROGRESS DEBUG ===');
                    console.log('Student:', student.name);
                    console.log('Today key:', todayKey);
                    console.log('Checklist data type:', checklist.data.constructor.name);
                    console.log('Is Map?', checklist.data instanceof Map);
                    
                    // Handle both Map and Object formats
                    let todayTasks;
                    if (checklist.data instanceof Map) {
                        todayTasks = checklist.data.get(todayKey);
                        console.log('Using Map.get(), result:', todayTasks);
                    } else {
                        // Convert to object if it's a Map-like structure from MongoDB
                        const dataObj = checklist.data instanceof Map ? Object.fromEntries(checklist.data) : checklist.data;
                        console.log('Available keys:', Object.keys(dataObj));
                        todayTasks = dataObj[todayKey];
                        console.log('Using object access, result:', todayTasks);
                    }
                    
                    if (todayTasks) {
                        console.log('Today tasks type:', todayTasks.constructor.name);
                        console.log('Today tasks is Map?', todayTasks instanceof Map);
                        console.log('Today tasks content:', todayTasks);
                        
                        // Only count valid task indices (0 to totalTasks-1)
                        for (let i = 0; i < totalTasks; i++) {
                            // Handle both Map and Object formats for task data
                            // Note: Map keys might be strings, so check both string and number
                            let isCompleted;
                            if (todayTasks instanceof Map) {
                                isCompleted = todayTasks.get(i) ?? todayTasks.get(String(i));
                            } else {
                                isCompleted = todayTasks[i] ?? todayTasks[String(i)];
                            }
                            if (isCompleted === true) {
                                dailyChecklistCount++;
                            }
                        }
                        console.log('Daily count:', dailyChecklistCount);
                    } else {
                        console.log('No tasks found for today');
                    }
                }

                return {
                    id: student._id,
                    name: student.name,
                    email: student.email,
                    class: student.class,
                    monthlyProgress: checklist ? checklist.calculateProgress() : 0,
                    dailyChecklistCount: dailyChecklistCount,
                    totalTasks: totalTasks,
                    lastActive: student.updatedAt
                };
            })
        );

        res.json({ students: studentsWithProgress });
    } catch (error) {
        next(error);
    }
});


// @route   GET /api/teacher/students/:id/checklist/week/:year/:week
// @desc    Get specific student's checklist for a week
// @access  Private (Teacher)
router.get('/students/:id/checklist/week/:year/:week', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { id, year, week } = req.params;
        
        // Validate year and week
        const yearNum = parseInt(year);
        const weekNum = parseInt(week);
        
        if (isNaN(yearNum) || isNaN(weekNum)) {
            return res.status(400).json({ error: 'Invalid year or week parameter' });
        }
        
        if (weekNum < 1 || weekNum > 53) {
            return res.status(400).json({ error: 'Week must be between 1 and 53' });
        }

        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        // Calculate the date range for the week
        const firstDayOfYear = new Date(yearNum, 0, 1);
        const daysOffset = (weekNum - 1) * 7;
        const weekStart = new Date(firstDayOfYear.setDate(firstDayOfYear.getDate() + daysOffset));
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        // Get checklists for the months that overlap with this week
        const startMonth = weekStart.getMonth();
        const endMonth = weekEnd.getMonth();
        const startYear = weekStart.getFullYear();
        const endYear = weekEnd.getFullYear();

        const checklists = await Checklist.find({
            userId: id,
            $or: [
                { year: startYear, month: startMonth },
                { year: endYear, month: endMonth }
            ]
        });

        // Filter days within the week range
        const weekData = {};
        checklists.forEach(checklist => {
            // Handle both Map and Object formats
            const dataObj = checklist.data instanceof Map ? Object.fromEntries(checklist.data) : checklist.data;
            
            for (const [dateKey, dayData] of Object.entries(dataObj)) {
                // Handle both old format (day numbers) and new format (YYYY-MM-DD)
                let checkDate;
                if (dateKey.includes('-')) {
                    // New format: YYYY-MM-DD
                    checkDate = new Date(dateKey);
                } else {
                    // Old format: day number
                    checkDate = new Date(checklist.year, checklist.month, parseInt(dateKey));
                }
                
                if (checkDate >= weekStart && checkDate <= weekEnd) {
                    weekData[dateKey] = dayData;
                }
            }
        });

        res.json({
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                class: student.class
            },
            checklist: Object.keys(weekData).length > 0 ? {
                data: weekData
            } : null
        });
    } catch (error) {
        next(error);
    }
});

// @route   GET /api/teacher/students/:id/checklist/day/:date
// @desc    Get specific student's checklist for a specific day
// @access  Private (Teacher)
router.get('/students/:id/checklist/day/:date', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { id, date } = req.params;

        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        const targetDate = new Date(date);
        const year = targetDate.getFullYear();
        const month = targetDate.getMonth();
        const day = targetDate.getDate();

        const checklist = await Checklist.findOne({
            userId: id,
            year: year,
            month: month
        });

        let dayData = {};
        if (checklist) {
            console.log(`\n=== STUDENT DETAILS DEBUG ===`);
            console.log('Student:', student.name);
            console.log('Requested date:', date);
            
            // Handle both Map and Object formats
            const dataObj = checklist.data instanceof Map ? Object.fromEntries(checklist.data) : checklist.data;
            console.log('Available keys:', Object.keys(dataObj));
            
            // Try new format first (YYYY-MM-DD)
            const dateKey = date; // date is already in YYYY-MM-DD format
            if (dataObj[dateKey]) {
                dayData = { [dateKey]: dataObj[dateKey] };
                console.log('Found data with exact match:', dateKey);
                console.log('Day data:', dayData[dateKey]);
            } 
            // Fallback to old format (day number)
            else if (dataObj[day.toString()]) {
                dayData = { [day]: dataObj[day.toString()] };
                console.log('Found data with day number:', day.toString());
                console.log('Day data:', dayData[day]);
            } else {
                console.log('No data found for date:', dateKey, 'or day:', day.toString());
            }
        } else {
            console.log('No checklist found for student:', student.name);
        }

        res.json({
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                class: student.class
            },
            checklist: Object.keys(dayData).length > 0 ? {
                data: dayData
            } : null
        });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/teacher/students
// @desc    Create a new student account
// @access  Private (Teacher)
router.post('/students', [
    authenticate,
    isTeacher,
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('class').notEmpty().withMessage('Class is required')
], async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, password, class: userClass } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const student = new User({
            name,
            email,
            password,
            role: 'student',
            class: userClass,
            createdBy: req.user._id
        });

        await student.save();

        res.status(201).json({
            message: 'Student created successfully',
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                class: student.class
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   GET /api/teacher/classes
// @desc    Get all classes
// @access  Private (Teacher)
router.get('/classes', authenticate, isTeacher, async (req, res, next) => {
    try {
        const classes = await Class.find().sort({ name: 1 });
        
        // Get student count for each class
        const classesWithCount = await Promise.all(
            classes.map(async (cls) => {
                const count = await User.countDocuments({ role: 'student', class: cls.name });
                return {
                    id: cls._id,
                    name: cls.name,
                    studentCount: count,
                    createdAt: cls.createdAt
                };
            })
        );

        res.json({ classes: classesWithCount });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/teacher/classes
// @desc    Create a new class
// @access  Private (Teacher)
router.post('/classes', [
    authenticate,
    isTeacher,
    body('name').trim().notEmpty().withMessage('Class name is required')
], async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name } = req.body;

        const existingClass = await Class.findOne({ name });
        if (existingClass) {
            return res.status(400).json({ error: 'Class already exists' });
        }

        const newClass = new Class({
            name,
            createdBy: req.user._id
        });

        await newClass.save();

        res.status(201).json({
            message: 'Class created successfully',
            class: {
                id: newClass._id,
                name: newClass.name
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   PUT /api/teacher/students/:id
// @desc    Update a student
// @access  Private (Teacher)
router.put('/students/:id', [
    authenticate,
    isTeacher,
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('class').notEmpty().withMessage('Class is required')
], async (req, res, next) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { id } = req.params;
        const { name, email, password, class: userClass } = req.body;

        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        // Check if email is already taken by another user
        if (email !== student.email) {
            const existingUser = await User.findOne({ email, _id: { $ne: id } });
            if (existingUser) {
                return res.status(400).json({ error: 'Email already in use' });
            }
        }

        // Update student fields
        student.name = name;
        student.email = email;
        student.class = userClass;
        
        // Only update password if provided
        if (password && password.trim() !== '') {
            student.password = password;
        }

        await student.save();

        res.json({
            message: 'Student updated successfully',
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                class: student.class
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   DELETE /api/teacher/students/:id
// @desc    Delete a student
// @access  Private (Teacher)
router.delete('/students/:id', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { id } = req.params;

        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        await User.findByIdAndDelete(id);

        res.json({ message: 'Student deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// @route   DELETE /api/teacher/classes/:id
// @desc    Delete a class
// @access  Private (Teacher)
router.delete('/classes/:id', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { id } = req.params;

        const cls = await Class.findById(id);
        if (!cls) {
            return res.status(404).json({ error: 'Class not found' });
        }

        // Check if there are students in this class
        const studentCount = await User.countDocuments({ role: 'student', class: cls.name });
        if (studentCount > 0) {
            return res.status(400).json({ error: 'Cannot delete class with students' });
        }

        await Class.findByIdAndDelete(id);

        res.json({ message: 'Class deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// @route   GET /api/teacher/students/:id/checklist/:year/:month
// @desc    Get specific student's checklist for a month
// @access  Private (Teacher)
// NOTE: This route is placed at the end to avoid conflicts with more specific routes like /day/:date
router.get('/students/:id/checklist/:year/:month', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { id, year, month } = req.params;
        
        // Validate year and month
        const yearNum = parseInt(year);
        let monthNum = parseInt(month);
        
        if (isNaN(yearNum) || isNaN(monthNum)) {
            return res.status(400).json({ error: 'Invalid year or month parameter' });
        }
        
        // Convert from 1-12 to 0-11 format if needed
        if (monthNum >= 1 && monthNum <= 12) {
            monthNum = monthNum - 1; // Convert to 0-based month
        } else if (monthNum < 0 || monthNum > 11) {
            return res.status(400).json({ error: 'Month must be between 1 and 12' });
        }

        const student = await User.findOne({ _id: id, role: 'student' });
        if (!student) {
            return res.status(404).json({ error: 'Student not found' });
        }

        const checklist = await Checklist.findOne({
            userId: id,
            year: yearNum,
            month: monthNum
        });

        console.log(`\n=== MONTH VIEW DEBUG ===`);
        console.log('Student:', student.name);
        console.log('Year:', yearNum, 'Month:', monthNum);
        console.log('Checklist found:', !!checklist);
        if (checklist) {
            console.log('Available date keys:', Array.from(checklist.data.keys()));
            console.log('Sample data:', Object.fromEntries(Array.from(checklist.data.entries()).slice(0, 3)));
        }

        res.json({
            student: {
                id: student._id,
                name: student.name,
                email: student.email,
                class: student.class
            },
            checklist: checklist ? {
                id: checklist._id,
                year: checklist.year,
                month: checklist.month,
                data: Object.fromEntries(checklist.data),
                progress: checklist.calculateProgress()
            } : null
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
