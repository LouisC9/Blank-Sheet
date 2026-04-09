import React, { useEffect, useRef } from 'react';
import { CANVAS_WIDTH, CANVAS_HEIGHT, CONFIG, COLORS } from '../constants';
import { InputState, PlayerState } from '../types';

// --- Types & Interfaces for Visuals ---

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface VisualState {
  particles: Particle[];
  walkCycle: number;
  runTimer: number; // For "tension" build up
  shakeTimer: number;
  shakeIntensity: number;
  wasGrounded: boolean;
  hintOpacity: number;
  zenMode: number; // 0 to 1
}

interface Level1Props {
  onLevelCleared: () => void;
}

const LEVEL_LENGTH = 2000; // Soft limit for the tunnel

const Level1: React.FC<Level1Props> = ({ onLevelCleared }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Game Logic Refs
  const requestRef = useRef<number>(0);
  const previousTimeRef = useRef<number>(0);
  const isClearedRef = useRef<boolean>(false);
  
  // Audio Context Ref (Lazy initialized)
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playerRef = useRef<PlayerState>({
    position: { x: 100, y: CONFIG.floorY - 64 },
    velocity: { x: 0, y: 0 },
    isGrounded: true,
    facingRight: true,
    isIdle: true,
    idleTimer: 0,
  });

  const inputsRef = useRef<InputState>({
    left: false,
    right: false,
    jump: false,
  });
  
  const cameraXRef = useRef<number>(0);

    // Visual State Refs (Animation, Particles, etc.)
    const visualRef = useRef<VisualState>({
      particles: [],
      walkCycle: 0,
      runTimer: 0,
      shakeTimer: 0,
      shakeIntensity: 0,
      wasGrounded: true,
      hintOpacity: 1, // Start fully visible
      zenMode: 0,
    });

  // --- Audio System (Synthetic) ---
  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        audioCtxRef.current = new AudioContext();
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  };

  const playSound = (type: 'step' | 'land' | 'jump') => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    try {
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'step') {
        // High, short noise-like burst
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.05);
        gain.gain.setValueAtTime(0.05, t); 
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
      } else if (type === 'land') {
        // Lower thud
        osc.type = 'square';
        osc.frequency.setValueAtTime(80, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
      } else if (type === 'jump') {
        // Rising pew
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.linearRampToValueAtTime(300, t + 0.1);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
      }
    } catch (e) {
      // Ignore audio errors
    }
  };

  // --- Input Handling ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      initAudio(); // Try to wake up audio context
      if (isClearedRef.current) return;
      
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': inputsRef.current.left = true; break;
        case 'ArrowRight': case 'KeyD': inputsRef.current.right = true; break;
        case 'Space': case 'ArrowUp': case 'KeyW': inputsRef.current.jump = true; break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': inputsRef.current.left = false; break;
        case 'ArrowRight': case 'KeyD': inputsRef.current.right = false; break;
        case 'Space': case 'ArrowUp': case 'KeyW': inputsRef.current.jump = false; break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // --- Particle System ---
  const spawnDust = (x: number, y: number, count: number) => {
    const particles = visualRef.current.particles;
    for (let i = 0; i < count; i++) {
      particles.push({
        id: Math.random(),
        x: x + (Math.random() * 20 - 10),
        y: y,
        vx: (Math.random() * 2 - 1),
        vy: (Math.random() * -1 - 0.5),
        life: 1.0,
        maxLife: 1.0,
        color: Math.random() > 0.5 ? '#94a3b8' : '#cbd5e1',
        size: Math.random() * 4 + 2,
      });
    }
  };

  // --- Main Update Loop ---
  const update = (time: number) => {
    if (previousTimeRef.current !== undefined) {
      const deltaTime = time - previousTimeRef.current;
      const dt = Math.min(deltaTime, 50); // Cap delta time

      const player = playerRef.current;
      const inputs = inputsRef.current;
      const visual = visualRef.current;

      // Update Hint Opacity
      if (time > 4000) {
        visual.hintOpacity = Math.max(0, visual.hintOpacity - 0.01);
      }

      if (!isClearedRef.current) {
        // --- Physics ---
        
      // Horizontal Movement (改成先算方向)
      let move = 0;
      if (inputs.left) move -= 1;
      if (inputs.right) move += 1;

      if (move === 0) {
        // 沒有按任何左右鍵 → 快速減速 / 停下
        player.velocity.x *= 0.6; // 比原本 friction 更快一點
        if (Math.abs(player.velocity.x) < 0.05) {
          player.velocity.x = 0;
        }
      } else {
        // 有按方向 → 直接朝那個方向給速度（比較「乾脆」）
        player.velocity.x = move * 2.0; // 你可以調 2.0 大小來調跑步速度
        player.facingRight = move > 0;
      }
      
        // Jump
        if (inputs.jump && player.isGrounded) {
          player.velocity.y = CONFIG.jumpForce;
          player.isGrounded = false;
          spawnDust(player.position.x + 32, CONFIG.floorY, 5);
          playSound('jump');
        }

        // Gravity
        player.velocity.y += CONFIG.gravity;

        // Apply Velocity
        player.position.x += player.velocity.x;
        player.position.y += player.velocity.y;

        // Walk Cycle Logic (for animation)
        if (Math.abs(player.velocity.x) > 0.1 && player.isGrounded) {
           visual.walkCycle += Math.abs(player.velocity.x) * 0.8;
           // Footstep Sound Trigger
           if (Math.floor(visual.walkCycle) % 15 === 0 && Math.floor(visual.walkCycle) > 0) {
              playSound('step');
           }
        } else {
           if (player.isGrounded) visual.walkCycle = 0;
        }

        // Floor Collision
        if (player.position.y >= CONFIG.floorY - 64) {
          player.position.y = CONFIG.floorY - 64;
          player.velocity.y = 0;
          player.isGrounded = true;
          
          // Landing Logic
          if (!visual.wasGrounded) {
            spawnDust(player.position.x + 32, CONFIG.floorY, 8);
            playSound('land');
            // Slight visual shake for impact
            visual.shakeTimer = 100;
            visual.shakeIntensity = 2;
          }
        } else {
          player.isGrounded = false;
        }
        visual.wasGrounded = player.isGrounded;

        // World Bounds
        if (player.position.x < 0) {
          player.position.x = 0;
          player.velocity.x = 0;
        }

        // Screen Shake Decay
        if (visual.shakeTimer > 0) {
            visual.shakeTimer -= dt;
        } else {
            visual.shakeIntensity = 0;
        }

        // --- Idle Logic (Core Mechanic) ---
        const isStill = Math.abs(player.velocity.x) < 0.1;
        
        if (isStill && player.isGrounded) {
          if (!player.isIdle) {
            player.isIdle = true;
          }
          player.idleTimer += dt;
          visual.runTimer = 0; // Reset run tension
          
          // Zen Mode Progress
          if (player.idleTimer > 2000) {
            visual.zenMode = Math.min(1, (player.idleTimer - 2000) / (CONFIG.idleThreshold - 2000));
          }
        } else {
          player.isIdle = false;
          player.idleTimer = 0;
          visual.zenMode = 0;
          
          if (Math.abs(player.velocity.x) > 1) {
              visual.runTimer += dt;
          }
        }

        // --- Win Condition ---
        if (player.idleTimer >= CONFIG.idleThreshold) {
          isClearedRef.current = true;
          onLevelCleared();
        }
      }

      // --- Particles Update ---
      for (let i = visual.particles.length - 1; i >= 0; i--) {
        const p = visual.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.05;
        if (p.life <= 0) {
            visual.particles.splice(i, 1);
        }
      }

      // --- Camera ---
      const targetCamX = player.position.x - CANVAS_WIDTH / 2 + 32;
      cameraXRef.current += (targetCamX - cameraXRef.current) * 0.1;
      if (cameraXRef.current < 0) cameraXRef.current = 0;

      render(time);
    }
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(update);
  };

  // --- Rendering ---
  const render = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const player = playerRef.current;
    const visual = visualRef.current;
    
    // Apply Shake
    let shakeX = 0;
    let shakeY = 0;
    if (visual.shakeTimer > 0) {
        shakeX = (Math.random() - 0.5) * visual.shakeIntensity;
        shakeY = (Math.random() - 0.5) * visual.shakeIntensity;
    }
    
    const cameraX = Math.floor(cameraXRef.current);

    // Clear
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Draw Background
    drawBackground(ctx, cameraX, player.idleTimer, time, visual.runTimer);

    // 2. Draw Floor
    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(0, CONFIG.floorY, CANVAS_WIDTH, CANVAS_HEIGHT - CONFIG.floorY);
    ctx.fillStyle = COLORS.floorHighlight;
    ctx.fillRect(0, CONFIG.floorY, CANVAS_WIDTH, 4);

    // 3. Draw Particles (Behind Player)
    visual.particles.forEach(p => {
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        const screenX = p.x - cameraX;
        if (screenX > -10 && screenX < CANVAS_WIDTH + 10) {
            ctx.fillRect(screenX, p.y, p.size, p.size);
        }
    });
    ctx.globalAlpha = 1.0;

    // 4. Draw Player
    const drawX = player.position.x - cameraX;
    const drawY = player.position.y;
    drawPlayer(ctx, drawX, drawY, player, visual);

    // 5. Feedback Bubbles
    if (!isClearedRef.current) {
        // Idle bubbles
        if (player.idleTimer > 2000) {
            const isLightbulb = player.idleTimer > 7000;
            drawIdleBubble(ctx, drawX, drawY, player.idleTimer, isLightbulb);
        }
    }
    
    ctx.restore(); // Undo shake

    // 6. Lighting/Overlay
    drawOverlays(ctx, player.idleTimer, visual.runTimer, visual.zenMode);

    // 7. HUD
    drawHUD(ctx, visual.hintOpacity);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  });

  return (
    <div className="relative rounded-lg overflow-hidden shadow-2xl border-4 border-slate-700">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="block bg-slate-900"
      />
    </div>
  );
};

