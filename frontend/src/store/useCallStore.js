import { create } from "zustand";
import { useAuthStore } from "./useAuthStore";
import toast from "react-hot-toast";
import { startRingtone, startOutgoingTone, stopAllSounds } from "../lib/sounds";


// Free public STUN servers for ICE candidate gathering
const RTC_CONFIG = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" },
    { urls: "stun:stun3.l.google.com:19302" },
    { urls: "stun:stun4.l.google.com:19302" },
  ],
};

export const useCallStore = create((set, get) => ({
  callState: "idle",          // idle | ringing-outgoing | ringing-incoming | connected
  callType: null,            // voice | video
  partner: null,             // user details of the other calling party
  callLogId: null,           // backend CallLog ID
  localStream: null,
  remoteStream: null,
  isMuted: false,
  isCameraOff: false,
  isMinimized: false,
  remoteCameraOn: true, // tracks if the remote partner's camera is active


  // WebRTC Peer Connection instance
  peerConnection: null,

  // Incoming call offer details stored temporarily
  pendingOffer: null,

  // ICE Candidate Queue to handle race conditions
  iceCandidateQueue: [],

  // ── Initiate Call (Caller side) ──
  initiateCall: async (targetUser, type) => {
    if (get().callState !== "idle") return;

    set({
      callState: "ringing-outgoing",
      callType: type,
      partner: targetUser,
      isMuted: false,
      isCameraOff: false,
      isMinimized: false,
      remoteCameraOn: true,
    });


    // Start caller outgoing ping sound
    startOutgoingTone();

    const socket = useAuthStore.getState().socket;

    if (!socket) {
      toast.error("Not connected to server");
      get().resetCallState();
      return;
    }

    try {
      // 1. Acquire camera/mic streams
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: type === "video",
      });
      set({ localStream: stream });

      // 2. Initialize RTCPeerConnection
      const pc = new RTCPeerConnection(RTC_CONFIG);
      set({ peerConnection: pc });

      // Add local tracks to peer connection
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Handle remote track arrival
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          set({ remoteStream: event.streams[0] });
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("call:ice-candidate", {
            to: targetUser._id,
            candidate: event.candidate,
          });
        }
      };

      // 3. Create and send SDP Offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit("call:offer", {
        to: targetUser._id,
        offer,
        callType: type,
      });

    } catch (error) {
      console.error("Error initiating call:", error);
      toast.error("Could not access camera or microphone");
      get().resetCallState();
    }
  },

  handleIncomingOffer: ({ fromUser, offer, callType, callLogId }) => {
    console.log(`[useCallStore] handleIncomingOffer invoked. Caller: ${fromUser?.fullName}, Call Type: ${callType}, Log ID: ${callLogId}`);
    console.log(`[useCallStore] Current callState: ${get().callState}`);
    if (get().callState !== "idle") {
      console.warn(`[useCallStore] Callee is busy (state: ${get().callState}). Rejecting call from ${fromUser?._id}`);
      // Busy: auto-reject incoming call
      const socket = useAuthStore.getState().socket;
      if (socket) {
        socket.emit("call:reject", { to: fromUser._id, callLogId });
      }
      return;
    }

    console.log(`[useCallStore] Transitioning state to ringing-incoming for partner: ${fromUser?.fullName}`);
    set({
      callState: "ringing-incoming",
      callType,
      partner: fromUser,
      pendingOffer: offer,
      callLogId,
      isMuted: false,
      isCameraOff: false,
      isMinimized: false,
      remoteCameraOn: true,
    });

    // Start callee ringtone sound
    startRingtone();
  },



  // ── Accept Incoming Call (Callee side) ──
  acceptCall: async () => {
    const { partner, pendingOffer, callType, callLogId } = get();
    if (!partner || !pendingOffer) return;

    const socket = useAuthStore.getState().socket;
    if (!socket) return;

    try {
      // 1. Acquire local streams
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === "video",
      });
      set({ localStream: stream });

      // 2. Initialize RTCPeerConnection
      const pc = new RTCPeerConnection(RTC_CONFIG);
      set({ peerConnection: pc });

      // Add local tracks
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      // Handle remote track
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          set({ remoteStream: event.streams[0] });
        }
      };

      // Handle ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("call:ice-candidate", {
            to: partner._id,
            candidate: event.candidate,
          });
        }
      };

      // 3. Set remote description (SDP offer) and create SDP answer
      await pc.setRemoteDescription(new RTCSessionDescription(pendingOffer));
      await get().processIceQueue(); // Apply queued ICE candidates immediately
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      // 4. Send answer
      socket.emit("call:answer", {
        to: partner._id,
        answer,
        callLogId,
      });

      stopAllSounds(); // stop ringing on connect

      set({ callState: "connected", pendingOffer: null });


    } catch (error) {
      console.error("Error accepting call:", error);
      toast.error("Could not answer call");
      get().rejectCall();
    }
  },

  // ── Handle Call Answered (Caller side receives answer) ──
  handleCallAnswered: async (answer) => {
    const { peerConnection } = get();
    if (!peerConnection) return;

    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      await get().processIceQueue(); // Apply queued ICE candidates immediately
      stopAllSounds(); // stop outgoing ring on connect
      set({ callState: "connected" });
    } catch (error) {

      console.error("Error setting remote description:", error);
      get().endCall();
    }
  },

  // ── Process queued remote ICE candidates ──
  processIceQueue: async () => {
    const { peerConnection, iceCandidateQueue } = get();
    if (!peerConnection || !peerConnection.remoteDescription) return;

    for (const candidate of iceCandidateQueue) {
      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Error adding queued ICE candidate:", error);
      }
    }
    set({ iceCandidateQueue: [] });
  },

  // ── Handle remote ICE candidates ──
  handleIceCandidate: async (candidate) => {
    const { peerConnection } = get();
    if (!peerConnection || !peerConnection.remoteDescription) {
      // Queue candidate if remote description is not set yet
      set((state) => ({
        iceCandidateQueue: [...state.iceCandidateQueue, candidate],
      }));
      return;
    }
    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error("Error adding ICE candidate:", error);
    }
  },

  // ── Decline/Reject call (Callee side declines) ──
  rejectCall: () => {
    const { partner, callLogId } = get();
    const socket = useAuthStore.getState().socket;
    if (socket && partner) {
      socket.emit("call:reject", { to: partner._id, callLogId });
    }
    get().resetCallState();
  },

  // ── Handled when remote rejected our outgoing call ──
  handleCallRejected: () => {
    toast.error("Call declined");
    get().resetCallState();
  },

  // ── Handled when remote is offline/unavailable ──
  handleCallUnavailable: () => {
    toast.error("User is offline or unavailable");
    get().resetCallState();
  },

  // ── Hang up / End Call (Either side) ──
  endCall: () => {
    const { partner, callLogId } = get();
    const socket = useAuthStore.getState().socket;
    if (socket && partner) {
      socket.emit("call:end", { to: partner._id, callLogId });
    }
    get().resetCallState();
  },

  // ── Handled when remote ended the call ──
  handleCallEnded: () => {
    toast("Call ended");
    get().resetCallState();
  },

  // ── Toggle Media Tracks ──
  toggleMute: () => {
    const { localStream, isMuted } = get();
    if (localStream) {
      const nextIsMuted = !isMuted;
      localStream.getAudioTracks().forEach((track) => {
        track.enabled = !nextIsMuted; // enabled when not muted
      });
      set({ isMuted: nextIsMuted });
    }
  },

  toggleCamera: () => {
    const { localStream, isCameraOff, partner } = get();
    if (localStream) {
      const nextIsCameraOff = !isCameraOff;
      localStream.getVideoTracks().forEach((track) => {
        track.enabled = !nextIsCameraOff; // enabled when camera is NOT off
      });
      set({ isCameraOff: nextIsCameraOff });

      const socket = useAuthStore.getState().socket;
      if (socket && partner) {
        socket.emit("call:camera-toggle", {
          to: partner._id,
          cameraOn: !nextIsCameraOff, // camera is active if not off
        });
      }
    }
  },



  toggleMinimize: () => {
    set((state) => ({ isMinimized: !state.isMinimized }));
  },

  callHistory: [],
  isHistoryLoading: false,

  fetchCallHistory: async () => {
    set({ isHistoryLoading: true });
    try {
      const { axiosInstance } = await import("../lib/axios");
      const res = await axiosInstance.get("/calls/history");
      set({ callHistory: res.data.logs || [] });
    } catch (error) {
      console.error("fetchCallHistory error:", error);
    } finally {
      set({ isHistoryLoading: false });
    }
  },

  deleteCallFromHistory: async (id) => {
    try {
      const { axiosInstance } = await import("../lib/axios");
      await axiosInstance.delete(`/calls/${id}`);
      set((state) => ({
        callHistory: state.callHistory.filter((c) => c._id !== id),
      }));
      toast.success("Call removed from history");
    } catch (error) {
      toast.error("Failed to delete call record");
    }
  },

  // ── Reset and Release resources ──
  resetCallState: () => {
    const { localStream, peerConnection } = get();

    // Release camera/microphone explicitly
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }

    // Close peer connection
    if (peerConnection) {
      peerConnection.close();
    }

    stopAllSounds(); // Ensure all active call audio loops are stopped

    set({

      callState: "idle",
      callType: null,
      partner: null,
      callLogId: null,
      localStream: null,
      remoteStream: null,
      peerConnection: null,
      pendingOffer: null,
      iceCandidateQueue: [],
      isMuted: false,
      isCameraOff: false,
      isMinimized: false,
      remoteCameraOn: true,
    });
  },

}));

