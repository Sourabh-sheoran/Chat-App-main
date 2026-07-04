import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";
import { io } from "socket.io-client";

// Lazy getter to avoid circular dep at module init time
const getConnectionStore = () => import("./useConnectionStore.js").then((m) => m.useConnectionStore.getState());
const getCallStore = () => import("./useCallStore.js").then((m) => m.useCallStore.getState());
const getChatStore = () => import("./useChatStore.js").then((m) => m.useChatStore.getState());

const BASE_URL = import.meta.env.VITE_SERVER_URL || (import.meta.env.MODE === "development" ? "http://localhost:5001" : "/");

export const useAuthStore = create((set, get) => ({
  authUser: null,
  isSigningUp: false,
  isLoggingIn: false,
  isUpdatingProfile: false,
  isCheckingAuth: true,
  onlineUsers: [],
  socket: null,

  checkAuth: async () => {
    try {
      const res = await axiosInstance.get("/auth/check");
      set({ authUser: res.data });
      get().connectSocket();
      get().checkE2EEKeys(res.data);
    } catch (error) {
      console.log("Error in checkAuth:", error);
      set({ authUser: null });
    } finally {
      set({ isCheckingAuth: false });
    }
  },

  signup: async (data) => {
    set({ isSigningUp: true });
    try {
      const res = await axiosInstance.post("/auth/signup", data);
      set({ authUser: res.data });
      toast.success("Account created successfully");
      get().connectSocket();
      get().checkE2EEKeys(res.data);
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isSigningUp: false });
    }
  },

  login: async (data) => {
    set({ isLoggingIn: true });
    try {
      const res = await axiosInstance.post("/auth/login", data);
      set({ authUser: res.data });
      toast.success("Logged in successfully");
      get().connectSocket();
      get().checkE2EEKeys(res.data);
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isLoggingIn: false });
    }
  },

  logout: async () => {
    try {
      await axiosInstance.post("/auth/logout");
      set({ authUser: null });
      toast.success("Logged out successfully");
      get().disconnectSocket();
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  updateProfile: async (data) => {
    set({ isUpdatingProfile: true });
    try {
      const res = await axiosInstance.put("/auth/update-profile", data);
      set({ authUser: res.data });
      toast.success("Profile updated successfully");
    } catch (error) {
      console.log("error in update profile:", error);
      toast.error(error.response.data.message);
      throw error;
    } finally {
      set({ isUpdatingProfile: false });
    }
  },


  checkE2EEKeys: async (user) => {
    if (!user) return;
    try {
      const { getPrivateKey } = await import("../lib/indexedDB.js");
      const localKey = await getPrivateKey(user._id);
      if (!localKey || !user.publicKey) {
        console.log("Generating E2EE keys...");
        const { generateAndRegisterKeys } = await import("../lib/crypto.js");
        const pubKey = await generateAndRegisterKeys(user._id);
        set({ authUser: { ...user, publicKey: pubKey } });
      }
    } catch (err) {
      console.error("checkE2EEKeys error:", err);
    }
  },


  connectSocket: () => {
    const { authUser } = get();
    if (!authUser || get().socket?.connected) return;

    const socket = io(BASE_URL, {
      query: {
        userId: authUser._id,
      },
    });
    socket.connect();
    set({ socket: socket });

    socket.on("getOnlineUsers", (userIds) => {
      set({ onlineUsers: userIds });
    });

    // Connection system socket events
    socket.on("connectionRequest", (data) => {
      getConnectionStore().then((cs) => cs.onConnectionRequest(data));
    });

    socket.on("connectionAccepted", () => {
      getConnectionStore().then((cs) => cs.onConnectionAccepted());
    });

    // WebRTC Calling socket events
    socket.on("call:initiated", async ({ callLogId }) => {
      const callStore = await getCallStore();
      callStore.setState({ callLogId });
    });

    socket.on("call:offer", async ({ from, offer, callType, callLogId }) => {
      console.log(`[SOCKET FRONTEND] call:offer received. From user ID: ${from}, Type: ${callType}, Log ID: ${callLogId}`);
      const chatStore = await getChatStore();
      const callerUser = chatStore.users.find((u) => u._id === from) || {
        _id: from,
        fullName: "Connected User",
        profilePic: "/avatar.png",
      };
      console.log(`[SOCKET FRONTEND] Caller user resolved:`, callerUser);
      const callStore = await getCallStore();
      console.log(`[SOCKET FRONTEND] Dispatching handleIncomingOffer to callStore...`);
      callStore.handleIncomingOffer({ fromUser: callerUser, offer, callType, callLogId });
    });



    socket.on("call:answer", async ({ answer }) => {
      const callStore = await getCallStore();
      callStore.handleCallAnswered(answer);
    });

    socket.on("call:ice-candidate", async ({ candidate }) => {
      const callStore = await getCallStore();
      callStore.handleIceCandidate(candidate);
    });

    socket.on("call:reject", async () => {
      const callStore = await getCallStore();
      callStore.handleCallRejected();
    });

    socket.on("call:end", async () => {
      const callStore = await getCallStore();
      callStore.handleCallEnded();
    });

    socket.on("call:camera-toggle", async ({ cameraOn }) => {
      const callStore = await getCallStore();
      callStore.setState({ remoteCameraOn: cameraOn });
    });

    socket.on("call:error", async ({ message }) => {
      toast.error(message || "Calling error");
      const callStore = await getCallStore();
      callStore.resetCallState();
    });

    socket.on("call:unavailable", async () => {
      const callStore = await getCallStore();
      callStore.handleCallUnavailable();
    });


  },

  disconnectSocket: () => {
    if (get().socket?.connected) get().socket.disconnect();
  },
}));
