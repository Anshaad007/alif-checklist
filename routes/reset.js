const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { authenticate } = require('../middleware/auth');
const User = require('../models/User');
const Checklist = require('../models/Checklist');

// Middleware to check if user is a teacher
const isTeacher = (req, res, next) => {
    if (req.user.role !== 'teacher') {
        return res.status(403).json({ error: 'Access denied. Teachers only.' });
    }
    next();
};

// @route   POST /api/reset/all-data
// @desc    Reset all data (students, checklists) - DANGER ZONE
// @access  Private (Teacher only)
router.post('/all-data', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { confirmPassword } = req.body;
        
        // Verify teacher password for security
        const teacher = await User.findById(req.user.id);
        const isMatch = await teacher.comparePassword(confirmPassword);
        
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid password. Reset cancelled.' });
        }
        
        // Delete all students
        const deletedStudents = await User.deleteMany({ role: 'student' });
        
        // Delete all checklists
        const deletedChecklists = await Checklist.deleteMany({});
        
        res.json({
            success: true,
            message: 'All data has been reset successfully',
            deleted: {
                students: deletedStudents.deletedCount,
                checklists: deletedChecklists.deletedCount
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/reset/students-only
// @desc    Delete all students but keep their checklist data
// @access  Private (Teacher only)
router.post('/students-only', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { confirmPassword } = req.body;
        
        // Verify teacher password
        const teacher = await User.findById(req.user.id);
        const isMatch = await teacher.comparePassword(confirmPassword);
        
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid password. Reset cancelled.' });
        }
        
        // Delete all students
        const deletedStudents = await User.deleteMany({ role: 'student' });
        
        res.json({
            success: true,
            message: 'All students have been deleted',
            deleted: {
                students: deletedStudents.deletedCount
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/reset/checklists-only
// @desc    Delete all checklist data but keep students
// @access  Private (Teacher only)
router.post('/checklists-only', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { confirmPassword } = req.body;
        
        // Verify teacher password
        const teacher = await User.findById(req.user.id);
        const isMatch = await teacher.comparePassword(confirmPassword);
        
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid password. Reset cancelled.' });
        }
        
        // Delete all checklists
        const deletedChecklists = await Checklist.deleteMany({});
        
        res.json({
            success: true,
            message: 'All checklist data has been deleted',
            deleted: {
                checklists: deletedChecklists.deletedCount
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/reset/database
// @desc    Drop the entire MongoDB database (DANGER ZONE)
// @access  Private (Teacher only)
router.post('/database', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { confirmPassword } = req.body;

        // Verify teacher password
        const teacher = await User.findById(req.user.id);
        const isMatch = await teacher.comparePassword(confirmPassword);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid password. Reset cancelled.' });
        }

        // Drop the entire database
        await mongoose.connection.dropDatabase();

        res.json({
            success: true,
            message: 'Entire MongoDB database has been dropped. All collections were removed.',
            deleted: {
                database: true
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
