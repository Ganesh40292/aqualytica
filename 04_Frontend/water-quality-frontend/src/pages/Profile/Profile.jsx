import { useState, useRef, useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import PageWrapper from "../../components/common/PageWrapper";
import { User, ShieldCheck, Mail, KeyRound, Eye, EyeOff, UserCheck } from "lucide-react";
import { useToast } from "../../context/ToastContext";
import api from "../../services/api";

const Profile = () => {
  const toast = useToast();
  const canvasRef = useRef(null);
  const cardRef = useRef(null);
  
  // Dynamic Username State loaded from localStorage
  const [username, setUsername] = useState(() => {
    return localStorage.getItem("wqms-username") || "Dr. A. Sharma";
  });
  
  const [editUsername, setEditUsername] = useState(username);

  const storedEmail = localStorage.getItem("wqms-email") || "";
  const analyst = {
    role: localStorage.getItem("wqms-role") || "Operator / Analyst",
    id: localStorage.getItem("wqms-auth-provider") === "GOOGLE" ? "GOOGLE_OAUTH" : "LOCAL_ACCOUNT",
    email: storedEmail || "No email linked (sign in with registered account)",
    joined: "Active Session"
  };
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Change Password Form State
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });
  const [showPass, setShowPass] = useState({
    current: false,
    new: false,
    confirm: false
  });

  // 3D Parallax Tilt Card setup
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseXSpring = useSpring(x, { stiffness: 150, damping: 20 });
  const mouseYSpring = useSpring(y, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(mouseYSpring, [-0.5, 0.5], ["12deg", "-12deg"]);
  const rotateY = useTransform(mouseXSpring, [-0.5, 0.5], ["-12deg", "12deg"]);

  const handleMouseMoveCard = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    
    // Normalize coordinates (-0.5 to 0.5)
    const mouseX = e.clientX - rect.left - width / 2;
    const mouseY = e.clientY - rect.top - height / 2;
    x.set(mouseX / width);
    y.set(mouseY / height);
  };

  const handleMouseLeaveCard = () => {
    x.set(0);
    y.set(0);
  };

  // Dynamic Floating Water Bubbles Background Canvas Animation (Inside Profile Card)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationFrameId;

    const resizeCanvas = () => {
      canvas.width = canvas.parentElement.clientWidth;
      canvas.height = canvas.parentElement.clientHeight;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Bubble Class Definition
    class Bubble {
      constructor() {
        this.reset();
        this.y = Math.random() * canvas.height;
      }

      reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 20;
        this.radius = Math.random() * 5 + 2;
        this.speed = Math.random() * 1.0 + 0.3;
        this.opacity = Math.random() * 0.25 + 0.08;
        this.wiggleSpeed = Math.random() * 0.02 + 0.01;
        this.time = Math.random() * 100;
      }

      update() {
        this.time += this.wiggleSpeed;
        this.y -= this.speed;
        this.x += Math.sin(this.time) * 0.25;

        // Reset if bubble floats past top
        if (this.y < -10) {
          this.reset();
        }
      }

      draw() {
        ctx.beginPath();
        const gradient = ctx.createRadialGradient(
          this.x - this.radius * 0.2,
          this.y - this.radius * 0.2,
          this.radius * 0.1,
          this.x,
          this.y,
          this.radius
        );
        gradient.addColorStop(0, `rgba(255, 255, 255, ${this.opacity + 0.2})`);
        gradient.addColorStop(0.5, `rgba(6, 182, 212, ${this.opacity})`);
        gradient.addColorStop(1, `rgba(6, 182, 212, 0.005)`);

        ctx.fillStyle = gradient;
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.closePath();
      }
    }

    const bubbleCount = 25; // Adjusted count for the card boundary
    const bubbles = Array.from({ length: bubbleCount }, () => new Bubble());

    // Local Mouse Interaction inside Card
    let mouse = { x: -1000, y: -1000 };
    const handleMouseMoveCanvas = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const handleMouseLeaveCanvas = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    const container = canvas.parentElement;
    container.addEventListener("mousemove", handleMouseMoveCanvas);
    container.addEventListener("mouseleave", handleMouseLeaveCanvas);

    // Animation Loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      bubbles.forEach((bubble) => {
        const dx = bubble.x - mouse.x;
        const dy = bubble.y - mouse.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 70) {
          const force = (70 - distance) / 70;
          const directionX = dx / (distance || 1);
          bubble.x += directionX * force * 2.0;
        }

        bubble.update();
        bubble.draw();
      });

      animationFrameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
      container.removeEventListener("mousemove", handleMouseMoveCanvas);
      container.removeEventListener("mouseleave", handleMouseLeaveCanvas);
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setPasswords((prev) => ({ ...prev, [name]: value }));
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwords.current || !passwords.new || !passwords.confirm) {
      toast.showWarning("Please fill in all password fields.");
      return;
    }
    if (passwords.new !== passwords.confirm) {
      toast.showError("New passwords do not match.");
      return;
    }
    if (passwords.new.length < 6) {
      toast.showWarning("New password must be at least 6 characters long.");
      return;
    }
    if (!storedEmail) {
      toast.showError("No registered email linked to this session.");
      return;
    }

    setSavingPassword(true);
    try {
      await api.put("/auth/password", {
        email: storedEmail,
        currentPassword: passwords.current,
        newPassword: passwords.new
      });
      toast.showSuccess("Password updated successfully.");
      setPasswords({ current: "", new: "", confirm: "" });
    } catch (err) {
      toast.showError(err.response?.data?.message || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleUsernameSubmit = async (e) => {
    e.preventDefault();
    const nextName = editUsername.trim();
    if (!nextName) {
      toast.showWarning("Username cannot be empty.");
      return;
    }

    setSavingProfile(true);
    try {
      if (storedEmail) {
        await api.put("/auth/profile", {
          email: storedEmail,
          username: nextName
        });
      }
      localStorage.setItem("wqms-username", nextName);
      setUsername(nextName);
      toast.showSuccess("Username updated successfully.");
      window.dispatchEvent(new Event("storage"));
    } catch (err) {
      toast.showError(err.response?.data?.message || "Failed to update username.");
    } finally {
      setSavingProfile(false);
    }
  };

  const toggleShowPass = (field) => {
    setShowPass((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  return (
    <PageWrapper className="max-w-6xl mx-auto py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: 3D Identity & Account Email */}
        <div className="lg:col-span-5 space-y-6">
          {/* 3D Parallax Profile Card */}
          <motion.div
            ref={cardRef}
            onMouseMove={handleMouseMoveCard}
            onMouseLeave={handleMouseLeaveCard}
            style={{
              rotateX,
              rotateY,
              transformStyle: "preserve-3d"
            }}
            className="w-full bg-slate-950/75 backdrop-blur-2xl border border-slate-800/70 rounded-none p-8 shadow-2xl relative overflow-hidden flex flex-col items-center justify-center text-center z-10 perspective-[1000px] select-none min-h-[290px]"
          >
            {/* Floating Water Droplets Canvas */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 pointer-events-none z-0"
            />

            <div
              style={{ transform: "translateZ(20px)" }}
              className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/5 rounded-none blur-2xl pointer-events-none"
            />

            {/* Avatar ring */}
            <div
              style={{ transform: "translateZ(70px)" }}
              className="relative w-28 h-28 rounded-none p-[3px] bg-gradient-to-tr from-cyan-500 to-teal-400 shrink-0 shadow-[0_0_25px_rgba(6,182,212,0.25)] mb-5 z-10"
            >
              <div className="w-full h-full rounded-none bg-slate-900 flex items-center justify-center border border-slate-950">
                <User className="w-12 h-12 text-slate-300" />
              </div>
              <span className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-none bg-green-500 border-4 border-slate-900" />
            </div>

            <h3
              style={{ transform: "translateZ(40px)" }}
              className="text-2xl font-black text-slate-100 flex items-center gap-2 justify-center z-10"
            >
              {username}
              <ShieldCheck className="w-6 h-6 text-cyan-400 shrink-0" />
            </h3>
            <p className="text-xs font-mono uppercase tracking-widest text-cyan-400/90 mt-1.5 z-10">
              {analyst.role} &bull; {analyst.id}
            </p>
          </motion.div>

          {/* Personal Details Section */}
          <div className="w-full bg-slate-950/75 backdrop-blur-2xl border border-slate-800/70 rounded-none p-6 shadow-2xl space-y-4">
            <h4 className="text-sm font-bold text-slate-100 uppercase tracking-wider border-b border-slate-800 pb-3">
              Account Details
            </h4>

            <div className="flex items-center gap-4 p-4 rounded-none bg-slate-900/60 border border-slate-800">
              <Mail className="w-5 h-5 text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400 uppercase tracking-wider font-bold">Email Address</p>
                <p className="text-slate-100 mt-0.5 text-sm font-semibold truncate">
                  {localStorage.getItem("wqms-email") || analyst.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Account Settings Forms */}
        <div className="lg:col-span-7 space-y-6">
          {/* Change Username Block */}
          <div className="w-full bg-slate-950/75 backdrop-blur-2xl border border-slate-800/70 rounded-none p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <UserCheck className="w-5 h-5 text-cyan-400 shrink-0" />
              <h4 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                Display Name
              </h4>
            </div>

            <form onSubmit={handleUsernameSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1 flex flex-col gap-1.5">
                <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">New Username</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  placeholder="Enter username"
                  className="w-full bg-slate-900/80 border border-slate-800 rounded-none px-4 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="sm:w-44 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-none px-5 py-3.5 transition-colors cursor-pointer"
              >
                {savingProfile ? "Saving..." : "Save Username"}
              </button>
            </form>
          </div>

          {/* Change Password Block */}
          <div className="w-full bg-slate-950/75 backdrop-blur-2xl border border-slate-800/70 rounded-none p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <KeyRound className="w-5 h-5 text-cyan-400 shrink-0" />
              <h4 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                Update Security Credentials
              </h4>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Current Password */}
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Current Password</label>
                  <div className="relative flex items-center">
                    <input
                      type={showPass.current ? "text" : "password"}
                      name="current"
                      autoComplete="current-password"
                      value={passwords.current}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full bg-slate-900/80 border border-slate-800 rounded-none px-4 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShowPass("current")}
                      className="absolute right-3 text-slate-500 hover:text-slate-300 cursor-pointer border-none bg-transparent"
                    >
                      {showPass.current ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {/* New Password */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">New Password</label>
                  <div className="relative flex items-center">
                    <input
                      type={showPass.new ? "text" : "password"}
                      name="new"
                      autoComplete="new-password"
                      value={passwords.new}
                      onChange={handleChange}
                      placeholder="Min 6 chars"
                      className="w-full bg-slate-900/80 border border-slate-800 rounded-none px-4 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShowPass("new")}
                      className="absolute right-3 text-slate-500 hover:text-slate-300 cursor-pointer border-none bg-transparent"
                    >
                      {showPass.new ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-slate-400 font-bold uppercase tracking-wider">Confirm Password</label>
                  <div className="relative flex items-center">
                    <input
                      type={showPass.confirm ? "text" : "password"}
                      name="confirm"
                      autoComplete="new-password"
                      value={passwords.confirm}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full bg-slate-900/80 border border-slate-800 rounded-none px-4 py-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-cyan-500/60 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => toggleShowPass("confirm")}
                      className="absolute right-3 text-slate-500 hover:text-slate-300 cursor-pointer border-none bg-transparent"
                    >
                      {showPass.confirm ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPassword}
                className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold text-xs uppercase tracking-wider rounded-none py-3.5 transition-colors cursor-pointer"
              >
                {savingPassword ? "Updating..." : "Update Password Key"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
};

export default Profile;