// --- Sub-Drawing Functions ---

function drawBackground(ctx: CanvasRenderingContext2D, cameraX: number, idleTimer: number, globalTime: number, runTimer: number) {
  // Base Wall Gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.floorY);
  gradient.addColorStop(0, COLORS.bgTop);
  gradient.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Determine viewport columns
  const TILE_WIDTH = 400;
  const startCol = Math.floor(cameraX / TILE_WIDTH);
  const endCol = startCol + (CANVAS_WIDTH / TILE_WIDTH) + 1;

  for (let i = startCol; i <= endCol; i++) {
    const x = (i * TILE_WIDTH) - cameraX;
    const type = Math.abs(i) % 4; 
    const groundY = CONFIG.floorY;

    // Ceiling Lights
    const flicker = (Math.sin(globalTime / 200 + i) > 0.98); 
    const isPulsing = Math.sin(globalTime / 500) * 0.2 + 0.8;
    
    ctx.fillStyle = flicker ? '#4b5563' : `rgba(254, 243, 199, ${isPulsing})`; 
    ctx.fillRect(x + 50, 50, 100, 10);
    
    if (!flicker) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.beginPath();
        ctx.moveTo(x + 50, 60);
        ctx.lineTo(x + 150, 60);
        ctx.lineTo(x + 180, 250);
        ctx.lineTo(x + 20, 250);
        ctx.fill();
    }

    if (type === 0) {
      // Desk with Animated Monitor
      ctx.fillStyle = '#475569'; 
      ctx.fillRect(x + 100, groundY - 60, 10, 60);
      ctx.fillRect(x + 200, groundY - 60, 10, 60);
      ctx.fillStyle = '#cbd5e1'; 
      ctx.fillRect(x + 80, groundY - 60, 150, 10);
      
      // Monitor
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(x + 120, groundY - 120, 70, 50);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(x + 125, groundY - 115, 60, 40);
      
      // Code Animation
      ctx.fillStyle = '#ffffff';
      const lines = Math.floor((globalTime / 200) % 3);
      if (lines === 0) {
          ctx.fillRect(x + 128, groundY - 110, 30, 2);
          ctx.fillRect(x + 128, groundY - 105, 20, 2);
      } else if (lines === 1) {
          ctx.fillRect(x + 128, groundY - 110, 30, 2);
          ctx.fillRect(x + 128, groundY - 105, 20, 2);
          ctx.fillRect(x + 128, groundY - 100, 40, 2);
      } else {
          ctx.fillRect(x + 128, groundY - 110, 30, 2);
          ctx.fillRect(x + 128, groundY - 105, 20, 2);
          ctx.fillRect(x + 128, groundY - 100, 40, 2);
          ctx.fillRect(x + 128, groundY - 95, 25, 2);
      }
      
      // Blinking Cursor
      if (Math.floor(globalTime / 500) % 2 === 0) {
           ctx.fillStyle = '#bef264';
           ctx.fillRect(x + 175, groundY - 95, 4, 4);
      }

    } else if (type === 1) {
      // Whiteboard
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(x + 50, groundY - 150, 100, 120);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 55, groundY - 145, 90, 80);
      
      // Diagrams
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x + 100, groundY - 115, 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(x + 60, groundY - 135, 30, 4);

    } else if (type === 2) {
      // Coffee Corner & Water
      ctx.fillStyle = '#78350f';
      ctx.fillRect(x + 180, groundY - 50, 80, 50);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 190, groundY - 80, 30, 30);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x + 200, groundY - 65, 10, 5); 
      
      // Steam
      if (Math.sin(globalTime / 300 + i) > 0.5) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
          const steamY = groundY - 90 - (Math.abs(Math.sin(globalTime / 400)) * 10);
          ctx.beginPath();
          ctx.arc(x + 205, steamY, 3, 0, Math.PI * 2);
          ctx.fill();
      }

      // Water Dispenser
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(x + 240, groundY - 90, 20, 40); 
      ctx.fillStyle = '#38bdf8'; 
      ctx.beginPath();
      ctx.arc(x + 250, groundY - 100, 10, 0, Math.PI * 2);
      ctx.fill();
      if (Math.random() > 0.99) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + 248, groundY - 105, 4, 4);
      }

    } else {
      // Desk with NPC Silhouette
      ctx.fillStyle = '#475569'; 
      ctx.fillRect(x + 60, groundY - 60, 120, 60);
      
      ctx.fillStyle = '#334155'; // NPC
      const frame = Math.floor(globalTime / 400) % 2;
      const headY = frame === 0 ? groundY - 95 : groundY - 93;
      
      ctx.beginPath();
      ctx.moveTo(x + 100, groundY - 60);
      ctx.lineTo(x + 140, groundY - 60);
      ctx.lineTo(x + 130, groundY - 90);
      ctx.lineTo(x + 110, groundY - 90);
      ctx.fill();
      
      ctx.beginPath();
      ctx.arc(x + 120, headY, 12, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x + 125, groundY - 80);
      ctx.lineTo(x + 145, groundY - 65 + (frame * 2)); 
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, x: number, y: number, player: PlayerState, visual: VisualState) {
  const w = 64;
  const h = 64;
  
  // Calculate center of the sprite
  const centerX = x + w / 2;
  const centerY = y + h / 2;

  ctx.save();
  
  // 1. Translate to Center
  ctx.translate(centerX, centerY);

  // 2. Flip X axis if facing Left
  if (!player.facingRight) {
    ctx.scale(-1, 1);
  }

  // 3. Animation offsets (Bounce only, no rotation)
  let bounceY = 0;
  let legOffset = 0;

  if (player.isIdle && player.isGrounded) {
    // Idle breathing
    bounceY = Math.sin(Date.now() / 300) * 1; 
  }

  if (!player.isIdle && player.isGrounded) {
    // Walk bob
    const cycle = Math.sin(visual.walkCycle);
    bounceY = Math.abs(cycle) * 2; 
    legOffset = cycle * 6;
  }
  
  // Draw relative to center. Top-left is (-32, -32) relative to current origin
  const lx = -w / 2;
  const ly = -h / 2 + bounceY; 

  // --- Draw Xiao Parts ---

  // Backpack (Yellow) - Drawn first (behind)
  ctx.fillStyle = COLORS.backpack;
  ctx.fillRect(lx + 10, ly + 25, 20, 30);

  // Legs (Red)
  ctx.fillStyle = COLORS.shoes;
  if (!player.isGrounded) {
      // Jump: Standard platformer jump (legs slightly apart, no tuck)
      ctx.fillRect(lx + 20, ly + 60, 10, 8); // Back
      ctx.fillRect(lx + 34, ly + 58, 10, 8); // Front
  } else if (!player.isIdle) {
      // Run: Scissor legs
      ctx.fillRect(lx + 22 - legOffset, ly + 60, 10, 4); 
      ctx.fillRect(lx + 32 + legOffset, ly + 60, 10, 4); 
  } else {
      // Stand
      ctx.fillRect(lx + 20, ly + 60, 10, 4); 
      ctx.fillRect(lx + 34, ly + 60, 10, 4); 
  }

  // Body/Shirt (Blue)
  ctx.fillStyle = COLORS.shirt;
  ctx.fillRect(lx + 20, ly + 25, 24, 25);
  
  // Pants (Dark Slate)
  ctx.fillStyle = COLORS.pants;
  ctx.fillRect(lx + 20, ly + 50, 24, 14);

  // Head (Skin)
  ctx.fillStyle = COLORS.skin;
  ctx.fillRect(lx + 12, ly, 40, 35); 

  // Hair (Dark Blue)
  ctx.fillStyle = COLORS.hair;
  ctx.fillRect(lx + 10, ly - 5, 44, 15); 
  ctx.fillRect(lx + 8, ly, 10, 35); 
  ctx.fillRect(lx + 46, ly, 6, 20); 

  // Eyes
  ctx.fillStyle = '#000000';
  if (player.idleTimer > 8000) { // Zen Mode
    ctx.fillRect(lx + 28, ly + 18, 6, 2);
    ctx.fillRect(lx + 40, ly + 18, 6, 2);
  } else {
    // Blinking
    if (Math.random() > 0.02) {
        ctx.fillRect(lx + 28, ly + 15, 4, 6);
        ctx.fillRect(lx + 40, ly + 15, 4, 6);
    } else {
        ctx.fillRect(lx + 28, ly + 18, 4, 2);
        ctx.fillRect(lx + 40, ly + 18, 4, 2);
    }
  }

  // Name Tag
  ctx.fillStyle = COLORS.nameTag;
  ctx.fillRect(lx + 34, ly + 35, 8, 5);

  ctx.restore();
}

