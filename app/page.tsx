'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useRAGKnowledgeBase, validateFile } from '@/lib/ragKnowledgeBase'
import { cn } from '@/lib/utils'
import { FiPhone, FiPhoneOff, FiMic, FiMicOff, FiGrid, FiList, FiDatabase, FiSettings, FiClock, FiUser, FiUpload, FiSearch, FiX, FiChevronLeft, FiChevronRight, FiAlertCircle, FiCheckCircle, FiArrowUpRight, FiGlobe, FiFile, FiTrash2, FiSave, FiActivity, FiVolume2, FiPhoneIncoming, FiPhoneForwarded, FiPhoneMissed } from 'react-icons/fi'

// ============================================================
// CONSTANTS
// ============================================================
const VOICE_AGENT_ID = '699c316790e0b7e238664e46'
const RAG_ID = '699c3149b45a5c2df18cedf6'
const VOICE_SESSION_URL = 'https://voice-sip.studio.lyzr.ai/session/start'

// ============================================================
// TYPES
// ============================================================
interface CallRecord {
  id: string
  callerName: string
  callerPhone: string
  callPurpose: string
  callSummary: string
  callDuration: string
  status: 'Answered' | 'Escalated' | 'Missed'
  timestamp: string
  escalationNeeded: boolean
  followUpRequired: boolean
  keyDetails: string[]
  transcriptSnippet: string
  notes: string
}

interface BusinessSettings {
  businessName: string
  address: string
  phone: string
  hoursOfOperation: string
  greeting: string
  tone: string
  escalationRules: string
  fallbackMessage: string
}

interface TranscriptEntry {
  role: 'user' | 'assistant'
  text: string
  timestamp: string
}

type CallStatus = 'idle' | 'connecting' | 'connected' | 'speaking' | 'listening' | 'ended'
type NavScreen = 'dashboard' | 'calllog' | 'knowledgebase' | 'settings'

