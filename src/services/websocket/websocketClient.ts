import { env } from '@/config/env'
import type {
  WebsocketEventName,
  WebsocketEventPayloadMap,
} from '@/services/websocket/websocketEvents'

type EventHandler<T> = (payload: T) => void

/**
 * Centralized WebSocket client scaffold.
 * Connections are opt-in — call connect() only when a backend is ready.
 */
class WebsocketClient {
  private socket: WebSocket | null = null
  private readonly handlers = new Map<
    WebsocketEventName,
    Set<EventHandler<unknown>>
  >()

  get isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN
  }

  connect(url = env.wsUrl): void {
    if (this.socket) {
      return
    }

    this.socket = new WebSocket(url)

    this.socket.addEventListener('message', (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as {
          type?: WebsocketEventName
          payload?: unknown
        }

        if (!parsed.type) {
          return
        }

        const listeners = this.handlers.get(parsed.type)
        listeners?.forEach((handler) => {
          handler(parsed.payload)
        })
      } catch {
        // Ignore malformed messages until protocol is finalized.
      }
    })

    this.socket.addEventListener('close', () => {
      this.socket = null
    })
  }

  disconnect(): void {
    this.socket?.close()
    this.socket = null
  }

  on<E extends WebsocketEventName>(
    event: E,
    handler: EventHandler<WebsocketEventPayloadMap[E]>,
  ): () => void {
    const current = this.handlers.get(event) ?? new Set()
    current.add(handler as EventHandler<unknown>)
    this.handlers.set(event, current)

    return () => {
      current.delete(handler as EventHandler<unknown>)
    }
  }
}

export const websocketClient = new WebsocketClient()
