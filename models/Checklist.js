const mongoose = require('mongoose');

const checklistSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    year: {
        type: Number,
        required: true
    },
    month: {
        type: Number,
        required: true,
        min: 0,
        max: 11
    },
    data: {
        type: Map,
        of: {
            type: Map,
            of: Boolean
        },
        default: {}
    }
}, {
    timestamps: true
});

// Create compound index for efficient queries
checklistSchema.index({ userId: 1, year: 1, month: 1 }, { unique: true });

// Method to calculate monthly progress
checklistSchema.methods.calculateProgress = function() {
    let totalTasks = 0;
    let completedTasks = 0;

    for (const [day, tasks] of this.data.entries()) {
        for (const [taskId, isCompleted] of tasks.entries()) {
            totalTasks++;
            if (isCompleted) completedTasks++;
        }
    }

    return totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);
};

module.exports = mongoose.model('Checklist', checklistSchema);
