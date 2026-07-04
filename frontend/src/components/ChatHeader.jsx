import { useState } from "react";
import { X, ChevronLeft, Phone, Video, Palette } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { useCallStore } from "../store/useCallStore";
import AvatarLightbox from "./AvatarLightbox";
import PartnerProfileModal from "./PartnerProfileModal";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser, chatThemes, setChatTheme } = useChatStore();
  const { onlineUsers } = useAuthStore();
  const { initiateCall } = useCallStore();
  const isOnline = onlineUsers.includes(selectedUser._id);
  const [showLightbox, setShowLightbox] = useState(false);
  const [showPartnerProfile, setShowPartnerProfile] = useState(false);
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  const currentTheme = chatThemes[selectedUser._id] || "default";

  const themeOptions = [
    { id: "default", label: "Default Theme", color: "bg-base-200 border border-slate-300 dark:border-slate-600" },
    { id: "love", label: "Love Theme", color: "bg-rose-400" },
    { id: "happy", label: "Happy Theme", color: "bg-amber-400" },
    { id: "midnight", label: "Midnight Dark", color: "bg-slate-900" },
    { id: "ocean", label: "Ocean Wave", color: "bg-cyan-400" },
  ];



  return (
    <>
      <div className="px-4 py-3 border-b border-border-subtle bg-card flex items-center justify-between gap-3">
        {/* Left: back button + avatar + info */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile back button */}
          <button
            onClick={() => setSelectedUser(null)}
            className="sm:hidden flex-shrink-0 p-1.5 -ml-1 rounded-full hover:bg-surface text-ink-muted transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
            aria-label="Back to contacts"
          >
            <ChevronLeft size={20} />
          </button>

          {/* Avatar — clickable, opens lightbox */}
          <button
            onClick={() => setShowLightbox(true)}
            className="relative flex-shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-connect-blue/50 group"
            aria-label={`View ${selectedUser.fullName}'s profile photo`}
          >
            <img
              src={selectedUser.profilePic || "/avatar.png"}
              alt={selectedUser.fullName}
              className="size-10 rounded-full object-cover border border-border-subtle transition-opacity group-hover:opacity-85"
            />
            {isOnline && (
              <span className="online-dot" aria-label="Online" />
            )}
          </button>

          {/* Name + username + status (clickable to view basic profile details) */}
          <button
            onClick={() => setShowPartnerProfile(true)}
            className="min-w-0 text-left hover:opacity-85 transition-opacity focus:outline-none"
            aria-label="View basic profile details"
          >
            <h3 className="text-sm font-bold text-ink truncate leading-tight">
              {selectedUser.fullName}
            </h3>
            <p className="text-xs text-ink-muted truncate">
              {selectedUser.username ? `@${selectedUser.username}` : ""}
              {selectedUser.username && " · "}
              <span className={isOnline ? "text-online-green font-medium" : ""}>
                {isOnline ? "Online" : "Offline"}
              </span>
            </p>
          </button>
        </div>

        {/* Right actions: call buttons + close */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            onClick={() => initiateCall(selectedUser, "voice")}
            className="p-2 rounded-full hover:bg-surface text-ink-muted hover:text-connect-blue transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
            aria-label="Start voice call"
          >
            <Phone size={17} />
          </button>
          <button
            onClick={() => initiateCall(selectedUser, "video")}
            className="p-2 rounded-full hover:bg-surface text-ink-muted hover:text-connect-blue transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
            aria-label="Start video call"
          >
            <Video size={17} />
          </button>

          {/* Theme Palette Selector */}
          <div className="relative">
            <button
              onClick={() => setShowThemeMenu(!showThemeMenu)}
              className={`p-2 rounded-full hover:bg-surface text-ink-muted hover:text-connect-blue transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40 ${
                showThemeMenu ? "text-connect-blue bg-blue-50 dark:bg-zinc-800" : ""
              }`}
              aria-label="Change chat background theme"
            >
              <Palette size={17} />
            </button>

            {showThemeMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setShowThemeMenu(false)} 
                />
                <div className="absolute right-0 top-full mt-2 z-50 bg-card border border-border-subtle rounded-2xl shadow-xl py-2 w-44 animate-scale-in">
                  <p className="px-4 py-1.5 text-[10px] font-bold text-ink-muted uppercase tracking-wider">Chat Background</p>
                  <div className="h-px bg-border-subtle my-1" />
                  {themeOptions.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => {
                        setChatTheme(selectedUser._id, opt.id);
                        setShowThemeMenu(false);
                      }}
                      className={`w-full px-4 py-2 hover:bg-surface text-xs text-ink flex items-center justify-between transition-colors ${
                        currentTheme === opt.id ? "font-semibold bg-surface/50 text-connect-blue" : ""
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`size-3 rounded-full ${opt.color}`} />
                        {opt.label}
                      </span>
                      {currentTheme === opt.id && <span className="text-xs">✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            onClick={() => setSelectedUser(null)}
            className="hidden sm:flex flex-shrink-0 items-center justify-center size-8 rounded-full hover:bg-surface text-ink-muted transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
            aria-label="Close chat"
          >
            <X size={18} />
          </button>
        </div>
      </div>


      {/* Full-size avatar lightbox */}
      {showLightbox && (
        <AvatarLightbox
          src={selectedUser.profilePic || "/avatar.png"}
          name={selectedUser.fullName}
          onClose={() => setShowLightbox(false)}
        />
      )}

      {/* Partner profile details modal */}
      {showPartnerProfile && (
        <PartnerProfileModal
          user={selectedUser}
          isOnline={isOnline}
          onClose={() => setShowPartnerProfile(false)}
        />
      )}
    </>
  );
};

export default ChatHeader;
