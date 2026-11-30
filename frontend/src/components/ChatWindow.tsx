import type { ChatMessage } from '../types'
import { ChatMessageView, EmptyState, LoadingIndicator } from './index'

export default function ChatWindow({ messages, loading, onRead, onEmptyAction }: {
  messages: ChatMessage[]
  loading?: boolean
  onRead: (text: string) => void
  onEmptyAction: () => void
}) {
  return <div className="chat-body">
    {messages.length === 0 ? <EmptyState onAction={onEmptyAction} /> : messages.map(message => <ChatMessageView key={message.id} message={message} onRead={onRead} />)}
    {loading && <LoadingIndicator />}
  </div>
}
