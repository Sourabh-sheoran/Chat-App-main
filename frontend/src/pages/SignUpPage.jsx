import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Eye, EyeOff, Loader2, Lock, Mail, MessageSquare, User, AtSign, Check, X } from "lucide-react";
import { Link } from "react-router-dom";
import AuthImagePattern from "../components/AuthImagePattern";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";

const SignUpPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    username: "",
    password: "",
  });
  const [usernameState, setUsernameState] = useState("idle"); // "idle" | "checking" | "available" | "taken" | "invalid"
  const debounceRef = useRef(null);
  const { signup, isSigningUp } = useAuthStore();

  // Live username availability check
  const checkUsername = useCallback(async (username) => {
    if (!username || username.length < 3) {
      setUsernameState(username.length > 0 ? "invalid" : "idle");
      return;
    }
    if (!/^[a-z0-9_.]+$/.test(username)) {
      setUsernameState("invalid");
      return;
    }
    setUsernameState("checking");
    try {
      const res = await axiosInstance.get(`/auth/check-username/${username}`);
      setUsernameState(res.data.available ? "available" : "taken");
    } catch {
      setUsernameState("idle");
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => checkUsername(formData.username), 400);
    return () => clearTimeout(debounceRef.current);
  }, [formData.username, checkUsername]);

  const validateForm = () => {
    if (!formData.fullName.trim()) { toast.error("Full name is required"); return false; }
    if (!formData.username.trim()) { toast.error("Username is required"); return false; }
    if (usernameState === "taken") { toast.error("Username already taken"); return false; }
    if (usernameState === "invalid") { toast.error("Invalid username format"); return false; }
    if (!formData.email.trim()) { toast.error("Email is required"); return false; }
    if (!/\S+@\S+\.\S+/.test(formData.email)) { toast.error("Invalid email format"); return false; }
    if (!formData.password) { toast.error("Password is required"); return false; }
    if (formData.password.length < 6) { toast.error("Password must be at least 6 characters"); return false; }
    return true;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) signup(formData);
  };

  const getUsernameHint = () => {
    if (usernameState === "checking") return { icon: <Loader2 size={14} className="animate-spin text-ink-muted" />, text: "Checking…", color: "text-ink-muted" };
    if (usernameState === "available") return { icon: <Check size={14} className="text-online-green" />, text: "Available", color: "text-online-green" };
    if (usernameState === "taken") return { icon: <X size={14} className="text-red-500" />, text: "Already taken", color: "text-red-500" };
    if (usernameState === "invalid") return { icon: <X size={14} className="text-red-500" />, text: "Letters, numbers, _ and . only (min 3)", color: "text-red-500" };
    return null;
  };

  const hint = getUsernameHint();
  const inputBase = "w-full rounded-xl border border-border-subtle bg-surface pl-10 pr-4 py-2.5 text-sm text-ink placeholder-ink-muted outline-none transition-all focus:border-connect-blue focus:ring-2 focus:ring-connect-blue/20";

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-surface">
      {/* Left: Form panel */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12 bg-card">
        <div className="w-full max-w-sm space-y-6">
          {/* Logo */}
          <div className="text-center">
            <div className="size-12 rounded-full bg-connect-blue flex items-center justify-center mx-auto mb-4 shadow-md">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-ink">Create account</h1>
            <p className="text-ink-muted text-sm mt-1">Join and start connecting</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="signup-fullname" className="block text-sm font-semibold text-ink mb-1.5">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-fullname"
                  type="text"
                  className={inputBase}
                  placeholder="Jane Doe"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  autoComplete="name"
                />
              </div>
            </div>

            {/* Username */}
            <div>
              <label htmlFor="signup-username" className="block text-sm font-semibold text-ink mb-1.5">Username</label>
              <div className="relative">
                <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-username"
                  type="text"
                  className={`${inputBase} ${usernameState === "taken" || usernameState === "invalid" ? "border-red-400 focus:border-red-400 focus:ring-red-300/30" : usernameState === "available" ? "border-online-green focus:border-online-green focus:ring-online-green/20" : ""}`}
                  placeholder="janedoe"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value.toLowerCase() })}
                  autoComplete="username"
                  maxLength={20}
                  aria-describedby="username-hint"
                />
              </div>
              {hint && (
                <div id="username-hint" className={`flex items-center gap-1 mt-1.5 text-xs ${hint.color}`} role="status" aria-live="polite">
                  {hint.icon}
                  {hint.text}
                </div>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="signup-email" className="block text-sm font-semibold text-ink mb-1.5">Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-email"
                  type="email"
                  className={inputBase}
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  autoComplete="email"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="signup-password" className="block text-sm font-semibold text-ink mb-1.5">Password</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-ink-muted pointer-events-none" />
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  className={`${inputBase} pr-10`}
                  placeholder="Min. 6 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors focus:outline-none"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              id="signup-submit-btn"
              className="btn-meta w-full py-2.5 text-sm mt-2"
              disabled={isSigningUp || usernameState === "checking" || usernameState === "taken" || usernameState === "invalid"}
            >
              {isSigningUp ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Creating account…
                </>
              ) : (
                "Create account"
              )}
            </button>
          </form>

          <p className="text-center text-sm text-ink-muted">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-connect-blue hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>

      {/* Right: Blue gradient pattern */}
      <AuthImagePattern
        title="Privacy by design"
        subtitle="Only accepted connections can send you messages. You're always in control."
      />
    </div>
  );
};

export default SignUpPage;
