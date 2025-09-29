import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
	username: { type: String, required: true, maxlength: 32 },
	content: { type: String, required: true, maxlength: 1000 }
}, { timestamps: { createdAt: 'created_at', updatedAt: false } });

const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);

export default Message;


