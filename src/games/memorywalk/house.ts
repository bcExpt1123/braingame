/** The house: five rooms on a 400 × 300 plan. It never changes, so the route can be learned. */
export const ROOMS = [
  { id: 'hall', name: 'Hall', x: 10, y: 150, w: 120, h: 140, color: '#f4ead7' },
  { id: 'living', name: 'Living room', x: 10, y: 10, w: 190, h: 140, color: '#e3efe0' },
  { id: 'kitchen', name: 'Kitchen', x: 200, y: 10, w: 190, h: 140, color: '#fdf0d8' },
  { id: 'bath', name: 'Bathroom', x: 270, y: 150, w: 120, h: 140, color: '#dceef6' },
  { id: 'bed', name: 'Bedroom', x: 130, y: 150, w: 140, h: 140, color: '#ece4f4' },
] as const;

export type RoomId = (typeof ROOMS)[number]['id'];

export interface Stop {
  name: string;
  room: RoomId;
  x: number;
  y: number;
}

/** The route, in walking order: in at the front door, round every room, ending in the bedroom. */
export const STOPS: readonly Stop[] = [
  { name: 'front door', room: 'hall', x: 70, y: 272 },
  { name: 'coat hook', room: 'hall', x: 30, y: 230 },
  { name: 'hall mirror', room: 'hall', x: 110, y: 205 },
  { name: 'stairs', room: 'hall', x: 40, y: 168 },
  { name: 'sofa', room: 'living', x: 45, y: 110 },
  { name: 'fireplace', room: 'living', x: 30, y: 35 },
  { name: 'bookshelf', room: 'living', x: 110, y: 28 },
  { name: 'lamp', room: 'living', x: 170, y: 95 },
  { name: 'kitchen table', room: 'kitchen', x: 240, y: 105 },
  { name: 'fridge', room: 'kitchen', x: 225, y: 30 },
  { name: 'sink', room: 'kitchen', x: 300, y: 28 },
  { name: 'stove', room: 'kitchen', x: 370, y: 60 },
  { name: 'bathtub', room: 'bath', x: 350, y: 195 },
  { name: 'towel rail', room: 'bath', x: 370, y: 260 },
  { name: 'bathroom cabinet', room: 'bath', x: 295, y: 270 },
  { name: 'bathroom window', room: 'bath', x: 290, y: 185 },
  { name: 'bed', room: 'bed', x: 245, y: 230 },
  { name: 'wardrobe', room: 'bed', x: 200, y: 170 },
  { name: 'desk', room: 'bed', x: 150, y: 210 },
  { name: 'pot plant', room: 'bed', x: 155, y: 272 },
];

export const roomName = (id: RoomId) => ROOMS.find((r) => r.id === id)!.name;
