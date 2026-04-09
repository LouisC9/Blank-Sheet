import { GameConfig } from './types';

export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const CONFIG: GameConfig = {
  gravity: 0.5,
  friction: 0.8,
  moveSpeed: 0.5, // Acceleration
  jumpForce: -10,
  floorY: 500,
  idleThreshold: 8000, // 8 seconds for Level 1
};

export const COLORS = {
  bgTop: '#2d3748', // Slate 800
  bgBottom: '#1a202c', // Slate 900
  floor: '#4a5568', // Slate 700
  floorHighlight: '#718096', // Slate 500
  
  // Player Colors (Xiao)
  skin: '#fbd3b6',
  hair: '#1e3a8a', // Dark Blue
  shirt: '#60a5fa', // Blue
  pants: '#1e293b', // Dark Slate
  backpack: '#facc15', // Yellow
  shoes: '#ef4444', // Red
  nameTag: '#ffffff',
};
