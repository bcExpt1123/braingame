/**
 * A message pipe between two peers. The room logic only talks to this interface, so it runs the
 * same over a WebRTC data channel or an in-memory pair (tests, or a future local transport).
 */
export interface Channel {
  send(text: string): void;
  close(): void;
  /**
   * Starts delivering events. Messages that arrived before this call are queued and delivered
   * right away, and `close` is called at once if the channel already closed.
   */
  listen(handlers: ChannelHandlers): void;
}

export interface ChannelHandlers {
  message(text: string): void;
  close(): void;
}

/**
 * Buffers events until `listen` is called. Transports use it so that nothing is lost between
 * a channel opening and the room attaching to it.
 */
export class BufferedChannel implements Channel {
  private handlers: ChannelHandlers | null = null;
  private queue: string[] = [];
  private closed = false;

  constructor(
    private readonly sendImpl: (text: string) => void,
    private readonly closeImpl: () => void,
  ) {}

  send(text: string): void {
    if (this.closed) return;
    try {
      this.sendImpl(text);
    } catch {
      // A channel that died mid-send reports it through its close event.
    }
  }

  close(): void {
    if (this.closed) return;
    this.closeImpl();
    this.emitClose();
  }

  listen(handlers: ChannelHandlers): void {
    this.handlers = handlers;
    const queued = this.queue;
    this.queue = [];
    for (const text of queued) handlers.message(text);
    if (this.closed) handlers.close();
  }

  /** Called by the transport for each incoming message. */
  emitMessage(text: string): void {
    if (this.closed) return;
    if (this.handlers) this.handlers.message(text);
    else this.queue.push(text);
  }

  /** Called by the transport when the link is gone. Safe to call more than once. */
  emitClose(): void {
    if (this.closed) return;
    this.closed = true;
    this.handlers?.close();
  }
}

/** Two channels wired to each other in memory. Delivery is asynchronous, like a network. */
export function createChannelPair(): [Channel, Channel] {
  let a: BufferedChannel;
  let b: BufferedChannel;
  const later = (fn: () => void) => queueMicrotask(fn);
  a = new BufferedChannel(
    (text) => later(() => b.emitMessage(text)),
    () => later(() => b.emitClose()),
  );
  b = new BufferedChannel(
    (text) => later(() => a.emitMessage(text)),
    () => later(() => a.emitClose()),
  );
  return [a, b];
}
