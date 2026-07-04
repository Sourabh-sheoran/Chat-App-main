import { useState } from "react";
import { MessageCircle, Users, Sparkles } from "lucide-react";

const NoChatSelected = ({ onOpenSearch }) => {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 bg-surface">
      <div className="max-w-sm text-center animate-fade-in">
        {/* Illustration: three stacked message bubbles */}
        <div className="flex justify-center items-end gap-1.5 mb-8 h-20">
          {/* Received bubble 1 */}
          <div className="bubble-received px-4 py-2.5 text-xs font-medium shadow-sm self-end mb-2 max-w-[100px]">
            Hey! 👋
          </div>
          {/* Sent bubble */}
          <div className="bubble-sent px-4 py-2.5 text-xs font-medium shadow-sm self-start max-w-[110px]">
            Hi there! 😊
          </div>
          {/* Received bubble 2 */}
          <div className="bubble-received px-4 py-2.5 text-xs font-medium shadow-sm self-end mb-2 max-w-[110px]">
            How's it going?
          </div>
        </div>

        {/* Icon */}
        <div className="size-14 rounded-full bg-connect-blue-light flex items-center justify-center mx-auto mb-5">
          <MessageCircle size={24} className="text-connect-blue" />
        </div>

        <h2 className="text-xl font-bold text-ink mb-2">Your Messages</h2>
        <p className="text-sm text-ink-muted leading-relaxed mb-6">
          Send and receive messages with people you're connected with. Select a conversation or find new people.
        </p>

        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          {onOpenSearch && (
            <button
              onClick={onOpenSearch}
              className="btn-meta text-sm px-5 py-2.5"
            >
              <Users size={15} />
              Find People
            </button>
          )}
          <div className="flex items-center gap-1.5 text-xs text-ink-muted px-4 py-2.5 rounded-full bg-card border border-border-subtle">
            <Sparkles size={13} className="text-connect-blue" />
            Select a chat from the sidebar
          </div>
        </div>
      </div>
    </div>
  );
};

export default NoChatSelected;