function drawIdleBubble(ctx: CanvasRenderingContext2D, x: number, y: number, idleTimer: number, isLightbulb: boolean) {
    const bubbleX = x + 48;
    const bubbleY = y - 30 + (Math.sin(Date.now()/300)*2); 
    
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.ellipse(bubbleX, bubbleY, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(bubbleX - 5, bubbleY + 14);
    ctx.lineTo(bubbleX - 15, bubbleY + 24);
    ctx.lineTo(bubbleX + 2, bubbleY + 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';

    if (isLightbulb) {
        ctx.font = '24px serif'; 
        ctx.fillText('💡', bubbleX, bubbleY + 2);
    } else {
        const dots = Math.floor(Date.now() / 500) % 4;
        let text = "";
        if (dots === 0) text = ".";
        if (dots === 1) text = "..";
        if (dots >= 2) text = "...";
        
        ctx.font = '20px monospace';
        ctx.fillText(text, bubbleX, bubbleY);
    }
}


function drawOverlays(ctx: CanvasRenderingContext2D, idleTimer: number, runTimer: number, zenMode: number) {
    if (zenMode > 0) {
        // Peaceful blue/white glow
        ctx.fillStyle = `rgba(186, 230, 253, ${zenMode * 0.3})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        // Vignette
        const grad = ctx.createRadialGradient(CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 100, CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 600);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, `rgba(255,255,255,${zenMode * 0.5})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    if (idleTimer > 1000 && zenMode === 0) {
        const darkness = Math.min((idleTimer - 1000) / 9000, 1) * 0.4;
        ctx.fillStyle = `rgba(0, 0, 0, ${darkness})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    
    if (runTimer > 3000) {
        const tension = Math.min((runTimer - 3000) / 5000, 0.2);
        const gradient = ctx.createRadialGradient(
            CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 200, 
            CANVAS_WIDTH/2, CANVAS_HEIGHT/2, 500
        );
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, `rgba(50, 20, 20, ${tension})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
}

function drawHUD(ctx: CanvasRenderingContext2D, hintOpacity: number) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; 
    ctx.beginPath();
    ctx.roundRect(20, 20, 320, 40, 8);
    ctx.fill();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Stage 1 - Endless Tunnel', 35, 42);

    if (hintOpacity > 0) {
        ctx.save();
        ctx.globalAlpha = hintOpacity;
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Sometimes, not moving is also a choice.', CANVAS_WIDTH / 2, 100);
        ctx.restore();
    }
}

export default Level1;