const mongoose = require('mongoose');

const checklistTemplateSchema = new mongoose.Schema({
    description: {
        type: String,
        required: true,
        trim: true
    },
    order: {
        type: Number,
        required: true,
        min: 1
    },
    status: {
        type: String,
        enum: ['active', 'inactive'],
        default: 'active'
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true
});

// Create index for efficient ordering
checklistTemplateSchema.index({ order: 1, status: 1 });

// Static method to get active tasks ordered by order field
checklistTemplateSchema.statics.getActiveTasks = function() {
    return this.find({ status: 'active' }).sort({ order: 1 });
};

// Static method to get all tasks ordered by order field
checklistTemplateSchema.statics.getAllTasks = function() {
    return this.find({}).sort({ order: 1 });
};

module.exports = mongoose.model('ChecklistTemplate', checklistTemplateSchema);
