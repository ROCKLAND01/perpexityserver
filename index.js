import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import connectDB from './config/db.js';
connectDB();

const app = express();
const PORT = process.env.PORT || 3001;

import { handleChat } from './controllers/chatController.js';

app.use(cors());
app.use(express.json());

app.post('/api/chat', handleChat);

import { getChats, getChat, saveChat, deleteChat } from './controllers/historyController.js';

app.get('/api/chats/:userId', getChats);
app.get('/api/chats/:userId/:chatId', getChat);
app.post('/api/chats/save', saveChat);
app.delete('/api/chats/:userId/:chatId', deleteChat);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
