/**
 * Multiplayer for any game. Nothing here knows about a specific game.
 *
 * Online (WebRTC, 2+ players):
 *   const mp = useRoom<MyConfig>('my-game');   // host gets a 4-digit code; long codes as fallback
 *   <RoomLobby mp={mp} onStart={() => mp.room?.startRound({ seed: newSeed(), ... })} />
 *   mp.state.round            // { config, players, startAt } once the host starts
 *   mp.room.send('progress', { ... });
 *   useRoomMessages(mp.room, (m) => ...);
 *
 * Local (one computer, several keyboards or one shared): usePlayerKeys(TWO_PLAYER_KEYMAPS, …).
 * Race-style results: rankRace / raceOver.
 */
export { parseRoomCode, randomRoomCode, ROOM_CODE_LENGTH } from './broker';
export { createChannelPair, type Channel } from './channel';
export { KEYMAP_ARROWS, KEYMAP_WASD, TWO_PLAYER_KEYMAPS, resolvePlayerKey, usePlayerKeys, type KeyMap, type PadAction } from './localKeys';
export { type Player } from './protocol';
export { raceOver, rankRace, type RaceEntry } from './race';
export { RaceClock, RaceStandings } from './RaceStandings';
export { DEFAULT_COUNTDOWN_MS, HOST_ID, Room, type RoomMessage, type RoomState, type Round } from './room';
export { RoomLobby } from './RoomLobby';
export { useCountdown } from './useCountdown';
export { useRoom, useRoomMessages, type RoomCode, type UseRoom } from './useRoom';
export { isWebRtcSupported } from './webrtc';
