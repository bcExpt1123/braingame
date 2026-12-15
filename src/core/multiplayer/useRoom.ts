import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Room, type RoomMessage, type RoomState } from './room';
import { answerInvite, HostInvites, type Invite, type RtcOptions } from './webrtc';

const noopSubscribe = () => () => {};
const NO_INVITES: Invite[] = [];

interface Session<C> {
  room: Room<C>;
  invites?: HostInvites;
  /** Guest only: the code to send back to the host. */
  replyCode?: string;
  closeLink?: () => void;
}

export interface UseRoom<C> {
  /** The room, or null before hosting / joining. */
  room: Room<C> | null;
  state: RoomState<C> | null;
  /** Host: open invites. */
  invites: Invite[];
  /** Guest: the reply code for the host. */
  replyCode: string | null;
  host(name: string): void;
  /** Reads the host's invite code and resolves once the reply code is ready. */
  join(name: string, inviteCode: string): Promise<void>;
  createInvite(): Promise<Invite>;
  acceptReply(code: string): Promise<void>;
  cancelInvite(id: string): void;
  /** Leaves the room and goes back to the start. */
  leave(): void;
}

/**
 * Hosting or joining a room over WebRTC, for any game. `app` (usually the game id) is written
 * into the codes, so a code from another game is refused. The room is left on unmount.
 */
export function useRoom<C>(app: string, options?: RtcOptions): UseRoom<C> {
  const [session, setSession] = useState<Session<C> | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const room = session?.room ?? null;
  const state = useSyncExternalStore(room?.subscribe ?? noopSubscribe, () => room?.state ?? null);
  const invitesSource = session?.invites;
  const invites = useSyncExternalStore(invitesSource?.subscribe ?? noopSubscribe, () => invitesSource?.list ?? NO_INVITES);

  const end = useCallback((s: Session<C> | null) => {
    if (!s) return;
    s.room.leave();
    s.invites?.closeAll();
    s.closeLink?.();
  }, []);

  // Leave when the component goes away, and tell the others when the tab closes.
  useEffect(() => {
    const onUnload = () => end(sessionRef.current);
    window.addEventListener('pagehide', onUnload);
    return () => {
      window.removeEventListener('pagehide', onUnload);
      end(sessionRef.current);
    };
  }, [end]);

  const host = useCallback(
    (name: string) => {
      end(sessionRef.current);
      const r = Room.host<C>(name);
      const invites = new HostInvites(app, (ch) => r.addPeer(ch), optionsRef.current);
      setSession({ room: r, invites });
    },
    [app, end],
  );

  const join = useCallback(
    async (name: string, inviteCode: string) => {
      end(sessionRef.current);
      const link = await answerInvite(app, inviteCode, optionsRef.current);
      const r = Room.guest<C>(name);
      link.channel.then(
        (ch) => r.attachHost(ch),
        (e: unknown) => r.fail(e instanceof Error ? e.message : 'Could not connect.'),
      );
      setSession({ room: r, replyCode: link.code, closeLink: link.close });
    },
    [app, end],
  );

  const createInvite = useCallback(async () => {
    const inv = sessionRef.current?.invites;
    if (!inv) throw new Error('Only the host can invite.');
    return inv.create();
  }, []);

  const acceptReply = useCallback(async (code: string) => {
    const inv = sessionRef.current?.invites;
    if (!inv) throw new Error('Only the host can accept replies.');
    await inv.accept(code);
  }, []);

  const cancelInvite = useCallback((id: string) => sessionRef.current?.invites?.cancel(id), []);

  const leave = useCallback(() => {
    end(sessionRef.current);
    setSession(null);
  }, [end]);

  return {
    room,
    state,
    invites,
    replyCode: session?.replyCode ?? null,
    host,
    join,
    createInvite,
    acceptReply,
    cancelInvite,
    leave,
  };
}

/** Subscribes to game messages from the other players. The handler may change between renders. */
export function useRoomMessages<T = unknown>(room: Pick<Room, 'onMessage'> | null, handler: (m: RoomMessage<T>) => void): void {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => room?.onMessage<T>((m) => ref.current(m)), [room]);
}
