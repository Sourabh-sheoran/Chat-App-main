const AuthImagePattern = ({ title, subtitle }) => {
  return (
    <div className="hidden lg:flex flex-col items-center justify-center relative overflow-hidden"
      style={{ background: "linear-gradient(145deg, #1877F2 0%, #0C63D4 60%, #0A4FA8 100%)" }}
    >
      {/* Background decoration circles */}
      <div className="absolute top-[-80px] right-[-80px] size-64 rounded-full bg-white/5" />
      <div className="absolute bottom-[-60px] left-[-60px] size-48 rounded-full bg-white/5" />
      <div className="absolute top-1/3 left-[-40px] size-32 rounded-full bg-white/5" />

      {/* Centered content */}
      <div className="relative z-10 max-w-sm px-10 text-center">
        {/* Inline SVG illustration: conversation bubbles */}
        <svg
          viewBox="0 0 240 200"
          className="w-56 mx-auto mb-8"
          fill="none"
          aria-hidden="true"
        >
          {/* Background chat card */}
          <rect x="10" y="20" width="220" height="160" rx="16" fill="white" fillOpacity="0.12" />

          {/* Received bubble 1 */}
          <rect x="24" y="44" width="100" height="32" rx="12" fill="white" fillOpacity="0.9" />
          <circle cx="16" cy="60" r="10" fill="white" fillOpacity="0.5" />
          <text x="40" y="64" fontSize="10" fill="#1877F2" fontFamily="system-ui" fontWeight="600">Hey! How are you?</text>

          {/* Sent bubble 1 */}
          <rect x="116" y="88" width="100" height="32" rx="12" fill="#ffffff" fillOpacity="0.95" />
          <text x="124" y="108" fontSize="10" fill="#1877F2" fontFamily="system-ui" fontWeight="600">Doing great! 😊</text>

          {/* Received bubble 2 */}
          <rect x="24" y="132" width="120" height="32" rx="12" fill="white" fillOpacity="0.9" />
          <text x="38" y="152" fontSize="10" fill="#1877F2" fontFamily="system-ui" fontWeight="600">That's awesome! 🎉</text>

          {/* Online status dots */}
          <circle cx="200" cy="48" r="6" fill="#31A24C" />
          <circle cx="186" cy="48" r="6" fill="#31A24C" fillOpacity="0.5" />
          <circle cx="172" cy="48" r="6" fill="#31A24C" fillOpacity="0.3" />
        </svg>

        <h2 className="text-2xl font-bold text-white mb-3 leading-tight">{title}</h2>
        <p className="text-white/75 text-sm leading-relaxed">{subtitle}</p>

        {/* Feature pills */}
        <div className="flex flex-wrap justify-center gap-2 mt-6">
          {["Private", "Real-time", "Connected"].map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 rounded-full bg-white/15 text-white/90 text-xs font-semibold"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AuthImagePattern;
