const express = require('express');
const router = express.Router();
const { authenticate, isStudent } = require('../middleware/auth');
const Checklist = require('../models/Checklist');

// @route   GET /api/checklist/:year/:month
// @desc    Get checklist for a specific month
// @access  Private (Student)
router.get('/:year/:month', authenticate, isStudent, async (req, res, next) => {
    try {
        const { year, month } = req.params;
        
        let checklist = await Checklist.findOne({
            userId: req.user._id,
            year: parseInt(year),
            month: parseInt(month)
        });

        if (!checklist) {
            checklist = new Checklist({
                userId: req.user._id,
                year: parseInt(year),
                month: parseInt(month),
                data: {}
            });
            await checklist.save();
        }

        res.json({
            checklist: {
                id: checklist._id,
                year: checklist.year,
                month: checklist.month,
                data: Object.fromEntries(checklist.data),
                progress: checklist.calculateProgress()
            }
        });
    } catch (error) {
        next(error);
    }
});

// @route   PUT /api/checklist/:year/:month
// @desc    Update checklist for a specific month
// @access  Private (Student)
router.put('/:year/:month', authenticate, isStudent, async (req, res, next) => {
    try {
        const { year, month } = req.params;
        const { data } = req.body;

        let checklist = await Checklist.findOne({
            userId: req.user._id,
            year: parseInt(year),
            month: parseInt(month)
        });

        if (!checklist) {
            checklist = new Checklist({
                userId: req.user._id,
                year: parseInt(year),
                month: parseInt(month),
                data: {}
            });
        }

        // Update data
        checklist.data = new Map(Object.entries(data).map(([day, tasks]) => [
            day,
            new Map(Object.entries(tasks))
        ]));

        await checklist.save();

        res.json({
            message: 'Checklist updated successfully',
            checklist: {
                id: checklist._id,
                year: checklist.year,
                month: checklist.month,
                data: Object.fromEntries(checklist.data),
                progress: checklist.calculateProgress()
            }
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
