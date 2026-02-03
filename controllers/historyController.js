import Chat from '../models/Chat.js';

export const getChats = async (req, res) => {
  const { userId } = req.params;
  try {
    const chats = await Chat.find({ userId }).sort({ updatedAt: -1 });
    
    const summary = chats.map(chat => ({
      id: chat._id,
      title: chat.title,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt,
      firstMessage: chat.messages?.[0]?.content || ""
    }));

    res.json(summary);
  } catch (error) {
    console.error(`[getChats] Error for user ${userId}:`, error);
    res.status(500).json({ error: 'Failed to fetch chats' });
  }
};

export const getChat = async (req, res) => {
  const { userId, chatId } = req.params;
  try {
    const chat = await Chat.findOne({ _id: chatId, userId });

    if (!chat) {
      console.warn(`[getChat] Chat ${chatId} not found for user ${userId}`);
      return res.status(404).json({ error: 'Chat not found' });
    }

    res.json({
      id: chat._id,
      title: chat.title,
      messages: chat.messages,
      createdAt: chat.createdAt,
      updatedAt: chat.updatedAt
    });
  } catch (error) {
    console.error(`[getChat] Error fetching chat ${chatId}:`, error);
    res.status(500).json({ error: 'Failed to fetch chat' });
  }
};

export const saveChat = async (req, res) => {
  const { userId, chatId, messages, title } = req.body;
  
  if (!userId) {
    console.error("[saveChat] Missing userId");
    return res.status(400).json({ error: 'UserId required' });
  }

  try {
    let chat;
    // Check if chatId is valid before trying to find by it
    if (chatId && chatId !== 'null' && chatId !== 'undefined' && chatId !== '') {
      try {
        chat = await Chat.findOneAndUpdate(
          { _id: chatId, userId },
          { messages, updatedAt: new Date() },
          { new: true }
        );
      } catch (err) {
        console.warn(`[saveChat] Error finding/updating chat ${chatId}, will try to create.`, err.message);
      }
    }

    if (!chat) {
      chat = await Chat.create({
        userId,
        title: title || messages?.[0]?.content?.slice(0, 50) || "New Conversation",
        messages: messages || []
      });
    } else if (title) {
        chat.title = title;
        await chat.save();
    }

    res.json({ success: true, chatId: chat._id });
  } catch (error) {
    console.error("[saveChat] Critical Error:", error);
    res.status(500).json({ error: 'Failed to save chat', details: error.message });
  }
};



export const deleteChat = async (req, res) => {
  const { userId, chatId } = req.params;
  try {
    await Chat.deleteOne({ _id: chatId, userId });
    res.json({ success: true });
  } catch (error) {
    console.error("Error deleting chat:", error);
    res.status(500).json({ error: 'Failed to delete chat' });
  }
};
