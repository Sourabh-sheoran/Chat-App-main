import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";

// Lazy getter to break circular dependency at module init time
const getChatStore = () => import("./useChatStore.js").then((m) => m.useChatStore.getState());

export const useConnectionStore = create((set, get) => ({
  pendingRequests: [],     // incoming requests
  sentRequests: [],        // outgoing pending requests
  searchResults: [],
  suggestions: [],         // suggested users to add
  isSearching: false,
  isFetchingSuggestions: false,
  pendingCount: 0,
  searchQuery: "",          // tracks current query for the modal

  // Fetch incoming pending requests
  fetchPending: async () => {
    try {
      const res = await axiosInstance.get("/connections/pending");
      set({ pendingRequests: res.data, pendingCount: res.data.length });
    } catch (error) {
      console.error("fetchPending error:", error);
    }
  },

  // Fetch outgoing pending requests
  fetchSent: async () => {
    try {
      const res = await axiosInstance.get("/connections/sent");
      set({ sentRequests: res.data });
    } catch (error) {
      console.error("fetchSent error:", error);
    }
  },

  // Fetch suggested users
  fetchSuggestions: async () => {
    set({ isFetchingSuggestions: true });
    try {
      const res = await axiosInstance.get("/connections/suggestions");
      set({ suggestions: res.data });
    } catch (error) {
      console.error("fetchSuggestions error:", error);
    } finally {
      set({ isFetchingSuggestions: false });
    }
  },

  // Search users by partial username
  // 1. Instantly prepends connected users (from useChatStore) that match the query
  // 2. Then fires the ranked network search and merges, deduplicating connected ones
  searchUsers: async (query) => {
    if (!query || query.trim().length < 2) {
      set({ searchResults: [], searchQuery: query });
      return;
    }

    set({ isSearching: true, searchQuery: query });

    // ── Instant local results from already-connected users ──
    const { useChatStore } = await import("./useChatStore.js");
    const connectedUsers = useChatStore.getState().users || [];
    const q = query.toLowerCase();
    const localMatches = connectedUsers
      .filter((u) => u.username?.toLowerCase().includes(q) || u.fullName?.toLowerCase().includes(q))
      .map((u) => ({
        _id: u._id,
        fullName: u.fullName,
        username: u.username,
        profilePic: u.profilePic,
        relationshipStatus: "connected",
        connectionId: null,
        isLocalMatch: true,
      }));

    // Show local matches instantly while network is in flight
    if (localMatches.length > 0) {
      set({ searchResults: localMatches });
    }

    try {
      const res = await axiosInstance.get(`/connections/search?username=${encodeURIComponent(query)}`);
      const networkResults = res.data;

      // Merge: local-connected first (they feel instant), then unique network results
      const localIds = new Set(localMatches.map((u) => u._id.toString()));
      const merged = [
        ...localMatches,
        ...networkResults.filter((u) => !localIds.has(u._id.toString())),
      ];

      set({ searchResults: merged });
    } catch (error) {
      console.error("searchUsers error:", error);
      // Keep local results if network fails — they're still correct
    } finally {
      set({ isSearching: false });
    }
  },

  clearSearch: () => set({ searchResults: [], isSearching: false, searchQuery: "" }),

  // Send a connection request
  sendRequest: async (username) => {
    try {
      await axiosInstance.post(`/connections/request/${username}`);
      toast.success("Connection request sent!");
      // Update search results & suggestions to reflect the new status
      set((state) => ({
        searchResults: state.searchResults.map((u) =>
          u.username === username ? { ...u, relationshipStatus: "pending_sent" } : u
        ),
        suggestions: state.suggestions.map((u) =>
          u.username === username ? { ...u, relationshipStatus: "pending_sent" } : u
        ),
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send request");
    }
  },

  // Accept an incoming request
  acceptRequest: async (requestId, requesterId) => {
    try {
      await axiosInstance.put(`/connections/accept/${requestId}`);
      toast.success("Connected!");
      set((state) => ({
        pendingRequests: state.pendingRequests.filter((r) => r._id !== requestId),
        pendingCount: Math.max(0, state.pendingCount - 1),
        // Update searchResults and suggestions status inline
        searchResults: state.searchResults.map((u) =>
          u.connectionId === requestId || u._id === requesterId ? { ...u, relationshipStatus: "connected" } : u
        ),
        suggestions: state.suggestions.map((u) =>
          u.connectionId === requestId || u._id === requesterId ? { ...u, relationshipStatus: "connected" } : u
        ),
      }));
      // Refresh chat users list
      const chatState = await getChatStore();
      chatState.getUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to accept request");
    }
  },

  // Reject an incoming request
  rejectRequest: async (requestId) => {
    try {
      await axiosInstance.put(`/connections/reject/${requestId}`);
      set((state) => ({
        pendingRequests: state.pendingRequests.filter((r) => r._id !== requestId),
        pendingCount: Math.max(0, state.pendingCount - 1),
        // Update searchResults and suggestions status inline
        searchResults: state.searchResults.map((u) =>
          u.connectionId === requestId ? { ...u, relationshipStatus: "none", connectionId: null } : u
        ),
        suggestions: state.suggestions.map((u) =>
          u.connectionId === requestId ? { ...u, relationshipStatus: "none", connectionId: null } : u
        ),
      }));
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reject request");
    }
  },

  // Remove an accepted connection
  removeConnection: async (connectionId) => {
    try {
      await axiosInstance.delete(`/connections/remove/${connectionId}`);
      toast.success("Connection removed");
      const chatState = await getChatStore();
      chatState.getUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to remove connection");
    }
  },

  // Called by socket listener when we receive a new connection request
  onConnectionRequest: (data) => {
    set((state) => ({
      pendingRequests: [data, ...state.pendingRequests],
      pendingCount: state.pendingCount + 1,
    }));
    toast(`${data.requester.fullName} wants to connect with you`, {
      icon: "👋",
    });
  },

  // Called by socket listener when our request is accepted
  onConnectionAccepted: () => {
    getChatStore().then((chatState) => chatState.getUsers());
  },
}));