// ============================================================
// MOCK DATA
// ============================================================
const MOCK_CALLS: CallRecord[] = [
  {
    id: 'call-001',
    callerName: 'Margaret Holloway',
    callerPhone: '(555) 234-8901',
    callPurpose: 'Inquiry about business hours and weekend availability',
    callSummary: 'Margaret called to ask about weekend business hours. She was informed that the office operates from 9 AM to 1 PM on Saturdays and is closed on Sundays. She also asked about holiday schedules and was provided the upcoming closures.',
    callDuration: '3:24',
    status: 'Answered',
    timestamp: '2026-02-23T09:15:00Z',
    escalationNeeded: false,
    followUpRequired: false,
    keyDetails: ['Weekend hours confirmed', 'Holiday schedule shared', 'Satisfied with response'],
    transcriptSnippet: 'Hi, I was wondering what your hours are on weekends? I need to stop by on Saturday...',
    notes: ''
  },
  {
    id: 'call-002',
    callerName: 'David Chen',
    callerPhone: '(555) 876-5432',
    callPurpose: 'Pricing inquiry for premium consultation package',
    callSummary: 'David asked about pricing for premium consultation services. The receptionist provided general pricing tiers but escalated to a senior consultant for custom quotes since the request exceeded standard offerings.',
    callDuration: '5:12',
    status: 'Escalated',
    timestamp: '2026-02-23T10:30:00Z',
    escalationNeeded: true,
    followUpRequired: true,
    keyDetails: ['Interested in premium package', 'Budget range: $5K-$10K', 'Needs custom quote', 'Escalated to senior consultant'],
    transcriptSnippet: 'I need information on your premium consultation packages. My budget is in the five to ten thousand range...',
    notes: 'Follow up with pricing proposal by end of week'
  },
  {
    id: 'call-003',
    callerName: 'Unknown Caller',
    callerPhone: '(555) 111-0000',
    callPurpose: 'Missed call - no voicemail left',
    callSummary: 'Incoming call that was not answered within the configured ring time. No voicemail was left by the caller.',
    callDuration: '0:00',
    status: 'Missed',
    timestamp: '2026-02-23T11:45:00Z',
    escalationNeeded: false,
    followUpRequired: false,
    keyDetails: ['No voicemail left', 'Unknown caller ID'],
    transcriptSnippet: '',
    notes: ''
  },
  {
    id: 'call-004',
    callerName: 'Sarah Mitchell',
    callerPhone: '(555) 345-6789',
    callPurpose: 'Scheduling an appointment for next Tuesday',
    callSummary: 'Sarah called to schedule a consultation appointment for next Tuesday at 2 PM. Appointment was confirmed and a reminder email was discussed. She also inquired about required documents to bring.',
    callDuration: '4:08',
    status: 'Answered',
    timestamp: '2026-02-23T13:20:00Z',
    escalationNeeded: false,
    followUpRequired: true,
    keyDetails: ['Appointment: Tue 2 PM', 'Send confirmation email', 'Bring ID and prior records'],
    transcriptSnippet: 'Hi, I would like to set up an appointment for next Tuesday if possible. Around 2 PM would work best...',
    notes: 'Send confirmation email with document checklist'
  },
  {
    id: 'call-005',
    callerName: 'Robert Lang',
    callerPhone: '(555) 654-3210',
    callPurpose: 'Complaint about delayed response to previous inquiry',
    callSummary: 'Robert expressed frustration about not receiving a callback within the promised 24-hour window. The issue was escalated to the team lead for immediate resolution. Apology was conveyed and priority handling was assured.',
    callDuration: '6:45',
    status: 'Escalated',
    timestamp: '2026-02-23T14:00:00Z',
    escalationNeeded: true,
    followUpRequired: true,
    keyDetails: ['Complaint: delayed callback', 'Original inquiry ID: INQ-4421', 'Escalated to team lead', 'Priority follow-up required'],
    transcriptSnippet: 'I was told I would get a callback within 24 hours but it has been three days now. This is very frustrating...',
    notes: 'URGENT - Team lead must call back today'
  },
  {
    id: 'call-006',
    callerName: 'Emily Nakamura',
    callerPhone: '(555) 789-0123',
    callPurpose: 'General information about services offered',
    callSummary: 'Emily called for a general overview of services. She was provided information about all service tiers and was directed to the website for detailed brochures. She expressed interest in the mid-tier package.',
    callDuration: '2:56',
    status: 'Answered',
    timestamp: '2026-02-23T15:10:00Z',
    escalationNeeded: false,
    followUpRequired: false,
    keyDetails: ['Interested in mid-tier package', 'Directed to website brochures', 'May call back later this week'],
    transcriptSnippet: 'Hello, I am new to the area and was wondering what services you offer. Could you give me a quick overview?',
    notes: ''
  },
  {
    id: 'call-007',
    callerName: 'Unknown Caller',
    callerPhone: '(555) 000-9999',
    callPurpose: 'Missed call - hung up after two rings',
    callSummary: 'Call disconnected after two rings. Likely a misdial or abandoned call.',
    callDuration: '0:00',
    status: 'Missed',
    timestamp: '2026-02-23T15:45:00Z',
    escalationNeeded: false,
    followUpRequired: false,
    keyDetails: ['Disconnected quickly', 'Possible misdial'],
    transcriptSnippet: '',
    notes: ''
  },
  {
    id: 'call-008',
    callerName: 'James Whitfield',
    callerPhone: '(555) 432-1098',
    callPurpose: 'Request to update contact information on file',
    callSummary: 'James called to update his phone number and email address on file. Identity was verified through security questions. New phone: (555) 432-9876. New email: james.w@email.com. Changes confirmed.',
    callDuration: '3:50',
    status: 'Answered',
    timestamp: '2026-02-22T09:30:00Z',
    escalationNeeded: false,
    followUpRequired: false,
    keyDetails: ['Phone updated to (555) 432-9876', 'Email updated to james.w@email.com', 'Identity verified'],
    transcriptSnippet: 'Hi, I need to update my contact information. My phone number and email have both changed recently...',
    notes: ''
  },
  {
    id: 'call-009',
    callerName: 'Patricia Evans',
    callerPhone: '(555) 567-8901',
    callPurpose: 'Urgent billing dispute requiring manager review',
    callSummary: 'Patricia called about a billing discrepancy on her last invoice. She was charged twice for the same service. The receptionist was unable to resolve the billing dispute and escalated to the billing manager for immediate review.',
    callDuration: '7:20',
    status: 'Escalated',
    timestamp: '2026-02-22T11:00:00Z',
    escalationNeeded: true,
    followUpRequired: true,
    keyDetails: ['Double charge on invoice #INV-7789', 'Amount in dispute: $450', 'Escalated to billing manager', 'Refund likely required'],
    transcriptSnippet: 'I just received my invoice and I have been charged twice for the same consultation. The amount is four hundred fifty dollars...',
    notes: 'Billing manager to review and process refund if confirmed'
  },
  {
    id: 'call-010',
    callerName: 'Thomas Brennan',
    callerPhone: '(555) 210-3456',
    callPurpose: 'Follow-up on submitted application status',
    callSummary: 'Thomas called to check the status of his application submitted two weeks ago. The receptionist confirmed the application is under review and the expected turnaround is 5-7 more business days. Thomas was satisfied with the update.',
    callDuration: '2:30',
    status: 'Answered',
    timestamp: '2026-02-22T14:20:00Z',
    escalationNeeded: false,
    followUpRequired: false,
    keyDetails: ['Application ID: APP-2245', 'Submitted 2 weeks ago', 'Expected response: 5-7 business days'],
    transcriptSnippet: 'Hi, I submitted my application about two weeks ago and I was wondering if there is any update on the status...',
    notes: ''
  }
]

const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'Heritage Consulting Group',
  address: '450 Prestige Avenue, Suite 200, New York, NY 10022',
  phone: '(555) 100-2000',
  hoursOfOperation: 'Monday - Friday: 9:00 AM - 6:00 PM\nSaturday: 9:00 AM - 1:00 PM\nSunday: Closed',
  greeting: 'Thank you for calling Heritage Consulting Group. How may I assist you today?',
  tone: 'Professional',
  escalationRules: 'Escalate to a live agent when:\n- Caller requests to speak with a manager\n- Billing disputes exceed $200\n- Caller expresses strong dissatisfaction\n- Technical issues beyond FAQ scope\n- Emergency or time-sensitive requests',
  fallbackMessage: 'I appreciate your patience. Let me connect you with a team member who can better assist you with this matter.'
}

// ============================================================
// ERROR BOUNDARY
// ============================================================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// HELPERS
// ============================================================
function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
  } catch {
    return ts
  }
}

function formatTime(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  } catch {
    return ts
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'Answered':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'Escalated':
      return 'bg-amber-100 text-amber-800 border-amber-200'
    case 'Missed':
      return 'bg-red-100 text-red-800 border-red-200'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'Answered':
      return <FiPhoneIncoming className="w-3.5 h-3.5" />
    case 'Escalated':
      return <FiPhoneForwarded className="w-3.5 h-3.5" />
    case 'Missed':
      return <FiPhoneMissed className="w-3.5 h-3.5" />
    default:
      return <FiPhone className="w-3.5 h-3.5" />
  }
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border', getStatusColor(status))}>
      {getStatusIcon(status)}
      {status}
    </span>
  )
}

