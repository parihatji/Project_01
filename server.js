const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const USERS_FILE = path.join(__dirname, 'users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'change_me_in_production';
const PORT = process.env.PORT || 3000;

function loadUsers() {
	try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8') || '[]'); }
	catch (e) { return []; }
}
function saveUsers(users) {
	fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

const app = express();
app.use(cors()); // tighten origin in production
app.use(express.json());
app.use('/static', express.static(path.join(__dirname, 'public')));

// Create HTTP server and attach socket.io for push updates
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true } });

// SSE clients
let sseClients = [];

function sendSSEEvent(event, data) {
	const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
	sseClients.forEach(res => {
		try { res.write(payload); } catch (e) {}
	});
}

// Helper to broadcast to both SSE and socket.io
function broadcast(updateEvent, data) {
	try { io.emit(updateEvent, data); } catch (e) {}
	try { sendSSEEvent(updateEvent, data); } catch (e) {}
}

io.on('connection', socket => {
	console.log('socket connected', socket.id);
	socket.on('disconnect', () => console.log('socket disconnected', socket.id));
});

// Register
app.post('/api/auth/register', async (req, res) => {
	const { name, email, phone, password, userType } = req.body;
	if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

	const users = loadUsers();
	if (users.find(u => u.email === email)) return res.status(409).json({ message: 'Email already registered' });

	const hashed = await bcrypt.hash(password, 10);
	const user = { id: Date.now().toString(), name, email, phone, password: hashed, userType, createdAt: new Date().toISOString() };
	users.push(user);
	saveUsers(users);

	const token = jwt.sign({ id: user.id, email: user.email, userType: user.userType }, JWT_SECRET, { expiresIn: '7d' });
	// broadcast new user registration (non-sensitive)
	broadcast('user:registered', { id: user.id, email: user.email, userType: user.userType, createdAt: user.createdAt });

	res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name, userType: user.userType } });
});

// Login
app.post('/api/auth/login', async (req, res) => {
	const { email, password } = req.body;
	if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

	const users = loadUsers();
	const user = users.find(u => u.email === email);
	if (!user) return res.status(401).json({ message: 'Invalid credentials' });

	const ok = await bcrypt.compare(password, user.password);
	if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

	const token = jwt.sign({ id: user.id, email: user.email, userType: user.userType }, JWT_SECRET, { expiresIn: '7d' });
	// broadcast login event (non-sensitive)
	broadcast('user:login', { id: user.id, email: user.email, userType: user.userType, at: new Date().toISOString() });

	res.json({ token, user: { id: user.id, email: user.email, name: user.name, userType: user.userType } });
});

// Basic health
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Auth middleware (JWT in Authorization: Bearer <token>)
function requireAuth(req, res, next) {
	const auth = req.headers.authorization || '';
	const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
	if (!token) return res.status(401).json({ message: 'Missing token' });
	try {
		const payload = jwt.verify(token, JWT_SECRET);
		req.user = payload;
		return next();
	} catch (err) {
		return res.status(401).json({ message: 'Invalid token' });
	}
}

// Get current user (protected)
app.get('/api/users/me', requireAuth, (req, res) => {
	const users = loadUsers();
	const user = users.find(u => u.id === req.user.id);
	if (!user) return res.status(404).json({ message: 'User not found' });
	const out = { id: user.id, email: user.email, name: user.name, phone: user.phone, userType: user.userType };
	res.json({ user: out });
});

// Update current user profile (protected)
app.put('/api/users/me', requireAuth, (req, res) => {
	const users = loadUsers();
	const user = users.find(u => u.id === req.user.id);
	if (!user) return res.status(404).json({ message: 'User not found' });

	const { name, phone, email, userType } = req.body || {};

	// If email changed, ensure uniqueness
	if (email && email !== user.email) {
		if (users.find(u => u.email === email && u.id !== user.id)) return res.status(409).json({ message: 'Email already in use' });
		user.email = email;
	}
	if (name) user.name = name;
	if (phone) user.phone = phone;
	if (userType) user.userType = userType;

	saveUsers(users);

	// broadcast profile update (non-sensitive)
	broadcast('user:updated', { id: user.id, email: user.email, name: user.name, userType: user.userType });

	const out = { id: user.id, email: user.email, name: user.name, phone: user.phone, userType: user.userType };
	res.json({ user: out });
});

// SSE endpoint for EventSource clients
app.get('/api/stream', (req, res) => {
	res.setHeader('Content-Type', 'text/event-stream');
	res.setHeader('Cache-Control', 'no-cache');
	res.setHeader('Connection', 'keep-alive');
	res.flushHeaders && res.flushHeaders();

	// send initial comment to establish stream
	res.write(': connected\n\n');

	sseClients.push(res);
	req.on('close', () => { sseClients = sseClients.filter(r => r !== res); });
});

// Simple test endpoint to push a message to all clients (useful for manual testing)
app.post('/api/push', (req, res) => {
	const payload = req.body || { message: 'manual push' };
	broadcast('server:push', payload);
	res.json({ ok: true });
});

server.listen(PORT, () => console.log(`Auth server running on http://localhost:${PORT}`));
