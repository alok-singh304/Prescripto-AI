import { useState } from 'react'
import { sendChatQuery } from '../api.js'
import toast from 'react-hot-toast'

export default function ChatAssistant({ prescriptionData }) {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'ai', text: "Hi! I'm your medical AI assistant. Do you have any questions about this prescription?" }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSend = async (e) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMsg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: userMsg }])
    setIsLoading(true)

    try {
      const res = await sendChatQuery(prescriptionData, userMsg)
      setMessages(prev => [...prev, { role: 'ai', text: res.answer }])
    } catch (err) {
      toast.error('Failed to get an answer.')
      setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, I encountered an error connecting to the AI.' }])
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-brand-600 hover:bg-brand-500 text-white rounded-full flex items-center justify-center shadow-lg shadow-brand-900/50 transition-transform hover:scale-105 z-50 text-2xl"
      >
        💬
      </button>
    )
  }

  return (
    <div className="fixed bottom-6 right-6 w-80 sm:w-96 glass-card shadow-2xl shadow-black/50 z-50 flex flex-col h-[500px] max-h-[80vh] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-surface-border bg-surface-card flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🤖</span>
          <div>
            <h3 className="font-bold text-white text-sm">Prescripto Assistant</h3>
            <p className="text-xs text-brand-400">Context-Aware LLM</p>
          </div>
        </div>
        <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors">
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
              msg.role === 'user' 
                ? 'bg-brand-600 text-white rounded-br-sm' 
                : 'bg-surface-border text-slate-200 rounded-bl-sm'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-surface-border p-3 rounded-2xl rounded-bl-sm flex gap-1 items-center">
              <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0.1s' }} />
              <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0.2s' }} />
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-surface-border bg-surface">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about medicines, dosage..."
            className="input-field flex-1 text-sm py-2"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            disabled={!input.trim() || isLoading}
            className="bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white px-3 rounded-lg font-bold transition-colors"
          >
            ↑
          </button>
        </div>
      </form>
    </div>
  )
}
