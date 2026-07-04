import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";
import { useConnectionStore } from "../store/useConnectionStore";
import { useChatStore } from "../store/useChatStore";
import { LogOut, MessageSquare, Settings, UserCircle, Bell, UserPlus, Users } from "lucide-react";
import SearchPeopleModal from "./SearchPeopleModal";
import RequestsPanel from "./RequestsPanel";
import UnseenMessagesPanel from "./UnseenMessagesPanel";

const Navbar = () => {
  const { logout, authUser } = useAuthStore();
  const { pendingCount } = useConnectionStore();
  const { unreadCounts } = useChatStore();
  const [showSearch, setShowSearch] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [showUnseen, setShowUnseen] = useState(false);

  // Calculate sum of all unread messages
  const totalUnreadCount = Object.values(unreadCounts).reduce((sum, val) => sum + val, 0);

  return (
    <>
      <header className="bg-card border-b border-border-subtle fixed w-full top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 h-14">
          <div className="flex items-center justify-between h-full">
            {/* Left: Logo */}
            <Link
              to="/"
              className="flex items-center gap-2 group"
              aria-label="Chatty Home"
            >
              <div className="size-8 rounded-full bg-connect-blue flex items-center justify-center shadow-sm">
                <MessageSquare className="w-4 h-4 text-white" />
              </div>
              <span className="text-base font-bold text-connect-blue tracking-tight hidden sm:block">
                Chatty
              </span>
            </Link>

            {/* Right: Actions */}
            <div className="flex items-center gap-1">
              {authUser && (
                <>
                  {/* Find People */}
                  <button
                    onClick={() => setShowSearch(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold text-ink-muted hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
                    aria-label="Find people"
                    id="find-people-btn"
                  >
                    <UserPlus size={17} />
                    <span className="hidden sm:inline">Find People</span>
                  </button>

                  {/* E2EE Message Notification bell */}
                  <div className="relative">
                    <button
                      onClick={() => {
                        setShowUnseen((v) => !v);
                        setShowRequests(false);
                      }}
                      className="relative flex items-center justify-center size-9 rounded-full text-ink-muted hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
                      aria-label={`Unseen messages${totalUnreadCount > 0 ? `, ${totalUnreadCount} unread` : ""}`}
                      id="unread-messages-bell-btn"
                    >
                      <Bell size={18} />
                      {totalUnreadCount > 0 && (
                        <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] rounded-full bg-connect-blue text-white text-[10px] font-bold flex items-center justify-center px-1 animate-pulse-dot">
                          {totalUnreadCount > 9 ? "9+" : totalUnreadCount}
                        </span>
                      )}
                    </button>

                    {/* Unseen messages panel dropdown */}
                    {showUnseen && (
                      <UnseenMessagesPanel onClose={() => setShowUnseen(false)} />
                    )}
                  </div>

                  {/* Connection requests bell (now Users icon) */}
                  <div className="relative">
                    <button
                      onClick={() => {
                        setShowRequests((v) => !v);
                        setShowUnseen(false);
                      }}
                      className="relative flex items-center justify-center size-9 rounded-full text-ink-muted hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
                      aria-label={`Connection requests${pendingCount > 0 ? `, ${pendingCount} pending` : ""}`}
                      id="requests-bell-btn"
                    >
                      <Users size={18} />
                      {pendingCount > 0 && (
                        <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1 animate-pulse-dot">
                          {pendingCount > 9 ? "9+" : pendingCount}
                        </span>
                      )}
                    </button>

                    {/* Requests panel dropdown */}
                    {showRequests && (
                      <RequestsPanel onClose={() => setShowRequests(false)} />
                    )}
                  </div>
                </>
              )}

              {/* Settings */}
              <Link
                to="/settings"
                className="flex items-center justify-center size-9 rounded-full text-ink-muted hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
                aria-label="Settings"
              >
                <Settings size={18} />
              </Link>


              {authUser && (
                <>
                  {/* Profile */}
                  <Link
                    to="/profile"
                    className="flex items-center gap-2 px-2 py-1 rounded-full hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-connect-blue/40"
                    aria-label="Profile"
                  >
                    {authUser.profilePic ? (
                      <img
                        src={authUser.profilePic}
                        alt={authUser.fullName}
                        className="size-8 rounded-full object-cover border border-border-subtle"
                      />
                    ) : (
                      <UserCircle size={22} className="text-ink-muted" />
                    )}
                    <span className="hidden md:block text-sm font-semibold text-ink">
                      {authUser.fullName?.split(" ")[0]}
                    </span>
                  </Link>

                  {/* Logout */}
                  <button
                    onClick={logout}
                    className="flex items-center justify-center size-9 rounded-full text-ink-muted hover:bg-surface hover:text-red-500 transition-colors focus:outline-none focus:ring-2 focus:ring-red-300"
                    aria-label="Log out"
                    id="logout-btn"
                  >
                    <LogOut size={17} />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Search modal — rendered at portal level */}
      {showSearch && <SearchPeopleModal onClose={() => setShowSearch(false)} />}
    </>
  );
};

export default Navbar;
