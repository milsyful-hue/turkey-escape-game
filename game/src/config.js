// Gobble Run — tuning constants. One place for every number the world,
// the renderer and the screenshot stager share, so a balance change is one
// edit here instead of a hunt through the game.
'use strict';

// The canvas is a fixed 1280x800 stage; CSS scales it to the window.
const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 800;
const GROUND_Y = 660;

// The turkey's screen position never changes; the world scrolls past it.
const TURKEY_X = 300;
const TURKEY_WIDTH = 88;
const TURKEY_HEIGHT = 66;

// A run is a 1200 metre dash from the farmyard to the forest gate.
const GOAL_DISTANCE = 1200;
const METRES_PER_PIXEL = 1 / 30;
const START_LIVES = 3;

// Speed in pixels per second. It grows with distance and caps in the kitchen.
const SPEED_START = 300;
const SPEED_PER_100M = 26;
const SPEED_MAX = 640;

// Jump and slide feel: gravity in px/s^2, jump velocity in px/s. The jump
// lasts about 0.91 s and rises about 227 px: high enough that the turkey's
// feet clear even the tall oven with room to spare, so every obstacle is
// jumpable at every speed.
const GRAVITY = 2200;
const JUMP_VELOCITY = -1000;
const SLIDE_SECONDS = 0.55;
const INVULNERABLE_SECONDS = 1.4;

// The farmer starts this far behind the turkey (pixels). A hit closes the
// gap; distance run opens it again, up to the start value.
const FARMER_GAP_START = 300;
const FARMER_GAP_HIT = 95;
const FARMER_GAP_RECOVER_PER_SECOND = 15;
const FARMER_GRAB_GAP = 30;
const FARMER_CLOSE_GAP = 130;
const FARMER_THROW_GAP = 210;

// The three zones of the run, by distance in metres, with their palette.
const ZONES = [
  { name: 'FARMYARD', from: 0, to: 400, skyTop: '#7ec8f7', skyBottom: '#ffe3a3', ground: '#7a9b4e' },
  { name: 'PUMPKIN FIELD', from: 400, to: 800, skyTop: '#f7a55c', skyBottom: '#ffd98a', ground: '#a8763e' },
  { name: 'KITCHEN', from: 800, to: 1200, skyTop: '#e8b04b', skyBottom: '#f7d774', ground: '#b08954' },
];

// Points: a metre run is a point, a corn cob ten, a golden feather fifty.
const POINTS_CORN = 10;
const POINTS_FEATHER = 50;

// Fixed simulation step (seconds) used by the loop and the screenshot stager.
const STEP = 1 / 60;
