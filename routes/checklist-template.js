const express = require('express');
const router = express.Router();
const { authenticate, isTeacher } = require('../middleware/auth');
const ChecklistTemplate = require('../models/ChecklistTemplate');

// @route   GET /api/checklist-template
// @desc    Get all checklist templates
// @access  Public (for students to see tasks)
router.get('/', async (req, res, next) => {
    try {
        const tasks = await ChecklistTemplate.getActiveTasks();
        res.json({ tasks });
    } catch (error) {
        next(error);
    }
});

// @route   GET /api/checklist-template/all
// @desc    Get all checklist templates (including inactive)
// @access  Private (Teacher)
router.get('/all', authenticate, isTeacher, async (req, res, next) => {
    try {
        const tasks = await ChecklistTemplate.getAllTasks();
        res.json({ tasks });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/checklist-template
// @desc    Create new checklist template
// @access  Private (Teacher)
router.post('/', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { description, order, status = 'active' } = req.body;

        // Check if order already exists
        const existingTask = await ChecklistTemplate.findOne({ order });
        if (existingTask) {
            return res.status(400).json({ error: 'Task with this order already exists' });
        }

        const task = new ChecklistTemplate({
            description,
            order,
            status,
            createdBy: req.user._id
        });

        await task.save();

        res.status(201).json({
            message: 'Task created successfully',
            task
        });
    } catch (error) {
        next(error);
    }
});

// @route   PUT /api/checklist-template/:id
// @desc    Update checklist template
// @access  Private (Teacher)
router.put('/:id', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { description, order, status } = req.body;
        const taskId = req.params.id;

        // Check if new order conflicts with existing tasks (excluding current task)
        if (order) {
            const existingTask = await ChecklistTemplate.findOne({ 
                order, 
                _id: { $ne: taskId } 
            });
            if (existingTask) {
                return res.status(400).json({ error: 'Task with this order already exists' });
            }
        }

        const task = await ChecklistTemplate.findByIdAndUpdate(
            taskId,
            { description, order, status },
            { new: true, runValidators: true }
        );

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json({
            message: 'Task updated successfully',
            task
        });
    } catch (error) {
        next(error);
    }
});

// @route   DELETE /api/checklist-template/:id
// @desc    Delete checklist template
// @access  Private (Teacher)
router.delete('/:id', authenticate, isTeacher, async (req, res, next) => {
    try {
        const task = await ChecklistTemplate.findByIdAndDelete(req.params.id);

        if (!task) {
            return res.status(404).json({ error: 'Task not found' });
        }

        res.json({ message: 'Task deleted successfully' });
    } catch (error) {
        next(error);
    }
});

// @route   POST /api/checklist-template/reorder
// @desc    Reorder checklist templates
// @access  Private (Teacher)
router.post('/reorder', authenticate, isTeacher, async (req, res, next) => {
    try {
        const { tasks } = req.body; // Array of { id, order }

        // Update all tasks with new orders
        const updatePromises = tasks.map(({ id, order }) =>
            ChecklistTemplate.findByIdAndUpdate(id, { order }, { new: true })
        );

        await Promise.all(updatePromises);

        res.json({ message: 'Tasks reordered successfully' });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
