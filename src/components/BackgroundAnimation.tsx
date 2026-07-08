import React, { useMemo, useEffect, useRef } from "react";

interface GlassParticle {
  id: number;
  x: number; // horizontal position (%)
  y: number; // vertical position (%)
  size: number;
  rotation: number;
  duration: number;
  delay: number;
  shape: "circle" | "square" | "diamond";
}

interface GoldEnergy {
  id: number;
  x: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  type: "sparkle" | "dot" | "pulse-star";
}

interface ShootingStar {
  id: number;
  top: number;
  left: number;
  duration: number;
  delay: number;
}

export const BackgroundAnimation: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Track mouse movement to update CSS variables for ultra-performant non-React-re-render parallax shifts
  useEffect(() => {
    let animationFrameId: number;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const { innerWidth, innerHeight } = window;
      
      // Normalized coordinates from -1 to 1
      targetX = (clientX / innerWidth) * 2 - 1;
      targetY = (clientY / innerHeight) * 2 - 1;
    };

    // Smooth lerp (linear interpolation) for smooth inertial lagging effect
    const updateParallax = () => {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      if (containerRef.current) {
        containerRef.current.style.setProperty("--mouse-x", currentX.toFixed(4));
        containerRef.current.style.setProperty("--mouse-y", currentY.toFixed(4));
      }
      animationFrameId = requestAnimationFrame(updateParallax);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    animationFrameId = requestAnimationFrame(updateParallax);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // 1. Floating Glassmorphic Particles (Layer 2)
  const glassParticles = useMemo<GlassParticle[]>(() => {
    const list: GlassParticle[] = [];
    const shapes: ("circle" | "square" | "diamond")[] = ["circle", "square", "diamond"];
    for (let i = 0; i < 18; i++) {
      list.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        size: Math.random() * 25 + 12, // 12px to 37px
        rotation: Math.random() * 360,
        duration: Math.random() * 40 + 30, // slow drifting
        delay: Math.random() * -35,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      });
    }
    return list;
  }, []);

  // 2. Golden AI Energy Particles (Layer 3 - Front/Faster)
  const goldEnergy = useMemo<GoldEnergy[]>(() => {
    const list: GoldEnergy[] = [];
    for (let i = 0; i < 30; i++) {
      const typeRand = Math.random();
      let type: "sparkle" | "dot" | "pulse-star" = "dot";
      if (typeRand > 0.75) {
        type = "sparkle";
      } else if (typeRand > 0.45) {
        type = "pulse-star";
      }

      list.push({
        id: i,
        x: Math.random() * 100,
        size: type === "sparkle" ? Math.random() * 10 + 8 : type === "pulse-star" ? Math.random() * 8 + 6 : Math.random() * 4 + 1.5,
        duration: Math.random() * 24 + 16,
        delay: Math.random() * -24,
        opacity: Math.random() * 0.45 + 0.15,
        type,
      });
    }
    return list;
  }, []);

  // 3. Ambient Shooting Stars
  const shootingStars = useMemo<ShootingStar[]>(() => {
    return [
      { id: 1, top: 12, left: 70, duration: 1.4, delay: 4 },
      { id: 2, top: 38, left: 85, duration: 1.8, delay: 16 },
      { id: 3, top: 22, left: 55, duration: 2.1, delay: 10 },
      { id: 4, top: 52, left: 75, duration: 1.5, delay: 26 },
    ];
  }, []);

  return (
    <div 
      ref={containerRef}
      className="absolute inset-0 overflow-hidden pointer-events-none select-none z-0 bg-transparent"
      style={{
        "--mouse-x": "0",
        "--mouse-y": "0",
      } as React.CSSProperties}
    >
      {/* 3D Depth Setup - Container with Perspective */}
      <div 
        className="absolute inset-0 w-full h-full"
        style={{
          perspective: "1400px",
          perspectiveOrigin: "50% 50%",
          transformStyle: "preserve-3d",
        }}
      >
        {/* CSS Keyframes & Animation rules */}
        <style>{`
          /* Smooth ambient orbiting */
          @keyframes orbFloatX {
            0%, 100% { transform: translateX(0px) rotate(0deg); }
            50% { transform: translateX(80px) rotate(180deg); }
          }
          @keyframes orbFloatY {
            0%, 100% { transform: translateY(0px) scale(1); }
            50% { transform: translateY(-100px) scale(1.18); }
          }
          
          /* Flowing Wave / Gradient meshes */
          @keyframes waveMorph {
            0%, 100% {
              border-radius: 42% 58% 70% 30% / 45% 45% 55% 55%;
              transform: rotate(0deg) scale(1);
            }
            33% {
              border-radius: 70% 30% 52% 48% / 60% 40% 60% 40%;
              transform: rotate(120deg) scale(1.1);
            }
            66% {
              border-radius: 50% 50% 30% 70% / 40% 60% 30% 70%;
              transform: rotate(240deg) scale(0.95);
            }
          }

          /* 3D Rotating shapes */
          @keyframes shape3DRotateRing {
            0% { transform: translate3d(0, 0, -180px) rotateX(20deg) rotateY(0deg) rotateZ(0deg); }
            50% { transform: translate3d(40px, -40px, -120px) rotateX(200deg) rotateY(180deg) rotateZ(180deg); }
            100% { transform: translate3d(0, 0, -180px) rotateX(380deg) rotateY(360deg) rotateZ(360deg); }
          }
          @keyframes shape3DRotateCube {
            0% { transform: translate3d(0, 0, -220px) rotateX(45deg) rotateY(-45deg) rotateZ(0deg); }
            50% { transform: translate3d(-30px, 30px, -140px) rotateX(-135deg) rotateY(135deg) rotateZ(180deg); }
            100% { transform: translate3d(0, 0, -220px) rotateX(45deg) rotateY(-45deg) rotateZ(360deg); }
          }

          /* Slow Drifting of Glass pieces */
          @keyframes driftGlass {
            0% {
              transform: translateY(115vh) rotateX(0deg) rotateY(0deg) rotateZ(0deg);
              opacity: 0;
            }
            8% {
              opacity: 0.22;
            }
            92% {
              opacity: 0.22;
            }
            100% {
              transform: translateY(-20vh) rotateX(360deg) rotateY(180deg) rotateZ(360deg);
              opacity: 0;
            }
          }

          /* Rising / Floating Golden Micro energy dust */
          @keyframes floatGold {
            0% {
              transform: translateY(-40px) translate3d(0, 0, 10px);
            }
            100% {
              transform: translateY(118vh) translate3d(0, 0, 80px);
            }
          }

          @keyframes twinkleGold {
            0%, 100% { opacity: 0.15; transform: scale(0.8); }
            50% { opacity: 1; transform: scale(1.2); }
          }

          /* Shooting Stars across the 3D grid */
          @keyframes shootingStar3D {
            0% {
              transform: translate3d(140px, -140px, -60px) rotate(-38deg) scale(0);
              opacity: 0;
            }
            2% {
              opacity: 1.2;
              transform: translate3d(140px, -140px, -60px) rotate(-38deg) scale(1);
            }
            12% {
              opacity: 0;
              transform: translate3d(-350px, 350px, -60px) rotate(-38deg) scale(0);
            }
            100% {
              opacity: 0;
              transform: translate3d(-350px, 350px, -60px) rotate(-38deg) scale(0);
            }
          }

          .animate-orb-1 {
            animation: orbFloatX 26s ease-in-out infinite, orbFloatY 32s ease-in-out infinite;
          }
          .animate-orb-2 {
            animation: orbFloatX 30s ease-in-out infinite reverse, orbFloatY 24s ease-in-out infinite;
          }
          .animate-orb-3 {
            animation: orbFloatX 36s ease-in-out infinite, orbFloatY 36s ease-in-out infinite reverse;
          }
          .animate-3d-shape-ring {
            animation: shape3DRotateRing 40s ease-in-out infinite;
          }
          .animate-3d-shape-cube {
            animation: shape3DRotateCube 50s ease-in-out infinite;
          }
          .animate-morph-wave {
            animation: waveMorph 25s ease-in-out infinite;
          }
        `}</style>

        {/* ================= LAYER 1 (FAR DEPTH: translateZ(-300px)) ================= */}
        {/* Parallax factor: Moves slowest with mouse */}
        <div 
          className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-300 ease-out"
          style={{ 
            transform: "translate3d(calc(var(--mouse-x) * -22px), calc(var(--mouse-y) * -22px), -300px) scale(1.3)" 
          }}
        >
          {/* 1A. Luxury Deep Gradient Glow Orbs & Wave Gradients */}
          {/* Gold Glow Orb (Top Right) */}
          <div 
            className="absolute top-[-15%] right-[-5%] w-[600px] md:w-[900px] h-[600px] md:h-[900px] rounded-full blur-[140px] opacity-[0.25] animate-orb-1 mix-blend-screen"
            style={{
              background: "radial-gradient(circle, rgba(194, 101, 42, 0.3) 0%, rgba(194, 101, 42, 0.06) 55%, rgba(0,0,0,0) 75%)"
            }}
          />

          {/* Deep Cinematic Teal Glow Orb (Center Left) */}
          <div 
            className="absolute top-[25%] left-[-20%] w-[700px] md:w-[1000px] h-[700px] md:h-[1000px] rounded-full blur-[160px] opacity-[0.28] animate-orb-2 mix-blend-screen"
            style={{
              background: "radial-gradient(circle, rgba(6, 182, 212, 0.28) 0%, rgba(8, 145, 178, 0.05) 60%, rgba(0,0,0,0) 80%)"
            }}
          />

          {/* Golden AI Energy Flow (Morphing Wave behind) */}
          <div 
            className="absolute top-[40%] right-[10%] w-[500px] h-[500px] opacity-[0.12] blur-[100px] animate-morph-wave"
            style={{
              background: "conic-gradient(from 180deg, rgba(194, 101, 42, 0.2) 0deg, rgba(6,182,212,0.1) 180deg, rgba(194, 101, 42, 0.2) 360deg)"
            }}
          />

          {/* 1B. Rotating Premium 3D Wireframe and Frosted Glass Shapes */}
          {/* Frosted Glass Ring */}
          <div 
            className="absolute top-[20%] right-[18%] w-64 h-64 rounded-full border-[16px] border-white/5 opacity-40 animate-3d-shape-ring"
            style={{
              transformStyle: "preserve-3d",
              boxShadow: "inset 0 0 40px rgba(255, 255, 255, 0.06), 0 0 50px rgba(6, 182, 212, 0.2)",
              background: "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 100%)",
              backdropFilter: "blur(6px)",
            }}
          >
            {/* Highlight Ring rim */}
            <div className="absolute inset-1 rounded-full border-t border-l border-white/20 opacity-40" />
            <div className="absolute inset-4 rounded-full border border-primary/10" />
          </div>

          {/* Gold Wireframe Cube/Prism */}
          <div 
            className="absolute bottom-[25%] left-[12%] w-48 h-48 rounded-2xl opacity-25 animate-3d-shape-cube"
            style={{
              transformStyle: "preserve-3d",
              background: "radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.15) 0%, rgba(194, 101, 42, 0.12) 45%, rgba(0, 0, 0, 0.7) 90%)",
              boxShadow: "0 12px 50px rgba(0, 0, 0, 0.6), inset -6px -6px 25px rgba(0,0,0,0.5), inset 6px 6px 25px rgba(255,255,255,0.25)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(194, 101, 42, 0.2)",
            }}
          >
            {/* Gloss Reflection Line */}
            <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent skew-y-12" />
          </div>
        </div>

        {/* ================= LAYER 2 (MID DEPTH: translateZ(-100px)) ================= */}
        {/* Parallax factor: Moves moderately with mouse */}
        <div 
          className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-300 ease-out"
          style={{ 
            transform: "translate3d(calc(var(--mouse-x) * -45px), calc(var(--mouse-y) * -45px), -100px) scale(1.1)" 
          }}
        >
          {/* Glass Spheres / Orb particles with real-glass feel */}
          {glassParticles.map((gp) => {
            const shapeClasses = 
              gp.shape === "circle" 
                ? "rounded-full" 
                : gp.shape === "diamond" 
                ? "rotate-45" 
                : "rounded-xl";

            return (
              <div
                key={gp.id}
                className={`absolute ${shapeClasses} border border-white/10`}
                style={{
                  left: `${gp.x}%`,
                  top: `${gp.y}%`,
                  width: `${gp.size}px`,
                  height: `${gp.size}px`,
                  background: "linear-gradient(135deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.01) 100%)",
                  backdropFilter: "blur(4px)",
                  boxShadow: "0 6px 20px rgba(0, 0, 0, 0.2), inset 0 0 10px rgba(255, 255, 255, 0.15)",
                  opacity: 0,
                  animation: `driftGlass ${gp.duration}s linear infinite`,
                  animationDelay: `${gp.delay}s`,
                }}
              >
                {/* Micro shine reflection dot */}
                <div className="absolute top-1 left-1.5 w-1.5 h-1.5 bg-white/45 rounded-full" />
              </div>
            );
          })}
        </div>

        {/* ================= LAYER 3 (FOREGROUND DEPTH: translateZ(60px)) ================= */}
        {/* Parallax factor: Moves fastest in opposite direction, providing spectacular perspective */}
        <div 
          className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-300 ease-out"
          style={{ 
            transform: "translate3d(calc(var(--mouse-x) * -75px), calc(var(--mouse-y) * -75px), 60px) scale(0.95)" 
          }}
        >
          {/* Golden energy particles with gorgeous amber shadows */}
          {goldEnergy.map((ge) => {
            const particleStyle: React.CSSProperties = {
              left: `${ge.x}%`,
              width: `${ge.size}px`,
              height: `${ge.size}px`,
              top: "-40px",
              position: "absolute",
              opacity: ge.opacity,
              animation: `
                floatGold ${ge.duration}s linear infinite,
                twinkleGold ${ge.duration * 0.2}s ease-in-out infinite
              `,
              animationDelay: `${ge.delay}s, ${ge.delay * 0.3}s`,
            };

            // Classic premium AI 4-point sparkle with luxury gold tint
            if (ge.type === "sparkle") {
              return (
                <div key={ge.id} style={particleStyle} className="flex items-center justify-center">
                  <svg 
                    viewBox="0 0 24 24" 
                    className="w-full h-full drop-shadow-[0_0_10px_rgba(194,101,42,0.85)]"
                    style={{ fill: "rgba(194, 101, 42, 0.9)" }}
                  >
                    <path d="M12 0L14.8 9.2L24 12L14.8 14.8L12 24L9.2 14.8L0 12L9.2 9.2Z" />
                  </svg>
                </div>
              );
            }

            // Sleek golden 8-point geometric star
            if (ge.type === "pulse-star") {
              return (
                <div key={ge.id} style={particleStyle} className="flex items-center justify-center">
                  <svg 
                    viewBox="0 0 24 24" 
                    className="w-full h-full drop-shadow-[0_0_8px_rgba(194,101,42,0.75)]"
                    style={{ fill: "rgba(194, 101, 42, 0.8)" }}
                  >
                    <path d="M12 2l2.2 4.6 4.6 2.2-4.6 2.2-2.2 4.6-2.2-4.6-4.6-2.2 4.6-2.2z" />
                  </svg>
                </div>
              );
            }

            // Golden glowing energy dot
            return (
              <div
                key={ge.id}
                style={{
                  ...particleStyle,
                  backgroundColor: "rgba(194, 101, 42, 0.7)",
                  borderRadius: "50%",
                  boxShadow: "0 0 10px rgba(194, 101, 42, 0.9), 0 0 4px rgba(194, 101, 42, 0.6)",
                }}
              />
            );
          })}
        </div>

        {/* Ambient 3D Shooting Stars flowing across depth plane */}
        <div 
          className="absolute inset-0 w-full h-full pointer-events-none transition-transform duration-300 ease-out" 
          style={{ 
            transform: "translate3d(calc(var(--mouse-x) * -95px), calc(var(--mouse-y) * -95px), 100px) scale(0.9)" 
          }}
        >
          {shootingStars.map((s) => (
            <div
              key={s.id}
              className="absolute bg-gradient-to-l from-transparent via-primary to-white opacity-0"
              style={{
                top: `${s.top}%`,
                left: `${s.left}%`,
                width: "120px",
                height: "1px",
                boxShadow: "0 0 18px 4px rgba(194, 101, 42, 0.65)",
                animation: "shootingStar3D 16s ease-out infinite",
                animationDuration: `${s.duration}s`,
                animationDelay: `${s.delay}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
