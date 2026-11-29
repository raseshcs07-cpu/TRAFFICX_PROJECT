import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { MessageCircle, RotateCcw, Send, Sparkles, Trash2, X } from 'lucide-react'
import './TrafficXChat.css'

type ChatRole = 'user' | 'assistant'
type ChatMessage = { id: string; role: ChatRole; content: string }
const STORAGE_KEY = 'trafficx:chat-history'
const STARTERS = ['What can TrafficX do?', 'How do I start the demo?', 'What is still simulated?']

function loadHistory(): ChatMessage[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return []
    const parsed = JSON.parse(saved)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item && (item.role === 'user' || item.role === 'assistant') && typeof item.content === 'string').slice(-30)
  } catch {
    return []
  }
}

function createMessage(role: ChatRole, content: string): ChatMessage {
  return { id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random().toString(16).slice(2), role, content }
}

function TrafficXBot({ working, compact = false }: { working: boolean; compact?: boolean }) {
  return (
    <span className={'tx-bot ' + (working ? 'working' : 'idle') + (compact ? ' compact' : '')} aria-hidden="true">
      <span className="tx-bot-shadow" />
      <span className="tx-bot-float">
        <span className="tx-bot-hood">
          <span className="tx-bot-face"><i /><i /><b /></span>
          <i className="tx-bot-status" />
        </span>
        <span className="tx-bot-arm left" />
        <span className="tx-bot-arm right" />
        <span className="tx-bot-body"><i className="tx-bot-bolt" /><i className="tx-bot-dash" /></span>
        <span className="tx-bot-foot left" />
        <span className="tx-bot-foot right" />
        <span className="tx-bot-laptop"><i /><b /><em /></span>
      </span>
      {working && <span className="tx-bot-thinking"><i /><i /><i /></span>}
    </span>
  )
}

export default function TrafficXChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>(loadHistory)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [retryHistory, setRetryHistory] = useState<ChatMessage[] | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30))) } catch { /* Keep this chat session in memory. */ }
  }, [messages])

  useEffect(() => {
    if (!open) return
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    window.setTimeout(() => inputRef.current?.focus(), 80)
  }, [open, messages, loading, error])

  async function requestReply(history: ChatMessage[]) {
    setLoading(true)
    setError('')
    setRetryHistory(null)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.slice(-12).map(({ role, content }) => ({ role, content })) }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : 'TrafficX AI could not reply. Please try again.')
      if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('TrafficX AI returned an empty reply. Please try again.')
      setMessages((items) => [...items, createMessage('assistant', result.reply.trim())].slice(-30))
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not reach TrafficX AI. Check that the API server is running.')
      setRetryHistory(history)
    } finally {
      setLoading(false)
    }
  }

  async function sendMessage(text: string) {
    const clean = text.trim()
    if (!clean || loading) return
    const history = [...messages, createMessage('user', clean)].slice(-30)
    setMessages(history)
    setInput('')
    await requestReply(history)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void sendMessage(input)
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void sendMessage(input)
    }
  }

  function clearChat() {
    setMessages([])
    setError('')
    setRetryHistory(null)
  }

  const hasMessages = messages.length > 0
  return (
    <>
      {!open && <button className="tx-chat-launcher" aria-label="Open TrafficX AI help chat" onClick={() => setOpen(true)}>
        <TrafficXBot working={false} />
        <span className="tx-chat-launch-copy"><strong>TrafficX AI</strong><small>Ask about this product</small></span>
        <span className="tx-chat-launch-icon"><MessageCircle size={17} /></span>
      </button>}
      {open && <section className="tx-chat-window" role="dialog" aria-labelledby="tx-chat-title">
        <header className="tx-chat-header">
          <TrafficXBot working={loading} compact />
          <div className="tx-chat-heading"><strong id="tx-chat-title">TrafficX AI</strong><span><i /> Product help · English + Hinglish</span></div>
          <div className="tx-chat-tools">
            {hasMessages && <button type="button" aria-label="Clear conversation" title="Clear conversation" onClick={clearChat} disabled={loading}><Trash2 size={16} /></button>}
            <button type="button" aria-label="Close chat" title="Close chat" onClick={() => setOpen(false)}><X size={18} /></button>
          </div>
        </header>
        <div className="tx-chat-context"><Sparkles size={13} /> Answers use verified TrafficX project information.</div>
        <div className="tx-chat-messages" role="log" aria-live="polite">
          {!hasMessages && <div className="tx-chat-welcome">
            <TrafficXBot working={false} />
            <strong>Hi, I’m TrafficX AI</strong>
            <p>Ask about the dashboards, setup, or how TrafficX workflows work.</p>
            <div className="tx-chat-starters">{STARTERS.map((item) => <button key={item} type="button" onClick={() => void sendMessage(item)}>{item}</button>)}</div>
          </div>}
          {messages.map((item) => <div className={'tx-chat-message ' + (item.role === 'user' ? 'from-user' : 'from-assistant')} key={item.id}>
            {item.role === 'assistant' && <span className="tx-chat-message-avatar"><TrafficXBot working={false} compact /></span>}
            <div className="tx-chat-bubble">{item.content}</div>
          </div>)}
          {loading && <div className="tx-chat-message from-assistant"><span className="tx-chat-message-avatar"><TrafficXBot working compact /></span><div className="tx-chat-bubble tx-chat-loading"><span>Working on it</span><i /><i /><i /></div></div>}
          {error && <div className="tx-chat-error" role="alert"><span>{error}</span>{retryHistory && <button type="button" onClick={() => void requestReply(retryHistory)}><RotateCcw size={13} /> Try again</button>}</div>}
          <div ref={endRef} />
        </div>
        <form className="tx-chat-composer" onSubmit={submit}>
          <label htmlFor="tx-chat-input" className="tx-chat-sr-only">Message TrafficX AI</label>
          <textarea id="tx-chat-input" ref={inputRef} rows={1} maxLength={4000} value={input} disabled={loading} onChange={(event) => setInput(event.target.value)} onKeyDown={keyDown} placeholder="Ask anything about TrafficX..." />
          <button type="submit" aria-label="Send message" disabled={loading || !input.trim()}><Send size={16} /></button>
          <small>Enter to send · Shift + Enter for a new line</small>
        </form>
      </section>}
    </>
  )
}
