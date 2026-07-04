import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";
import { encryptMessage, decryptMessage } from "../lib/crypto";
import { playNotificationSound } from "../lib/sounds";

// Helper to decrypt a single message if it is an encrypted text message
const decryptSingleMessage = async (msg, myId) => {
  if (msg.messageType === "text" || !msg.messageType) {
    if (msg.cipherText && msg.nonce) {
      const partnerId = msg.senderId === myId ? msg.receiverId : msg.senderId;
      const decryptedText = await decryptMessage(msg.cipherText, msg.nonce, myId, partnerId);
      return { ...msg, text: decryptedText };
    }
  }
  return msg;
};

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,
  unreadCounts: {}, // Map of { [userId]: count }
  chatThemes: JSON.parse(localStorage.getItem("chat-themes") || "{}"),


  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
      // Fetch unread counts immediately on loading users
      get().fetchUnreadCounts();
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  fetchUnreadCounts: async () => {
    try {
      const res = await axiosInstance.get("/messages/unread");
      set({ unreadCounts: res.data || {} });
    } catch (error) {
      console.error("fetchUnreadCounts error:", error);
    }
  },

  markAsRead: async (userId) => {
    try {
      await axiosInstance.post(`/messages/read/${userId}`);
      set((state) => {
        const newCounts = { ...state.unreadCounts };
        delete newCounts[userId];
        return { unreadCounts: newCounts };
      });
    } catch (error) {
      console.error("markAsRead error:", error);
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      const myId = useAuthStore.getState().authUser?._id;

      // Decrypt all messages in parallel
      const decrypted = await Promise.all(
        res.data.map((msg) => decryptSingleMessage(msg, myId))
      );

      set({ messages: decrypted });

      // Mark messages from this user as read
      get().markAsRead(userId);
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },

  sendMessage: async (messageData) => {
    const { selectedUser, messages } = get();
    const myId = useAuthStore.getState().authUser?._id;
    try {
      let finalData = { ...messageData };

      // E2EE: Encrypt text if sending a text message
      const isTextMsg = !messageData.messageType || messageData.messageType === "text";
      if (messageData.text && isTextMsg && myId && selectedUser) {
        const encrypted = await encryptMessage(messageData.text, myId, selectedUser._id);
        if (encrypted.cipherText) {
          finalData = {
            ...messageData,
            cipherText: encrypted.cipherText,
            nonce: encrypted.nonce,
            text: "[Encrypted Message]", // dummy fallback text for safety
          };
        }
      }

      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, finalData);
      
      const decrypted = await decryptSingleMessage(res.data, myId);
      set({ messages: [...messages, decrypted] });
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  editMessage: async (messageId, newText) => {
    const { selectedUser, messages } = get();
    const myId = useAuthStore.getState().authUser?._id;
    try {
      let payload = { text: newText };
      if (myId && selectedUser) {
        const encrypted = await encryptMessage(newText, myId, selectedUser._id);
        if (encrypted.cipherText) {
          payload = {
            text: "[Encrypted Message]",
            cipherText: encrypted.cipherText,
            nonce: encrypted.nonce,
          };
        }
      }

      const res = await axiosInstance.put(`/messages/edit/${messageId}`, payload);
      const decrypted = await decryptSingleMessage(res.data, myId);
      set({
        messages: messages.map((msg) => (msg._id === messageId ? decrypted : msg)),
      });
      toast.success("Message edited");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to edit message");
    }
  },

  deleteMessage: async (messageId, type) => {
    const { messages } = get();
    try {
      await axiosInstance.delete(`/messages/delete/${messageId}`, { data: { type } });
      set({
        messages: messages.filter((msg) => msg._id !== messageId),
      });
      toast.success(type === "unsend" ? "Message unsent" : "Message deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete message");
    }
  },

  forwardMessage: async (targetUserId, messageData) => {
    const myId = useAuthStore.getState().authUser?._id;
    try {
      let finalData = { ...messageData };
      const isTextMsg = !messageData.messageType || messageData.messageType === "text";
      if (messageData.text && isTextMsg && myId) {
        const encrypted = await encryptMessage(messageData.text, myId, targetUserId);
        if (encrypted.cipherText) {
          finalData = {
            ...messageData,
            cipherText: encrypted.cipherText,
            nonce: encrypted.nonce,
            text: "[Encrypted Message]",
          };
        }
      }
      const res = await axiosInstance.post(`/messages/send/${targetUserId}`, finalData);
      
      // If we are currently chatting with this user, append the new message to state
      const { selectedUser, messages } = get();
      if (selectedUser && selectedUser._id === targetUserId) {
        const decrypted = await decryptSingleMessage(res.data, myId);
        set({ messages: [...messages, decrypted] });
      }
    } catch (error) {
      console.error("Failed to forward message:", error);
      throw error;
    }
  },


  subscribeToMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    socket.on("newMessage", async (newMessage) => {
      const { selectedUser } = get();
      const myId = useAuthStore.getState().authUser?._id;
      const decrypted = await decryptSingleMessage(newMessage, myId);

      const isCurrentConversation = selectedUser && (
        newMessage.senderId === selectedUser._id ||
        newMessage.receiverId === selectedUser._id
      );

      if (isCurrentConversation) {
        set({
          messages: [...get().messages, decrypted],
        });
        if (newMessage.senderId === selectedUser._id) {
          get().markAsRead(newMessage.senderId);
        }
      } else {
        // Not looking at this chat: increment local unread count map and beep (only if from someone else)
        if (newMessage.senderId !== myId) {
          set((state) => {
            const currentCount = state.unreadCounts[newMessage.senderId] || 0;
            return {
              unreadCounts: {
                ...state.unreadCounts,
                [newMessage.senderId]: currentCount + 1,
              },
            };
          });
          playNotificationSound();
        }
      }
    });

    socket.on("message:seen", ({ byUser }) => {
      const myId = useAuthStore.getState().authUser?._id;
      set((state) => ({
        messages: state.messages.map((m) =>
          m.senderId === myId && m.receiverId === byUser ? { ...m, isRead: true } : m
        ),
      }));
    });

    socket.on("messageDeleted", ({ messageId }) => {
      set((state) => ({
        messages: state.messages.filter((m) => m._id !== messageId),
      }));
    });

    socket.on("messageEdited", async (editedMsg) => {
      const myId = useAuthStore.getState().authUser?._id;
      const decrypted = await decryptSingleMessage(editedMsg, myId);
      set((state) => ({
        messages: state.messages.map((m) => (m._id === editedMsg._id ? decrypted : m)),
      }));
    });
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    if (socket) {
      socket.off("newMessage");
      socket.off("message:seen");
      socket.off("messageDeleted");
      socket.off("messageEdited");
    }
  },



  setSelectedUser: (selectedUser) => set({ selectedUser }),

  setChatTheme: (userId, theme) => {
    const updated = { ...get().chatThemes, [userId]: theme };
    localStorage.setItem("chat-themes", JSON.stringify(updated));
    set({ chatThemes: updated });
  },
}));


