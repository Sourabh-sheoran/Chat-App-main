import { create } from "zustand";
import { axiosInstance } from "../lib/axios.js";
import toast from "react-hot-toast";

export const useStoryStore = create((set, get) => ({
  storyGroups: [],      // array of { user, stories[], hasUnviewed, isOwn }
  isLoading: false,
  isUploading: false,
  activeGroup: null,    // { user, stories[], index } — currently open in viewer
  viewerList: null,     // viewer list for owner modal

  // ── Fetch the story feed (own + connections) ──
  fetchFeed: async () => {
    set({ isLoading: true });
    try {
      const res = await axiosInstance.get("/stories/feed");
      set({ storyGroups: res.data });
    } catch (error) {
      console.error("fetchFeed error:", error);
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Upload a new story ──
  createStory: async ({ media, mediaType, caption }) => {
    set({ isUploading: true });
    try {
      await axiosInstance.post("/stories", { media, mediaType, caption });
      toast.success("Story posted!");
      await get().fetchFeed();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to post story");
    } finally {
      set({ isUploading: false });
    }
  },

  // ── Open story viewer ──
  openStoryViewer: (group, startIndex = 0) => {
    set({ activeGroup: { ...group, currentIndex: startIndex } });
  },

  // ── Close story viewer ──
  closeStoryViewer: () => {
    set({ activeGroup: null, viewerList: null });
  },

  // ── Navigate within the viewer ──
  goNextStory: () => {
    const { activeGroup, storyGroups, closeStoryViewer } = get();
    if (!activeGroup) return;

    const nextIndex = activeGroup.currentIndex + 1;
    if (nextIndex < activeGroup.stories.length) {
      // Next story in same group
      set({ activeGroup: { ...activeGroup, currentIndex: nextIndex } });
    } else {
      // Advance to next group
      const groupIndex = storyGroups.findIndex(
        (g) => g.user._id === activeGroup.user._id
      );
      const nextGroup = storyGroups[groupIndex + 1];
      if (nextGroup) {
        set({ activeGroup: { ...nextGroup, currentIndex: 0 } });
      } else {
        closeStoryViewer();
      }
    }
  },

  goPrevStory: () => {
    const { activeGroup, storyGroups } = get();
    if (!activeGroup) return;

    if (activeGroup.currentIndex > 0) {
      set({ activeGroup: { ...activeGroup, currentIndex: activeGroup.currentIndex - 1 } });
    } else {
      // Go to prev group
      const groupIndex = storyGroups.findIndex(
        (g) => g.user._id === activeGroup.user._id
      );
      const prevGroup = storyGroups[groupIndex - 1];
      if (prevGroup) {
        set({ activeGroup: { ...prevGroup, currentIndex: prevGroup.stories.length - 1 } });
      }
    }
  },

  // ── Mark a story as viewed (call on display) ──
  markViewed: async (storyId) => {
    try {
      await axiosInstance.post(`/stories/${storyId}/view`);
      // Update local state so ring changes to grey immediately
      set((state) => ({
        storyGroups: state.storyGroups.map((g) => ({
          ...g,
          stories: g.stories.map((s) =>
            s._id === storyId ? { ...s, isViewed: true } : s
          ),
          hasUnviewed: g.stories.some((s) => s._id !== storyId && !s.isViewed),
        })),
      }));
    } catch (error) {
      console.error("markViewed error:", error);
    }
  },

  // ── Delete own story ──
  deleteStory: async (storyId) => {
    try {
      await axiosInstance.delete(`/stories/${storyId}`);
      toast.success("Story deleted");
      await get().fetchFeed();
    } catch (error) {
      toast.error("Failed to delete story");
    }
  },

  // ── Fetch viewer list (owner only) ──
  fetchViewers: async (storyId) => {
    try {
      const res = await axiosInstance.get(`/stories/${storyId}/viewers`);
      set({ viewerList: res.data });
    } catch (error) {
      console.error("fetchViewers error:", error);
    }
  },
}));
