const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const Checklist = require('../models/Checklist');

// Middleware to check if user is a student
const isStudent = (req, res, next) => {
    if (req.user.role !== 'student') {
        return res.status(403).json({ error: 'Access denied. Students only.' });
    }
    next();
};

// @route   GET /api/student/checklist/:year/:month
// @desc    Get student's own checklist for a specific month
// @access  Private (Student)
router.get('/checklist/:year/:month', authenticate, isStudent, async (req, res, next) => {
    try {
        const { year, month } = req.params;
        const userId = req.user._id;

        const checklist = await Checklist.findOne({
            userId: userId,
            year: parseInt(year),
            month: parseInt(month)
        });

        res.json({
            checklist: checklist ? {
                id: checklist._id,
                year: checklist.year,
                month: checklist.month,
                data: Object.fromEntries(checklist.data),
                days: Object.fromEntries(checklist.data), // Add days field for compatibility
                progress: checklist.calculateProgress()
            } : null
        });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/student/checklist
// @desc    Save/Update student's checklist
// @access  Private (Student)
router.post('/checklist', authenticate, isStudent, async (req, res, next) => {
    try {
        const { year, month, data } = req.body;
        const userId = req.user._id;

        if (year === undefined || month === undefined || !data) {
            return res.status(400).json({ error: 'Year, month, and data are required' });
        }

        // Convert data object to Map for MongoDB
        const dataMap = new Map();
        Object.keys(data).forEach(day => {
            if (data[day] && typeof data[day] === 'object') {
                dataMap.set(day, data[day]);
            }
        });

        // Find existing checklist or create new one
        let checklist = await Checklist.findOne({
            userId: userId,
            year: parseInt(year),
            month: parseInt(month)
        });

        if (checklist) {
            // Update existing checklist
            checklist.data = dataMap;
            checklist.lastUpdated = new Date();
        } else {
            // Create new checklist
            checklist = new Checklist({
                userId: userId,
                year: parseInt(year),
                month: parseInt(month),
                data: dataMap
            });
        }

        await checklist.save();

        res.json({
            message: 'Checklist saved successfully',
            checklist: {
                id: checklist._id,
                year: checklist.year,
                month: checklist.month,
                progress: checklist.calculateProgress()
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