function MetricCard({ icon, label, value, sublabel }: { icon: React.ReactNode; label: string; value: string | number; sublabel?: string }) {
  return (
    <Card className="bg-card border-border/30">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide uppercase text-muted-foreground font-sans">{label}</p>
            <p className="text-2xl font-bold mt-1 font-serif text-foreground">{value}</p>
            {sublabel && <p className="text-xs text-muted-foreground mt-1 font-sans">{sublabel}</p>}
          </div>
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function CallDetailModal({ call, onClose, onSaveNotes }: { call: CallRecord; onClose: () => void; onSaveNotes: (id: string, notes: string) => void }) {
  const [editNotes, setEditNotes] = useState(call.notes)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    onSaveNotes(call.id, editNotes)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div className="relative bg-card border border-border/40 rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-5 border-b border-border/30">
          <div>
            <h3 className="text-lg font-bold font-serif text-foreground">{call.callerName}</h3>
            <p className="text-sm text-muted-foreground font-sans">{call.callerPhone} -- {formatTimestamp(call.timestamp)}</p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={call.status} />
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
              <FiX className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        </div>
        <ScrollArea className="max-h-[calc(90vh-80px)]">
          <div className="p-5 space-y-5">
            <div>
              <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground mb-2 font-sans">Call Summary</h4>
              <p className="text-sm leading-relaxed text-foreground font-sans">{call.callSummary}</p>
            </div>
            <Separator className="bg-border/30" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground mb-2 font-sans">Purpose</h4>
                <p className="text-sm text-foreground font-sans">{call.callPurpose}</p>
              </div>
              <div>
                <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground mb-2 font-sans">Duration</h4>
                <p className="text-sm text-foreground font-sans">{call.callDuration}</p>
              </div>
            </div>
            {call.transcriptSnippet && (
              <>
                <Separator className="bg-border/30" />
                <div>
                  <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground mb-2 font-sans">Transcript Snippet</h4>
                  <div className="bg-muted/50 rounded-lg p-3 text-sm italic text-foreground font-sans leading-relaxed">
                    &ldquo;{call.transcriptSnippet}&rdquo;
                  </div>
                </div>
              </>
            )}
            <Separator className="bg-border/30" />
            <div>
              <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground mb-2 font-sans">Key Details</h4>
              <ul className="space-y-1">
                {Array.isArray(call.keyDetails) && call.keyDetails.map((detail, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm font-sans text-foreground">
                    <FiCheckCircle className="w-3.5 h-3.5 mt-0.5 text-primary flex-shrink-0" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex gap-3">
              {call.escalationNeeded && (
                <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50 font-sans">Escalation Needed</Badge>
              )}
              {call.followUpRequired && (
                <Badge variant="outline" className="border-blue-300 text-blue-700 bg-blue-50 font-sans">Follow-up Required</Badge>
              )}
            </div>
            <Separator className="bg-border/30" />
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold tracking-wide uppercase text-muted-foreground font-sans">Notes</h4>
                {saved && <span className="text-xs text-green-600 font-sans flex items-center gap-1"><FiCheckCircle className="w-3 h-3" /> Saved</span>}
              </div>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add notes about this call..."
                className="min-h-[80px] bg-background border-border/40 font-sans text-sm"
                rows={3}
              />
              <Button onClick={handleSave} size="sm" className="mt-2 bg-primary text-primary-foreground hover:bg-primary/90 font-sans">
                <FiSave className="w-3.5 h-3.5 mr-1.5" /> Save Notes
              </Button>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  )
}

// ============================================================
// VOICE CALL PANEL
// ============================================================
function VoiceCallPanel({ onCallComplete }: { onCallComplete: (transcript: TranscriptEntry[]) => void }) {
  const [callStatus, setCallStatus] = useState<CallStatus>('idle')
  const [isMuted, setIsMuted] = useState(false)
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([])
  const [errorMsg, setErrorMsg] = useState('')
  const [callDurationSec, setCallDurationSec] = useState(0)

  const wsRef = useRef<WebSocket | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const processorRef = useRef<ScriptProcessorNode | null>(null)
  const silentGainRef = useRef<GainNode | null>(null)
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null)
  const nextPlayTimeRef = useRef(0)
  const isMutedRef = useRef(false)
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => {
    if (transcriptEndRef.current) {
      transcriptEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [transcript])

  useEffect(() => {
    return () => {
      endCall()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const startCall = async () => {
    setErrorMsg('')
    setTranscript([])
    setCallDurationSec(0)
    setCallStatus('connecting')

    try {
      const res = await fetch(VOICE_SESSION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: VOICE_AGENT_ID })
      })

      if (!res.ok) {
        throw new Error(`Session start failed: ${res.status}`)
      }

      const data = await res.json()
      const wsUrl = data?.wsUrl
      const sampleRate = data?.audioConfig?.sampleRate ?? 24000

      if (!wsUrl) {
        throw new Error('No WebSocket URL received from session')
      }

      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = async () => {
        setCallStatus('connected')

        durationIntervalRef.current = setInterval(() => {
          setCallDurationSec(prev => prev + 1)
        }, 1000)

        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          streamRef.current = stream

          const audioCtx = new AudioContext({ sampleRate })
          audioContextRef.current = audioCtx

          const source = audioCtx.createMediaStreamSource(stream)
          sourceRef.current = source

          const processor = audioCtx.createScriptProcessor(4096, 1, 1)
          processorRef.current = processor

          const silentGain = audioCtx.createGain()
          silentGain.gain.value = 0
          silentGain.connect(audioCtx.destination)
          silentGainRef.current = silentGain

          source.connect(processor)
          processor.connect(silentGain)

          processor.onaudioprocess = (e) => {
            if (isMutedRef.current) return
            if (wsRef.current?.readyState !== WebSocket.OPEN) return

            const inputData = e.inputBuffer.getChannelData(0)
            const pcm16 = new Int16Array(inputData.length)
            for (let i = 0; i < inputData.length; i++) {
              const s = Math.max(-1, Math.min(1, inputData[i]))
              pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF
            }

            const uint8 = new Uint8Array(pcm16.buffer)
            let binary = ''
            for (let i = 0; i < uint8.length; i++) {
              binary += String.fromCharCode(uint8[i])
            }
            const base64 = btoa(binary)

            wsRef.current.send(JSON.stringify({
              type: 'audio',
              audio: base64,
              sampleRate: sampleRate
            }))
          }

          setCallStatus('listening')
        } catch (micErr) {
          setErrorMsg('Microphone access denied. Please allow microphone access and try again.')
          endCall()
        }
      }

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data)

          if (msg.type === 'audio' && msg.audio) {
            setCallStatus('speaking')
            playAudioChunk(msg.audio, sampleRate)
          } else if (msg.type === 'transcript') {
            const role = msg.role === 'user' ? 'user' : 'assistant'
            const text = msg.text || msg.content || ''
            if (text) {
              setTranscript(prev => {
                if (prev.length > 0 && prev[prev.length - 1].role === role && msg.is_partial) {
                  const updated = [...prev]
                  updated[updated.length - 1] = { role, text, timestamp: new Date().toISOString() }
                  return updated
                }
                return [...prev, { role, text, timestamp: new Date().toISOString() }]
              })
              if (role === 'assistant') {
                setCallStatus('speaking')
              } else {
                setCallStatus('listening')
              }
            }
          } else if (msg.type === 'thinking') {
            setCallStatus('speaking')
          } else if (msg.type === 'clear') {
            // Agent cleared previous partial
          } else if (msg.type === 'error') {
            setErrorMsg(msg.message || 'Voice agent error')
          }
        } catch {
          // ignore non-JSON messages
        }
      }

      ws.onerror = () => {
        setErrorMsg('WebSocket connection error. Please try again.')
        endCall()
      }

      ws.onclose = () => {
        if (callStatus !== 'idle' && callStatus !== 'ended') {
          setCallStatus('ended')
          cleanupAudio()
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to start voice session')
      setCallStatus('idle')
    }
  }

  const playAudioChunk = (base64Audio: string, sampleRate: number) => {
    if (!audioContextRef.current) return

    try {
      const binary = atob(base64Audio)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i)
      }

      const pcm16 = new Int16Array(bytes.buffer)
      const float32 = new Float32Array(pcm16.length)
      for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / 32768
      }

      const audioBuffer = audioContextRef.current.createBuffer(1, float32.length, sampleRate)
      audioBuffer.getChannelData(0).set(float32)

      const sourceNode = audioContextRef.current.createBufferSource()
      sourceNode.buffer = audioBuffer
      sourceNode.connect(audioContextRef.current.destination)

      const now = audioContextRef.current.currentTime
      const startTime = Math.max(now, nextPlayTimeRef.current)
      sourceNode.start(startTime)
      nextPlayTimeRef.current = startTime + audioBuffer.duration

      sourceNode.onended = () => {
        if (audioContextRef.current && audioContextRef.current.currentTime >= nextPlayTimeRef.current - 0.05) {
          setCallStatus('listening')
        }
      }
    } catch {
      // ignore audio decode errors
    }
  }

  const cleanupAudio = () => {
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect()
      sourceRef.current = null
    }
    if (silentGainRef.current) {
      silentGainRef.current.disconnect()
      silentGainRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    nextPlayTimeRef.current = 0
  }

  const endCall = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    cleanupAudio()
    setCallStatus('ended')
  }, [])

  const handleEndAndSave = () => {
    const currentTranscript = [...transcript]
    endCall()
    onCallComplete(currentTranscript)
  }

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  const getStatusLabel = () => {
    switch (callStatus) {
      case 'idle': return 'Ready to call'
      case 'connecting': return 'Connecting...'
      case 'connected': return 'Setting up microphone...'
      case 'listening': return 'Listening'
      case 'speaking': return 'Agent speaking'
      case 'ended': return 'Call ended'
      default: return ''
    }
  }

  const getStatusDot = () => {
    switch (callStatus) {
      case 'listening': return 'bg-green-500 animate-pulse'
      case 'speaking': return 'bg-amber-500 animate-pulse'
      case 'connecting': case 'connected': return 'bg-blue-500 animate-pulse'
      case 'ended': return 'bg-muted-foreground'
      default: return 'bg-muted-foreground'
    }
  }

  return (
    <Card className="bg-card border-border/30">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-serif flex items-center gap-2">
          <FiPhone className="w-4 h-4 text-primary" />
          Voice Call
        </CardTitle>
        <CardDescription className="text-xs font-sans">Test your AI receptionist with a live voice call</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={cn('w-2.5 h-2.5 rounded-full', getStatusDot())} />
            <span className="text-sm font-sans text-foreground">{getStatusLabel()}</span>
          </div>
          {(callStatus === 'listening' || callStatus === 'speaking' || callStatus === 'connected') && (
            <span className="text-sm font-mono text-muted-foreground">{formatDuration(callDurationSec)}</span>
          )}
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 font-sans">
            <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            {errorMsg}
          </div>
        )}

        {transcript.length > 0 && (
          <div className="bg-background rounded-lg border border-border/30 p-3 max-h-48 overflow-y-auto">
            <div className="space-y-2">
              {transcript.map((entry, i) => (
                <div key={i} className={cn('text-xs font-sans leading-relaxed', entry.role === 'user' ? 'text-foreground' : 'text-primary')}>
                  <span className="font-semibold uppercase tracking-wide">{entry.role === 'user' ? 'You' : 'Agent'}:</span>{' '}
                  {entry.text}
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {callStatus === 'idle' || callStatus === 'ended' ? (
            <Button onClick={startCall} className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90 font-sans">
              <FiPhone className="w-4 h-4 mr-2" />
              {callStatus === 'ended' ? 'Start New Call' : 'Start Call'}
            </Button>
          ) : (
            <>
              <Button onClick={() => setIsMuted(!isMuted)} variant="outline" size="icon" className="border-border/40">
                {isMuted ? <FiMicOff className="w-4 h-4 text-red-500" /> : <FiMic className="w-4 h-4 text-foreground" />}
              </Button>
              <Button onClick={handleEndAndSave} variant="destructive" className="flex-1 font-sans">
                <FiPhoneOff className="w-4 h-4 mr-2" />
                End Call
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// DASHBOARD SCREEN
// ============================================================
function DashboardScreen({ calls, onViewCall, onCallComplete, agentActive, onToggleAgent }: {
  calls: CallRecord[]
  onViewCall: (call: CallRecord) => void
  onCallComplete: (transcript: TranscriptEntry[]) => void
  agentActive: boolean
  onToggleAgent: () => void
}) {
  const todayCalls = calls.filter(c => {
    try { return new Date(c.timestamp).toDateString() === new Date('2026-02-23').toDateString() } catch { return false }
  })
  const answered = todayCalls.filter(c => c.status === 'Answered').length
  const escalated = todayCalls.filter(c => c.status === 'Escalated').length
  const durations = todayCalls.filter(c => c.callDuration !== '0:00').map(c => {
    const parts = c.callDuration.split(':')
    return (parseInt(parts[0] || '0') * 60) + parseInt(parts[1] || '0')
  })
  const avgDuration = durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0
  const avgMin = Math.floor(avgDuration / 60)
  const avgSec = avgDuration % 60

  const recentCalls = [...calls].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 5)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-serif text-foreground tracking-wide">Dashboard</h1>
          <p className="text-sm text-muted-foreground font-sans">Overview of your AI receptionist activity</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-sans text-muted-foreground">Agent</span>
          <Switch checked={agentActive} onCheckedChange={onToggleAgent} />
          <span className={cn('flex items-center gap-1.5 text-sm font-sans font-medium', agentActive ? 'text-green-700' : 'text-muted-foreground')}>
            <span className={cn('w-2 h-2 rounded-full', agentActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground')} />
            {agentActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={<FiPhone className="w-5 h-5" />} label="Total Calls Today" value={todayCalls.length} sublabel="Since 9:00 AM" />
        <MetricCard icon={<FiPhoneIncoming className="w-5 h-5" />} label="Answered" value={answered} sublabel={`${todayCalls.length > 0 ? Math.round((answered / todayCalls.length) * 100) : 0}% answer rate`} />
        <MetricCard icon={<FiPhoneForwarded className="w-5 h-5" />} label="Escalated" value={escalated} sublabel="Transferred to team" />
        <MetricCard icon={<FiClock className="w-5 h-5" />} label="Avg Duration" value={`${avgMin}:${avgSec.toString().padStart(2, '0')}`} sublabel="Minutes per call" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="bg-card border-border/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-serif flex items-center gap-2">
                <FiList className="w-4 h-4 text-primary" />
                Recent Calls
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {recentCalls.map(call => (
                  <button
                    key={call.id}
                    onClick={() => onViewCall(call)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors text-left group"
                  >
                    <div className="p-2 rounded-full bg-primary/5 text-primary">
                      <FiUser className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium font-sans text-foreground">{call.callerName}</span>
                        <StatusBadge status={call.status} />
                      </div>
                      <p className="text-xs text-muted-foreground font-sans truncate mt-0.5">{call.callPurpose}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-muted-foreground font-sans">{formatTime(call.timestamp)}</p>
                      <p className="text-xs text-muted-foreground font-sans">{call.callDuration}</p>
                    </div>
                    <FiArrowUpRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <VoiceCallPanel onCallComplete={onCallComplete} />
        </div>
      </div>
    </div>
  )
}

// ============================================================
// CALL LOG SCREEN
// ============================================================
function CallLogScreen({ calls, onViewCall }: { calls: CallRecord[]; onViewCall: (call: CallRecord) => void }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 6

  const filtered = calls.filter(call => {
    const matchSearch = search === '' ||
      call.callerName.toLowerCase().includes(search.toLowerCase()) ||
      call.callerPhone.includes(search) ||
      call.callPurpose.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || call.status === statusFilter
    return matchSearch && matchStatus
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = filtered.slice((safePage - 1) * perPage, safePage * perPage)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif text-foreground tracking-wide">Call Log</h1>
        <p className="text-sm text-muted-foreground font-sans">Complete history of all incoming calls</p>
      </div>

      <Card className="bg-card border-border/30">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, phone, or purpose..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setCurrentPage(1) }}
                className="pl-9 bg-background border-border/40 font-sans text-sm"
              />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1) }}>
              <SelectTrigger className="w-full sm:w-40 bg-background border-border/40 font-sans text-sm">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Answered">Answered</SelectItem>
                <SelectItem value="Escalated">Escalated</SelectItem>
                <SelectItem value="Missed">Missed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-card border-border/30 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/30 bg-muted/30">
                <th className="text-left px-4 py-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Timestamp</th>
                <th className="text-left px-4 py-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Caller</th>
                <th className="text-left px-4 py-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans hidden md:table-cell">Phone</th>
                <th className="text-left px-4 py-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans hidden lg:table-cell">Purpose</th>
                <th className="text-left px-4 py-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Duration</th>
                <th className="text-left px-4 py-3 text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Status</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(call => (
                <tr
                  key={call.id}
                  onClick={() => onViewCall(call)}
                  className="border-b border-border/20 hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 text-sm font-sans text-foreground whitespace-nowrap">{formatTimestamp(call.timestamp)}</td>
                  <td className="px-4 py-3 text-sm font-sans font-medium text-foreground">{call.callerName}</td>
                  <td className="px-4 py-3 text-sm font-sans text-muted-foreground hidden md:table-cell">{call.callerPhone}</td>
                  <td className="px-4 py-3 text-sm font-sans text-muted-foreground hidden lg:table-cell max-w-xs truncate">{call.callPurpose}</td>
                  <td className="px-4 py-3 text-sm font-sans text-foreground">{call.callDuration}</td>
                  <td className="px-4 py-3"><StatusBadge status={call.status} /></td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground font-sans">No calls match your search criteria.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-t border-border/30 bg-muted/20">
          <span className="text-xs text-muted-foreground font-sans">{filtered.length} total calls</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={safePage <= 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="border-border/40 font-sans text-xs h-8">
              <FiChevronLeft className="w-3.5 h-3.5 mr-1" /> Prev
            </Button>
            <span className="text-xs text-muted-foreground font-sans">Page {safePage} of {totalPages}</span>
            <Button variant="outline" size="sm" disabled={safePage >= totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} className="border-border/40 font-sans text-xs h-8">
              Next <FiChevronRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}

// ============================================================
// KNOWLEDGE BASE SCREEN
// ============================================================
function KnowledgeBaseScreen() {
  const { documents, loading, error, fetchDocuments, uploadDocument, removeDocuments, crawlSite } = useRAGKnowledgeBase()
  // Note: documents can be null initially, handled below with docList
  const [crawlUrl, setCrawlUrl] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [statusType, setStatusType] = useState<'success' | 'error' | ''>('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchDocuments(RAG_ID)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const showStatus = (msg: string, type: 'success' | 'error') => {
    setStatusMsg(msg)
    setStatusType(type)
    setTimeout(() => { setStatusMsg(''); setStatusType('') }, 5000)
  }

  const handleFileUpload = async (file: File) => {
    const validation = validateFile(file)
    if (!validation.valid) {
      showStatus(validation.error || 'Invalid file type', 'error')
      return
    }
    setStatusMsg('Uploading and training document...')
    setStatusType('success')
    const result = await uploadDocument(RAG_ID, file)
    if (result.success) {
      showStatus(`Successfully uploaded: ${file.name}`, 'success')
    } else {
      showStatus(result.error || 'Upload failed', 'error')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFileUpload(file)
  }

  const handleCrawl = async () => {
    if (!crawlUrl.trim()) return
    setStatusMsg('Crawling website...')
    setStatusType('success')
    const result = await crawlSite(RAG_ID, crawlUrl.trim())
    if (result.success) {
      showStatus('Website content added to knowledge base', 'success')
      setCrawlUrl('')
      await fetchDocuments(RAG_ID)
    } else {
      showStatus(result.error || 'Crawl failed', 'error')
    }
  }

  const handleDelete = async (fileName: string) => {
    const result = await removeDocuments(RAG_ID, [fileName])
    if (result.success) {
      showStatus(`Removed: ${fileName}`, 'success')
    } else {
      showStatus(result.error || 'Delete failed', 'error')
    }
  }

  const getFileIcon = (name: string) => {
    if (name.endsWith('.pdf')) return <FiFile className="w-4 h-4 text-red-600" />
    if (name.endsWith('.docx')) return <FiFile className="w-4 h-4 text-blue-600" />
    if (name.endsWith('.txt')) return <FiFile className="w-4 h-4 text-muted-foreground" />
    return <FiGlobe className="w-4 h-4 text-primary" />
  }

  const docList = Array.isArray(documents) ? documents : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-serif text-foreground tracking-wide">Knowledge Base</h1>
        <p className="text-sm text-muted-foreground font-sans">Manage the information your AI receptionist uses to answer questions</p>
      </div>

      {statusMsg && (
        <div className={cn('flex items-start gap-2 p-3 rounded-lg text-sm font-sans border', statusType === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-700')}>
          {statusType === 'error' ? <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> : <FiCheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />}
          <span>{statusMsg}</span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 font-sans">
          <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif">Upload Documents</CardTitle>
            <CardDescription className="text-xs font-sans">Upload PDF, DOCX, or TXT files to train the receptionist</CardDescription>
          </CardHeader>
          <CardContent>
            <div
              className={cn('border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer', isDragging ? 'border-primary bg-primary/5' : 'border-border/40 hover:border-primary/50')}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <FiUpload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm font-sans text-foreground font-medium">Drop files here or click to browse</p>
              <p className="text-xs text-muted-foreground mt-1 font-sans">Supports PDF, DOCX, and TXT files</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.docx,.txt"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) handleFileUpload(file)
                if (e.target) e.target.value = ''
              }}
            />
          </CardContent>
        </Card>

        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif">Add Website</CardTitle>
            <CardDescription className="text-xs font-sans">Crawl a website to add its content to the knowledge base</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <FiGlobe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="https://example.com"
                  value={crawlUrl}
                  onChange={(e) => setCrawlUrl(e.target.value)}
                  className="pl-9 bg-background border-border/40 font-sans text-sm"
                />
              </div>
              <Button onClick={handleCrawl} disabled={!crawlUrl.trim() || loading} className="bg-primary text-primary-foreground hover:bg-primary/90 font-sans">
                {loading ? <FiActivity className="w-4 h-4 animate-spin" /> : 'Add'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border-border/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-serif">Uploaded Sources</CardTitle>
              <CardDescription className="text-xs font-sans">{docList.length} document{docList.length !== 1 ? 's' : ''} in knowledge base</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => fetchDocuments(RAG_ID)} disabled={loading} className="border-border/40 font-sans text-xs h-8">
              <FiActivity className={cn('w-3.5 h-3.5 mr-1.5', loading && 'animate-spin')} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading && docList.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-12 bg-muted/50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : docList.length === 0 ? (
            <div className="text-center py-8">
              <FiDatabase className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground font-sans">No documents uploaded yet</p>
              <p className="text-xs text-muted-foreground mt-1 font-sans">Upload files or add a website to get started</p>
            </div>
          ) : (
            <div className="space-y-2">
              {docList.map((doc, i) => (
                <div key={doc.id || i} className="flex items-center gap-3 p-3 rounded-lg bg-background border border-border/20 hover:border-border/40 transition-colors">
                  {getFileIcon(doc.fileName)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium font-sans text-foreground truncate">{doc.fileName}</p>
                    <p className="text-xs text-muted-foreground font-sans">
                      {doc.fileType?.toUpperCase() ?? 'DOC'}
                      {doc.uploadedAt ? ` -- Uploaded ${formatTimestamp(doc.uploadedAt)}` : ''}
                      {doc.status ? ` -- ${doc.status}` : ''}
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.fileName)} className="text-muted-foreground hover:text-red-600 h-8 w-8 p-0">
                    <FiTrash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================
// SETTINGS SCREEN
// ============================================================
function SettingsScreen() {
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_SETTINGS)
  const [saveMsg, setSaveMsg] = useState('')
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('voice-receptionist-settings')
      if (stored) {
        const parsed = JSON.parse(stored)
        setSettings(prev => ({ ...prev, ...parsed }))
      }
    } catch {
      // ignore parse errors
    }
    setLoaded(true)
  }, [])

  const handleSave = () => {
    try {
      localStorage.setItem('voice-receptionist-settings', JSON.stringify(settings))
      setSaveMsg('Settings saved successfully')
      setTimeout(() => setSaveMsg(''), 3000)
    } catch {
      setSaveMsg('Failed to save settings')
    }
  }

  const updateField = (field: keyof BusinessSettings, value: string) => {
    setSettings(prev => ({ ...prev, [field]: value }))
  }

  if (!loaded) return null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-serif text-foreground tracking-wide">Settings</h1>
          <p className="text-sm text-muted-foreground font-sans">Configure your AI receptionist behavior and business information</p>
        </div>
        <Button onClick={handleSave} className="bg-primary text-primary-foreground hover:bg-primary/90 font-sans">
          <FiSave className="w-4 h-4 mr-2" /> Save Settings
        </Button>
      </div>

      {saveMsg && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-200 text-sm text-green-700 font-sans">
          <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
          {saveMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif">Business Information</CardTitle>
            <CardDescription className="text-xs font-sans">General details about your business</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Business Name</Label>
              <Input value={settings.businessName} onChange={(e) => updateField('businessName', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm" />
            </div>
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Address</Label>
              <Input value={settings.address} onChange={(e) => updateField('address', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm" />
            </div>
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Phone Number</Label>
              <Input value={settings.phone} onChange={(e) => updateField('phone', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm" />
            </div>
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Hours of Operation</Label>
              <Textarea value={settings.hoursOfOperation} onChange={(e) => updateField('hoursOfOperation', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm min-h-[80px]" rows={3} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif">Greeting Configuration</CardTitle>
            <CardDescription className="text-xs font-sans">Customize how the AI receptionist greets callers</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Custom Greeting</Label>
              <Textarea value={settings.greeting} onChange={(e) => updateField('greeting', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm min-h-[80px]" rows={3} />
            </div>
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Tone</Label>
              <Select value={settings.tone} onValueChange={(v) => updateField('tone', v)}>
                <SelectTrigger className="mt-1 bg-background border-border/40 font-sans text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Professional">Professional</SelectItem>
                  <SelectItem value="Friendly">Friendly</SelectItem>
                  <SelectItem value="Casual">Casual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-border/30 lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif">Escalation Rules</CardTitle>
            <CardDescription className="text-xs font-sans">Define when the AI should transfer callers to a live agent</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Escalation Criteria</Label>
              <Textarea value={settings.escalationRules} onChange={(e) => updateField('escalationRules', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm min-h-[120px]" rows={5} />
            </div>
            <div>
              <Label className="text-xs font-semibold tracking-wide uppercase text-muted-foreground font-sans">Fallback Message</Label>
              <Textarea value={settings.fallbackMessage} onChange={(e) => updateField('fallbackMessage', e.target.value)} className="mt-1 bg-background border-border/40 font-sans text-sm min-h-[60px]" rows={2} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// ============================================================
// SIDEBAR
// ============================================================
function Sidebar({ activeScreen, onNavigate, agentActive }: { activeScreen: NavScreen; onNavigate: (s: NavScreen) => void; agentActive: boolean }) {
  const navItems: { id: NavScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiGrid className="w-4.5 h-4.5" /> },
    { id: 'calllog', label: 'Call Log', icon: <FiList className="w-4.5 h-4.5" /> },
    { id: 'knowledgebase', label: 'Knowledge Base', icon: <FiDatabase className="w-4.5 h-4.5" /> },
    { id: 'settings', label: 'Settings', icon: <FiSettings className="w-4.5 h-4.5" /> },
  ]

  return (
    <aside className="w-64 bg-card border-r border-border/30 flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-border/30">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-primary rounded-lg">
            <FiPhone className="w-4.5 h-4.5 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-bold font-serif text-foreground tracking-wide leading-tight">Voice AI</h2>
            <p className="text-xs text-muted-foreground font-sans leading-tight">Receptionist</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-sans font-medium transition-colors',
              activeScreen === item.id
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
            )}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-border/30">
        <div className="flex items-center gap-2 px-3 py-2">
          <span className={cn('w-2 h-2 rounded-full flex-shrink-0', agentActive ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground')} />
          <span className="text-xs font-sans text-muted-foreground">
            Agent: <span className={cn('font-medium', agentActive ? 'text-green-700' : 'text-muted-foreground')}>{agentActive ? 'Active' : 'Inactive'}</span>
          </span>
        </div>

        <Separator className="my-3 bg-border/30" />

        <div className="px-3">
          <p className="text-[10px] font-sans tracking-wide uppercase text-muted-foreground mb-1">Powered by</p>
          <div className="flex items-center gap-1.5">
            <FiVolume2 className="w-3 h-3 text-primary" />
            <span className="text-xs font-sans font-medium text-foreground">Voice Receptionist Agent</span>
          </div>
          <p className="text-[10px] font-sans text-muted-foreground mt-0.5 font-mono">ID: {VOICE_AGENT_ID.slice(0, 12)}...</p>
        </div>
      </div>
    </aside>
  )
}

// ============================================================
// MOBILE NAV
// ============================================================
function MobileNav({ activeScreen, onNavigate }: { activeScreen: NavScreen; onNavigate: (s: NavScreen) => void }) {
  const navItems: { id: NavScreen; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <FiGrid className="w-5 h-5" /> },
    { id: 'calllog', label: 'Calls', icon: <FiList className="w-5 h-5" /> },
    { id: 'knowledgebase', label: 'KB', icon: <FiDatabase className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-card border-t border-border/30 md:hidden">
      <div className="flex items-center justify-around py-2">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={cn(
              'flex flex-col items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-sans transition-colors',
              activeScreen === item.id ? 'text-primary' : 'text-muted-foreground'
            )}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// PAGE (DEFAULT EXPORT)
// ============================================================
export default function Page() {
  const [activeScreen, setActiveScreen] = useState<NavScreen>('dashboard')
  const [calls, setCalls] = useState<CallRecord[]>(MOCK_CALLS)
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(null)
  const [agentActive, setAgentActive] = useState(true)

  useEffect(() => {
    try {
      const storedCalls = localStorage.getItem('voice-receptionist-calls')
      if (storedCalls) {
        const parsed = JSON.parse(storedCalls)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCalls(parsed)
        }
      }
    } catch {
      // use default mock data
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('voice-receptionist-calls', JSON.stringify(calls))
    } catch {
      // ignore storage errors
    }
  }, [calls])

  const handleSaveNotes = (id: string, notes: string) => {
    setCalls(prev => prev.map(c => c.id === id ? { ...c, notes } : c))
    if (selectedCall?.id === id) {
      setSelectedCall(prev => prev ? { ...prev, notes } : prev)
    }
  }

  const handleCallComplete = (transcript: TranscriptEntry[]) => {
    if (transcript.length === 0) return

    const purposeText = transcript.find(t => t.role === 'user')?.text ?? 'Voice call'
    const summaryParts = transcript.map(t => `${t.role === 'user' ? 'Caller' : 'Agent'}: ${t.text}`).join('\n')

    const newCall: CallRecord = {
      id: `call-${Date.now()}`,
      callerName: 'Live Test Call',
      callerPhone: 'In-App',
      callPurpose: purposeText.length > 80 ? purposeText.slice(0, 80) + '...' : purposeText,
      callSummary: summaryParts.length > 500 ? summaryParts.slice(0, 500) + '...' : summaryParts,
      callDuration: '0:00',
      status: 'Answered',
      timestamp: new Date().toISOString(),
      escalationNeeded: false,
      followUpRequired: false,
      keyDetails: ['Live voice test call', `${transcript.length} transcript entries`],
      transcriptSnippet: transcript[0]?.text ?? '',
      notes: ''
    }

    setCalls(prev => [newCall, ...prev])
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return (
          <DashboardScreen
            calls={calls}
            onViewCall={setSelectedCall}
            onCallComplete={handleCallComplete}
            agentActive={agentActive}
            onToggleAgent={() => setAgentActive(prev => !prev)}
          />
        )
      case 'calllog':
        return <CallLogScreen calls={calls} onViewCall={setSelectedCall} />
      case 'knowledgebase':
        return <KnowledgeBaseScreen />
      case 'settings':
        return <SettingsScreen />
      default:
        return null
    }
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex">
          <div className="hidden md:block">
            <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} agentActive={agentActive} />
          </div>
          <main className="flex-1 min-h-screen">
            <div className="p-4 md:p-6 lg:p-8 pb-20 md:pb-8">
              {renderScreen()}
            </div>
          </main>
        </div>
        <MobileNav activeScreen={activeScreen} onNavigate={setActiveScreen} />
        {selectedCall && (
          <CallDetailModal
            call={selectedCall}
            onClose={() => setSelectedCall(null)}
            onSaveNotes={handleSaveNotes}
          />
        )}
      </div>
    </ErrorBoundary>
  )
}
