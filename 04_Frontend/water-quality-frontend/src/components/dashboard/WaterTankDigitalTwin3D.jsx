import { useEffect, useRef, useState, useMemo } from "react";
import * as THREE from "three";
import { 
  Rotate3d, 
  Eye, 
  Thermometer, 
  Droplet, 
  Activity, 
  Sparkles, 
  AlertTriangle,
  Layers,
  Info
} from "lucide-react";
import { useSimulation } from "../../context/SimulationContext";

export default function WaterTankDigitalTwin3D({ 
  telemetry = null,
  height = "h-[450px]",
  showControls = true 
}) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const reqIdRef = useRef(null);
  const controlsRef = useRef({ isDragging: false, prevX: 0, prevY: 0, rotY: 0.4, rotX: 0.15 });

  const { isSimulating, simulatedRecord } = useSimulation();

  // Determine active parameters: simulated vs live hardware
  const activeData = useMemo(() => {
    if (isSimulating && simulatedRecord) {
      return {
        ph: Number(simulatedRecord.ph ?? 7.2),
        turbidity: Number(simulatedRecord.turbidity ?? 0.8),
        tds: Number(simulatedRecord.totalDissolvedSolids ?? 180),
        temperature: Number(simulatedRecord.temperature ?? simulatedRecord.temp ?? 25.0),
        conductivity: Number(simulatedRecord.conductivity ?? (simulatedRecord.totalDissolvedSolids ? simulatedRecord.totalDissolvedSolids * 2.0 : 360)),
        prediction: simulatedRecord.prediction ?? "Within BIS Limit",
        isSimulated: true,
        presetName: simulatedRecord.presetName ?? "Custom Scenario"
      };
    }
    return {
      ph: Number(telemetry?.ph ?? 7.2),
      turbidity: Number(telemetry?.turbidity ?? 0.8),
      tds: Number(telemetry?.totalDissolvedSolids ?? 180),
      temperature: Number(telemetry?.temperature ?? telemetry?.temp ?? 25.0),
      conductivity: Number(telemetry?.conductivity ?? (telemetry?.totalDissolvedSolids ? telemetry.totalDissolvedSolids * 2.0 : 360)),
      prediction: telemetry?.prediction ?? "Within BIS Limit",
      isSimulated: false,
      presetName: null
    };
  }, [isSimulating, simulatedRecord, telemetry]);

  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(autoRotate);
  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);
  const [wireframeMode, setWireframeMode] = useState(false);

  // References for dynamic Three.js objects to update without re-instantiating the scene
  const waterMeshRef = useRef(null);
  const thermalLightRef = useRef(null);
  const particlesRef = useRef(null);
  const phRingRef = useRef(null);
  const waterSurfaceRef = useRef(null);

  // 1. Initial 3D Scene Construction
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 5.5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // ─── LIGHTING SETUP ──────────────────────────────
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const directionalLight1 = new THREE.DirectionalLight(0x38bdf8, 2.5);
    directionalLight1.position.set(4, 6, 4);
    scene.add(directionalLight1);

    const directionalLight2 = new THREE.DirectionalLight(0x06b6d4, 1.5);
    directionalLight2.position.set(-4, -2, -3);
    scene.add(directionalLight2);

    // Dynamic Thermal Light (Internal Tank Glow)
    const thermalLight = new THREE.PointLight(0x22d3ee, 2.0, 4.0);
    thermalLight.position.set(0, 0, 0);
    scene.add(thermalLight);
    thermalLightRef.current = thermalLight;

    // ─── 3D CYLINDRICAL TANK ASSEMBLY ─────────────────
    const tankGroup = new THREE.Group();
    scene.add(tankGroup);

    const tankHeight = 2.6;
    const tankRadius = 1.0;

    // A. Transparent Glass Outer Cylinder
    const glassGeometry = new THREE.CylinderGeometry(tankRadius, tankRadius, tankHeight, 48, 1, true);
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.92,
      thickness: 0.3,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const glassMesh = new THREE.Mesh(glassGeometry, glassMaterial);
    tankGroup.add(glassMesh);

    // B. Base Pedestal (Industrial Chrome ring)
    const baseGeometry = new THREE.CylinderGeometry(tankRadius + 0.1, tankRadius + 0.15, 0.18, 48);
    const metalMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.25
    });
    const baseMesh = new THREE.Mesh(baseGeometry, metalMaterial);
    baseMesh.position.y = -tankHeight / 2 - 0.09;
    tankGroup.add(baseMesh);

    // Top Chrome Collar
    const collarGeometry = new THREE.CylinderGeometry(tankRadius + 0.06, tankRadius + 0.06, 0.1, 48);
    const collarMesh = new THREE.Mesh(collarGeometry, metalMaterial);
    collarMesh.position.y = tankHeight / 2 + 0.05;
    tankGroup.add(collarMesh);

    // C. Graduation Volume Marks on Glass
    const markMaterial = new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.5 });
    [-0.8, -0.4, 0.0, 0.4, 0.8].forEach((yPos) => {
      const ringGeom = new THREE.RingGeometry(tankRadius - 0.01, tankRadius + 0.02, 32);
      ringGeom.rotateX(Math.PI / 2);
      const ringMesh = new THREE.Mesh(ringGeom, markMaterial);
      ringMesh.position.y = yPos;
      tankGroup.add(ringMesh);
    });

    // D. pH Chemical Status Base Ring
    const phRingGeom = new THREE.TorusGeometry(tankRadius + 0.04, 0.025, 16, 48);
    phRingGeom.rotateX(Math.PI / 2);
    const phRingMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      roughness: 0.2
    });
    const phRing = new THREE.Mesh(phRingGeom, phRingMat);
    phRing.position.y = -tankHeight / 2 + 0.02;
    tankGroup.add(phRing);
    phRingRef.current = phRing;

    // E. Dynamic Water Fluid Column (Inside Glass)
    const waterHeight = tankHeight * 0.82;
    const waterRadius = tankRadius - 0.04;
    const waterGeometry = new THREE.CylinderGeometry(waterRadius, waterRadius, waterHeight, 36, 16, false);
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    const waterMesh = new THREE.Mesh(waterGeometry, waterMaterial);
    waterMesh.position.y = -tankHeight / 2 + waterHeight / 2;
    tankGroup.add(waterMesh);
    waterMeshRef.current = waterMesh;

    // F. Top Water Meniscus Surface Disk
    const surfaceGeom = new THREE.CircleGeometry(waterRadius, 32);
    surfaceGeom.rotateX(-Math.PI / 2);
    const surfaceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide
    });
    const surfaceMesh = new THREE.Mesh(surfaceGeom, surfaceMat);
    surfaceMesh.position.y = -tankHeight / 2 + waterHeight;
    tankGroup.add(surfaceMesh);
    waterSurfaceRef.current = surfaceMesh;

    // G. Dissolved Solids (TDS) Particle Cloud inside water
    const particleCount = 200;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = Math.sqrt(Math.random()) * (waterRadius - 0.1);
      const theta = Math.random() * Math.PI * 2;
      particlePositions[i * 3] = r * Math.cos(theta);
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * (waterHeight - 0.2);
      particlePositions[i * 3 + 2] = r * Math.sin(theta);
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.035,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending
    });
    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.position.y = waterMesh.position.y;
    tankGroup.add(particles);
    particlesRef.current = particles;

    // ─── INTERACTIVE ROTATION HANDLERS ────────────────
    const handlePointerDown = (e) => {
      controlsRef.current.isDragging = true;
      controlsRef.current.prevX = e.clientX || (e.touches && e.touches[0].clientX);
      controlsRef.current.prevY = e.clientY || (e.touches && e.touches[0].clientY);
    };

    const handlePointerMove = (e) => {
      if (!controlsRef.current.isDragging) return;
      const clientX = e.clientX || (e.touches && e.touches[0].clientX);
      const clientY = e.clientY || (e.touches && e.touches[0].clientY);
      const deltaX = clientX - controlsRef.current.prevX;
      const deltaY = clientY - controlsRef.current.prevY;
      controlsRef.current.prevX = clientX;
      controlsRef.current.prevY = clientY;

      controlsRef.current.rotY += deltaX * 0.008;
      controlsRef.current.rotX = Math.max(-0.4, Math.min(0.6, controlsRef.current.rotX + deltaY * 0.008));
    };

    const handlePointerUp = () => {
      controlsRef.current.isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener("mousedown", handlePointerDown);
    dom.addEventListener("mousemove", handlePointerMove);
    window.addEventListener("mouseup", handlePointerUp);
    dom.addEventListener("touchstart", handlePointerDown, { passive: true });
    dom.addEventListener("touchmove", handlePointerMove, { passive: true });
    window.addEventListener("touchend", handlePointerUp);

    // ─── RESIZE LISTENER ─────────────────────────────
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // ─── ANIMATION LOOP ──────────────────────────────
    let clock = new THREE.Clock();

    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Gentle auto-rotation when user is not manually rotating
      if (autoRotateRef.current && !controlsRef.current.isDragging) {
        controlsRef.current.rotY += 0.005;
      }

      tankGroup.rotation.y = controlsRef.current.rotY;
      tankGroup.rotation.x = controlsRef.current.rotX;

      // Subtle water meniscus floating motion
      if (waterSurfaceRef.current) {
        waterSurfaceRef.current.position.y = (-tankHeight / 2 + waterHeight) + Math.sin(elapsedTime * 1.8) * 0.015;
      }

      // Gentle drift of dissolved solids particles
      if (particlesRef.current) {
        const positions = particlesRef.current.geometry.attributes.position.array;
        for (let i = 1; i < positions.length; i += 3) {
          positions[i] += Math.sin(elapsedTime + i) * 0.001;
        }
        particlesRef.current.geometry.attributes.position.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    // ─── CLEANUP ON UNMOUNT ──────────────────────────
    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
      window.removeEventListener("resize", handleResize);
      dom.removeEventListener("mousedown", handlePointerDown);
      dom.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handlePointerUp);
      dom.removeEventListener("touchstart", handlePointerDown);
      dom.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("touchend", handlePointerUp);

      // Recursive disposal of geometries, materials, textures
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (container.contains(dom)) container.removeChild(dom);
    };
  }, []);

  // 2. Real-time Reactive Updates for Sensor Parameters (Water Clarity, Glow, Particle Density, pH Ring)
  useEffect(() => {
    const { ph, turbidity, tds, temperature } = activeData;

    // A. Turbidity Controls Water Clarity & Opacity
    // Turbidity < 1.0 NTU: Crystalline cyan transparency.
    // Turbidity > 5.0 NTU: Murky amber/brownish suspended particulate hue with high opacity.
    if (waterMeshRef.current) {
      let fluidColor;
      let opacity;

      if (turbidity <= 1.0) {
        // Crystal clean drinking water
        fluidColor = new THREE.Color(0x06b6d4); // Cyan
        opacity = 0.52;
      } else if (turbidity <= 5.0) {
        // Moderate particulate cloudiness
        fluidColor = new THREE.Color(0x14b8a6); // Teal
        opacity = 0.68;
      } else if (turbidity <= 15.0) {
        // Elevated sediment / murky
        fluidColor = new THREE.Color(0xb45309); // Amber brown
        opacity = 0.82;
      } else {
        // Heavily polluted / effluent
        fluidColor = new THREE.Color(0x78350f); // Dark muddy amber
        opacity = 0.92;
      }

      // Blend subtle pH acidity/alkalinity tint into fluid
      if (ph < 6.0) {
        fluidColor.lerp(new THREE.Color(0xef4444), 0.35); // Acidic reddish tint
      } else if (ph > 9.0) {
        fluidColor.lerp(new THREE.Color(0x8b5cf6), 0.35); // Alkaline purplish tint
      }

      waterMeshRef.current.material.color = fluidColor;
      waterMeshRef.current.material.opacity = opacity;
      waterMeshRef.current.material.wireframe = wireframeMode;

      if (waterSurfaceRef.current) {
        waterSurfaceRef.current.material.color = fluidColor.clone().offsetHSL(0, 0, 0.1);
        waterSurfaceRef.current.material.opacity = Math.min(1.0, opacity + 0.1);
        waterSurfaceRef.current.material.wireframe = wireframeMode;
      }
    }

    // B. Temperature Controls Thermal Glow Inside Tank
    // Cool (<22°C): Cyan blue glow
    // Optimal (22-26°C): Mild teal illumination
    // High (>28°C): Warm orange/amber thermal emission
    if (thermalLightRef.current) {
      let thermalColor;
      let intensity;

      if (temperature < 20.0) {
        thermalColor = new THREE.Color(0x38bdf8); // Cool blue
        intensity = 1.6;
      } else if (temperature <= 26.0) {
        thermalColor = new THREE.Color(0x22d3ee); // Nominal cyan
        intensity = 2.0;
      } else if (temperature <= 30.0) {
        thermalColor = new THREE.Color(0xfbbf24); // Warm amber
        intensity = 2.6;
      } else {
        thermalColor = new THREE.Color(0xf97316); // Hot thermal orange
        intensity = 3.5;
      }

      thermalLightRef.current.color = thermalColor;
      thermalLightRef.current.intensity = intensity;
    }

    // C. TDS Controls Dissolved Solids Particle Size & Opacity
    if (particlesRef.current) {
      // Scale particle visual prominence with TDS
      const tdsNormalized = Math.min(1.0, tds / 1000.0);
      particlesRef.current.material.size = 0.02 + tdsNormalized * 0.05;
      particlesRef.current.material.opacity = 0.25 + tdsNormalized * 0.65;
      particlesRef.current.material.color = tds > 500 ? new THREE.Color(0xfde047) : new THREE.Color(0xffffff);
    }

    // D. pH Chemical Status Base Ring Indicator
    if (phRingRef.current) {
      let ringColor;
      if (ph < 6.5) {
        ringColor = new THREE.Color(0xef4444); // Acidic Red
      } else if (ph <= 8.5) {
        ringColor = new THREE.Color(0x10b981); // Neutral Safe Green
      } else {
        ringColor = new THREE.Color(0xa855f7); // Alkaline Purple
      }
      phRingRef.current.material.color = ringColor;
      phRingRef.current.material.emissive = ringColor;
    }
  }, [activeData, wireframeMode]);

  // Visual description helpers
  const clarityLabel = useMemo(() => {
    if (activeData.turbidity <= 1.0) return { text: "Crystal Clear", color: "text-cyan-400 bg-cyan-950/40 border-cyan-700/60" };
    if (activeData.turbidity <= 5.0) return { text: "Permissible Clarity", color: "text-teal-400 bg-teal-950/40 border-teal-700/60" };
    if (activeData.turbidity <= 10.0) return { text: "Elevated Particulate", color: "text-amber-400 bg-amber-950/40 border-amber-700/60" };
    return { text: "Heavily Turbid", color: "text-red-400 bg-red-950/40 border-red-700/60" };
  }, [activeData.turbidity]);

  const thermalLabel = useMemo(() => {
    if (activeData.temperature < 20.0) return { text: "Cool State", color: "text-blue-400" };
    if (activeData.temperature <= 26.0) return { text: "Nominal Temperature", color: "text-emerald-400" };
    if (activeData.temperature <= 30.0) return { text: "Warm State", color: "text-amber-400" };
    return { text: "Elevated Thermal State", color: "text-red-400" };
  }, [activeData.temperature]);

  return (
    <div className="rounded-none p-6 sm:p-7 bg-slate-900/40 border border-slate-800/60 backdrop-blur-2xl shadow-2xl space-y-4 relative overflow-hidden flex flex-col">
      {/* Decorative ambient background */}
      <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-500/5 rounded-none blur-3xl pointer-events-none" />

      {/* Header Deck */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-none bg-cyan-950/70 border border-cyan-800/70 text-cyan-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-[0_0_10px_rgba(6,182,212,0.15)]">
              <Rotate3d size={14} className="text-cyan-400 animate-spin" />
              Digital Twin 3D
            </span>
            {activeData.isSimulated ? (
              <span className="px-3 py-1 rounded-none bg-amber-950/60 border border-amber-600/60 text-amber-300 text-xs font-bold font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-none bg-amber-400 animate-ping" />
                SIMULATION: {activeData.presetName}
              </span>
            ) : (
              <span className="px-3 py-1 rounded-none bg-emerald-950/60 border border-emerald-700/60 text-emerald-400 text-xs font-bold font-mono flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-none bg-emerald-400 animate-pulse" />
                LIVE HARDWARE TELEMETRY
              </span>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2 pt-1.5">
            INTERACTIVE 3D WATER TANK DIGITAL TWIN
          </h2>
          <p className="text-xs text-slate-400">
            Real-time physical-chemical hydrodynamic response • Drag to rotate in 3D space
          </p>
        </div>

        {/* Toolbar Controls */}
        {showControls && (
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAutoRotate(!autoRotate)}
              className={`px-3 py-1.5 rounded-none border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                autoRotate
                  ? "bg-cyan-950/60 border-cyan-700 text-cyan-300"
                  : "bg-slate-800/60 border-slate-700 text-slate-400"
              }`}
              title="Toggle continuous orbital rotation"
            >
              <Rotate3d size={13} className={autoRotate ? "animate-spin" : ""} />
              <span>{autoRotate ? "Orbiting" : "Paused"}</span>
            </button>

            <button
              type="button"
              onClick={() => setWireframeMode(!wireframeMode)}
              className={`px-3 py-1.5 rounded-none border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                wireframeMode
                  ? "bg-purple-950/60 border-purple-700 text-purple-300"
                  : "bg-slate-800/60 border-slate-700 text-slate-400"
              }`}
              title="Toggle fluid mesh wireframe"
            >
              <Layers size={13} />
              <span>{wireframeMode ? "Mesh" : "Solid"}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main 3D Canvas Container */}
      <div className="relative w-full rounded-none bg-slate-950/60 border border-slate-800/80 overflow-hidden flex items-center justify-center">
        {/* Three.js Canvas mount */}
        <div 
          ref={containerRef} 
          className={`w-full ${height} cursor-grab active:cursor-grabbing select-none`}
        />

        {/* Floating Parameter HUD Badges (Top-Left overlay) */}
        <div className="absolute top-4 left-4 space-y-2 pointer-events-none">
          <div className="p-3 rounded-none bg-slate-950/80 border border-slate-800/80 backdrop-blur-md shadow-lg space-y-1.5 max-w-xs">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
              <span>Digital Twin State</span>
              <span className={`px-2 py-0.5 rounded-none border text-[9px] font-mono font-bold ${clarityLabel.color}`}>
                {clarityLabel.text}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
              <div>
                <span className="text-[10px] text-slate-500 block">pH Index</span>
                <span className="font-bold text-cyan-400">{activeData.ph.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Turbidity</span>
                <span className="font-bold text-teal-400">{activeData.turbidity.toFixed(2)} NTU</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">TDS</span>
                <span className="font-bold text-emerald-400">{activeData.tds} mg/L</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">Temperature</span>
                <span className="font-bold text-orange-400">{activeData.temperature.toFixed(1)}°C</span>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Legend / Visual Guide (Bottom-Right overlay) */}
        <div className="absolute bottom-4 right-4 pointer-events-none hidden sm:block">
          <div className="p-2.5 rounded-none bg-slate-950/80 border border-slate-800/80 backdrop-blur-md text-[10px] space-y-1 text-slate-300">
            <div className="flex items-center gap-1.5 font-bold text-slate-400">
              <Eye size={12} className="text-cyan-400" />
              <span>3D Visualization Legend</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-none bg-cyan-400" />
              <span>Clarity: Turbidity &amp; pH</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-none bg-amber-400" />
              <span>Thermal Glow: Temperature</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-none bg-white" />
              <span>Particles: Total Dissolved Solids</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scientific Safety Notice Footer */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Info size={13} className="text-cyan-400 shrink-0" />
          <span>Thermal state: <strong className={thermalLabel.color}>{thermalLabel.text}</strong> ({activeData.temperature.toFixed(1)}°C)</span>
        </span>
        <span className="text-[10px] text-slate-500 italic">
          * Clear water does not guarantee microbiological potability without laboratory testing.
        </span>
      </div>
    </div>
  );
}

