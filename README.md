# Chat App (Node.js + Express + Socket.IO + MongoDB)

## Prerequisites
- Node.js 18+
- MongoDB running locally or a MongoDB Atlas URI

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` in project root and set values:
   ```
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/chat_app
   ```
3. Start the server (dev):
   ```bash
   npm run dev
   ```
   Or production:
   ```bash
   npm start
   ```

Open `http://localhost:3000` in your browser.

## Features
- Real-time messaging via Socket.IO
- Message history loaded via REST endpoint `/api/messages`
- MongoDB persistence using Mongoose


