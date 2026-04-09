export interface Vector2 {
  x: number;
  y: number;
}

export interface PlayerState {
  position: Vector2;
  velocity: Vector2;
  isGrounded: boolean;
  facingRight: boolean;
  isIdle: boolean;
  idleTimer: number; // in ms
  hasKey?: boolean;
  isInteracting?: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  interact: boolean;
}

export interface GameConfig {
  gravity: number;
  friction: number;
  moveSpeed: number;
  jumpForce: number;
  floorY: number;
  idleThreshold: number; // ms needed to win
}