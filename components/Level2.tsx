import React, { useEffect, useRef, useState } from 'react';
import { CANVAS_WIDTH, CANVAS_HEIGHT, CONFIG, COLORS } from '../constants';
import { InputState, PlayerState } from '../types';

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

interface NPC {
  x: number;
  y: number;
  name: string;
  dialogue: string[];
  hasKey: boolean;
  isInteracted: boolean;
}

interface VisualState {
  particles: Particle[];
  walkCycle: number;
  shakeTimer: number;
  shakeIntensity: number;
  wasGrounded: boolean;
  hintOpacity: number;
}

interface Level2Props {
  onLevelCleared: () => void;
}

const LEVEL_LENGTH = 1600;

const Level2: React.FC<Level2Props> = ({ onLevelCleared }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const previousTimeRef = useRef<number>(0);
  const isClearedRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [dialogue, setDialogue] = useState<string | null>(null);

  const playerRef = useRef<PlayerState>({
    position: { x: 100, y: CONFIG.floorY - 64 },
    velocity: { x: 0, y: 0 },
    isGrounded: true,
    facingRight: true,
    isIdle: true,
    idleTimer: 0,
    hasKey: false,
  });

  const inputsRef = useRef<InputState>({
    left: false,
    right: false,
    jump: false,
    interact: false,
  });

  const cameraXRef = useRef<number>(0);

  const visualRef = useRef<VisualState>({
    particles: [],
    walkCycle: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    wasGrounded: true,
    hintOpacity: 1,
  });

  const npcsRef = useRef<NPC[]>([
    {
      x: 800,
      y: CONFIG.floorY - 64,
      name: 'Senior Dev',
      dialogue: [
        "Oh, you're the new intern?",
        "Lost in the codebase? Don't worry, we all were.",
        "Here's the access card for the server room.",
        "Remember: It's okay to ask questions!"
      ],
      hasKey: true,
      isInteracted: false,
    }
  ]);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) audioCtxRef.current = new AudioContext();
    }
    if (audioCtxRef.current?.state === 'suspended') audioCtxRef.current.resume();
  };

  const playSound = (type: 'step' | 'land' | 'jump' | 'interact') => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'step') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, t);
      gain.gain.setValueAtTime(0.03, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.start(t);
      osc.stop(t + 0.05);
    } else if (type === 'land') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(60, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (type === 'jump') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, t);
      osc.frequency.linearRampToValueAtTime(400, t + 0.1);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.linearRampToValueAtTime(0, t + 0.1);
      osc.start(t);
      osc.stop(t + 0.1);
    } else if (type === 'interact') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.2);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t);
      osc.stop(t + 0.2);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      initAudio();
      if (isClearedRef.current) return;
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': inputsRef.current.left = true; break;
        case 'ArrowRight': case 'KeyD': inputsRef.current.right = true; break;
        case 'Space': case 'ArrowUp': case 'KeyW': inputsRef.current.jump = true; break;
        case 'KeyE': inputsRef.current.interact = true; break;
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft': case 'KeyA': inputsRef.current.left = false; break;
        case 'ArrowRight': case 'KeyD': inputsRef.current.right = false; break;
        case 'Space': case 'ArrowUp': case 'KeyW': inputsRef.current.jump = false; break;
        case 'KeyE': inputsRef.current.interact = false; break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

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
        color: '#94a3b8',
        size: Math.random() * 3 + 1,
      });
    }
  };

  const update = (time: number) => {
    const deltaTime = time - previousTimeRef.current;
    const dt = Math.min(deltaTime, 50);
    const player = playerRef.current;
    const inputs = inputsRef.current;
    const visual = visualRef.current;

    if (!isClearedRef.current) {
      // Physics
      let move = 0;
      if (inputs.left) move -= 1;
      if (inputs.right) move += 1;

      if (move === 0) {
        player.velocity.x *= 0.7;
        if (Math.abs(player.velocity.x) < 0.1) player.velocity.x = 0;
      } else {
        player.velocity.x = move * 3.5;
        player.facingRight = move > 0;
      }

      if (inputs.jump && player.isGrounded) {
        player.velocity.y = CONFIG.jumpForce;
        player.isGrounded = false;
        spawnDust(player.position.x + 32, CONFIG.floorY, 4);
        playSound('jump');
      }

      player.velocity.y += CONFIG.gravity;
      player.position.x += player.velocity.x;
      player.position.y += player.velocity.y;

      // Collision
      if (player.position.y >= CONFIG.floorY - 64) {
        player.position.y = CONFIG.floorY - 64;
        player.velocity.y = 0;
        player.isGrounded = true;
        if (!visual.wasGrounded) {
          spawnDust(player.position.x + 32, CONFIG.floorY, 6);
          playSound('land');
        }
      } else {
        player.isGrounded = false;
      }
      visual.wasGrounded = player.isGrounded;

      // Bounds & Door
      if (player.position.x < 0) player.position.x = 0;
      if (player.position.x > LEVEL_LENGTH - 100) {
        if (player.hasKey) {
          isClearedRef.current = true;
          onLevelCleared();
        } else {
          player.position.x = LEVEL_LENGTH - 100;
          player.velocity.x = 0;
          setDialogue("The door is locked. I need an access card.");
        }
      }

      // NPC Interaction
      npcsRef.current.forEach(npc => {
        const dist = Math.abs(player.position.x - npc.x);
        if (dist < 80) {
          if (inputs.interact && !npc.isInteracted) {
            npc.isInteracted = true;
            player.hasKey = npc.hasKey;
            playSound('interact');
            setDialogue(npc.dialogue.join(' '));
            setTimeout(() => setDialogue(null), 5000);
          }
        }
      });

      // Animation
      if (Math.abs(player.velocity.x) > 0.1 && player.isGrounded) {
        visual.walkCycle += Math.abs(player.velocity.x) * 0.1;
        if (Math.floor(visual.walkCycle * 10) % 20 === 0) playSound('step');
      }
    }

    // Particles
    for (let i = visual.particles.length - 1; i >= 0; i--) {
      const p = visual.particles[i];
      p.x += p.vx; p.y += p.vy; p.life -= 0.02;
      if (p.life <= 0) visual.particles.splice(i, 1);
    }

    // Camera
    const targetCamX = player.position.x - CANVAS_WIDTH / 2 + 32;
    cameraXRef.current += (targetCamX - cameraXRef.current) * 0.1;
    if (cameraXRef.current < 0) cameraXRef.current = 0;
    if (cameraXRef.current > LEVEL_LENGTH - CANVAS_WIDTH) cameraXRef.current = LEVEL_LENGTH - CANVAS_WIDTH;

    render(time);
    previousTimeRef.current = time;
    requestRef.current = requestAnimationFrame(update);
  };

  const render = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const player = playerRef.current;
    const cameraX = Math.floor(cameraXRef.current);

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Background
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Grid/Walls
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    for (let i = 0; i < LEVEL_LENGTH; i += 200) {
      const x = i - cameraX;
      if (x > -200 && x < CANVAS_WIDTH + 200) {
        // Wall panels
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, 0, 190, CONFIG.floorY);
        ctx.strokeRect(x, 0, 190, CONFIG.floorY);
        
        // Meeting Room Table
        if (i % 400 === 0) {
           ctx.fillStyle = '#475569';
           ctx.fillRect(x + 50, CONFIG.floorY - 40, 100, 10);
           ctx.fillRect(x + 60, CONFIG.floorY - 30, 5, 30);
           ctx.fillRect(x + 135, CONFIG.floorY - 30, 5, 30);
        }
      }
    }

    // Floor
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, CONFIG.floorY, CANVAS_WIDTH, CANVAS_HEIGHT - CONFIG.floorY);

    // Door at end
    const doorX = LEVEL_LENGTH - 50 - cameraX;
    ctx.fillStyle = player.hasKey ? '#10b981' : '#ef4444';
    ctx.fillRect(doorX, CONFIG.floorY - 150, 40, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px "Press Start 2P"';
    ctx.fillText('EXIT', doorX - 5, CONFIG.floorY - 160);

    // NPCs
    npcsRef.current.forEach(npc => {
      const nx = npc.x - cameraX;
      if (nx > -100 && nx < CANVAS_WIDTH + 100) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(nx, npc.y, 64, 64);
        ctx.fillStyle = '#ffffff';
        ctx.font = '8px "Press Start 2P"';
        ctx.fillText(npc.name, nx, npc.y - 10);
        if (Math.abs(player.position.x - npc.x) < 100) {
          ctx.fillText('[E] Talk', nx + 10, npc.y - 25);
        }
      }
    });

    // Particles
    visualRef.current.particles.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - cameraX, p.y, p.size, p.size);
    });
    ctx.globalAlpha = 1;

    // Player
    drawPlayer(ctx, player.position.x - cameraX, player.position.y, player);

    // HUD
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(20, 20, 250, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = '10px "Press Start 2P"';
    ctx.fillText('Stage 2 - The Maze', 30, 40);
    if (player.hasKey) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('KEY OBTAINED', 30, 65);
    }
  };

  const drawPlayer = (ctx: CanvasRenderingContext2D, x: number, y: number, player: PlayerState) => {
    const w = 64;
    const h = 64;
    const centerX = x + w / 2;
    const centerY = y + h / 2;

    ctx.save();
    ctx.translate(centerX, centerY);
    if (!player.facingRight) ctx.scale(-1, 1);

    let bounceY = Math.sin(Date.now() / 300) * 1;
    let legOffset = 0;
    if (Math.abs(player.velocity.x) > 0.1) {
      const cycle = Math.sin(visualRef.current.walkCycle * 10);
      bounceY = Math.abs(cycle) * 2;
      legOffset = cycle * 6;
    }

    const lx = -w / 2;
    const ly = -h / 2 + bounceY;

    // Backpack
    ctx.fillStyle = COLORS.backpack;
    ctx.fillRect(lx + 10, ly + 25, 20, 30);

    // Legs
    ctx.fillStyle = COLORS.shoes;
    if (!player.isGrounded) {
      ctx.fillRect(lx + 20, ly + 60, 10, 8);
      ctx.fillRect(lx + 34, ly + 58, 10, 8);
    } else if (Math.abs(player.velocity.x) > 0.1) {
      ctx.fillRect(lx + 22 - legOffset, ly + 60, 10, 4);
      ctx.fillRect(lx + 32 + legOffset, ly + 60, 10, 4);
    } else {
      ctx.fillRect(lx + 20, ly + 60, 10, 4);
      ctx.fillRect(lx + 34, ly + 60, 10, 4);
    }

    // Body
    ctx.fillStyle = COLORS.shirt;
    ctx.fillRect(lx + 20, ly + 25, 24, 25);
    ctx.fillStyle = COLORS.pants;
    ctx.fillRect(lx + 20, ly + 50, 24, 14);

    // Head
    ctx.fillStyle = COLORS.skin;
    ctx.fillRect(lx + 12, ly, 40, 35);
    ctx.fillStyle = COLORS.hair;
    ctx.fillRect(lx + 10, ly - 5, 44, 15);
    ctx.fillRect(lx + 8, ly, 10, 35);
    ctx.fillRect(lx + 46, ly, 6, 20);

    // Eyes
    ctx.fillStyle = '#000000';
    if (Math.random() > 0.02) {
      ctx.fillRect(lx + 28, ly + 15, 4, 6);
      ctx.fillRect(lx + 40, ly + 15, 4, 6);
    } else {
      ctx.fillRect(lx + 28, ly + 18, 4, 2);
      ctx.fillRect(lx + 40, ly + 18, 4, 2);
    }

    ctx.restore();
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(requestRef.current);
  });

  return (
    <div className="relative rounded-lg overflow-hidden shadow-2xl border-4 border-slate-700">
      <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="block bg-slate-900" />
      {dialogue && (
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 bg-black/90 text-white p-4 font-mono text-xs border-2 border-white max-w-md animate-bounce">
          {dialogue}
        </div>
      )}
    </div>
  );
};

export default Level2;
