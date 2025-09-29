import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Message from './models/Message.js';
import User from './models/User.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
	cors: {
		origin: '*'
	}
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chat_app';
mongoose.connect(mongoUri, {
	serverSelectionTimeoutMS: 5000
}).then(() => {
	console.log('Connected to MongoDB');
}).catch((err) => {
	console.error('MongoDB connection error:', err.message);
});

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

function issueToken(user) {
	return jwt.sign({ sub: user._id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

async function authMiddleware(req, res, next) {
	try {
		const header = req.headers.authorization || '';
		const token = header.startsWith('Bearer ') ? header.slice(7) : null;
		if (!token) return res.status(401).json({ error: 'Unauthorized' });
		const payload = jwt.verify(token, JWT_SECRET);
		req.user = payload;
		next();
	} catch (e) {
		return res.status(401).json({ error: 'Unauthorized' });
	}
}

// Auth endpoints
app.post('/api/auth/signup', async (req, res) => {
	try {
		const { name, email, password } = req.body;
		if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
		const existing = await User.findOne({ email: email.toLowerCase() }).lean();
		if (existing) return res.status(409).json({ error: 'Email already registered' });
		const passwordHash = await bcrypt.hash(password, 10);
		const user = await User.create({ name, email: email.toLowerCase(), passwordHash });
		const token = issueToken(user);
		return res.json({ token, user: { id: String(user._id), name: user.name, email: user.email } });
	} catch (e) {
		console.error('POST /api/auth/signup error', e);
		return res.status(500).json({ error: 'Signup failed' });
	}
});

app.post('/api/auth/login', async (req, res) => {
	try {
		const { email, password } = req.body;
		const user = await User.findOne({ email: email.toLowerCase() });
		if (!user) return res.status(401).json({ error: 'Invalid credentials' });
		const ok = await bcrypt.compare(password, user.passwordHash);
		if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
		const token = issueToken(user);
		return res.json({ token, user: { id: String(user._id), name: user.name, email: user.email } });
	} catch (e) {
		console.error('POST /api/auth/login error', e);
		return res.status(500).json({ error: 'Login failed' });
	}
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Messages API (protected)
app.get('/api/messages', authMiddleware, async (req, res) => {
	try {
		const limit = Math.min(Number(req.query.limit || 50), 200);
		const docs = await Message.find({}).sort({ _id: -1 }).limit(limit).lean();
		docs.reverse();
		return res.json(docs.map((d) => ({
			id: String(d._id),
			username: d.username,
			content: d.content,
			created_at: d.created_at
		})));
	} catch (err) {
		console.error('GET /api/messages error', err);
		return res.status(500).json({ error: 'Failed to load messages' });
	}
});

io.use((socket, next) => {
	try {
		const token = socket.handshake.auth?.token || null;
		if (!token) return next(new Error('Unauthorized'));
		const payload = jwt.verify(token, JWT_SECRET);
		socket.user = payload;
		next();
	} catch (e) {
		next(new Error('Unauthorized'));
	}
});

io.on('connection', (socket) => {
	console.log('Client connected', socket.id);

	socket.on('chat:send', async (payload) => {
		try {
			const username = String(socket.user?.name || 'Anonymous').slice(0, 32);
			const content = String((payload && payload.content) || '').slice(0, 1000).trim();
			if (!content) return;
			const doc = await Message.create({ username, content });
			const message = {
				id: String(doc._id),
				username,
				content,
				created_at: doc.created_at
			};
			io.emit('chat:message', message);
		} catch (err) {
			console.error('chat:send error', err);
		}
	});

	socket.on('disconnect', () => {
		console.log('Client disconnected', socket.id);
	});
});

const PORT = Number(process.env.PORT || 3000);
server.listen(PORT, () => {
	console.log(`Server listening on http://localhost:${PORT}`);
});


