import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.ts'
import { useProfile } from './profileStore.ts'

type SaveData = Pick<ReturnType<typeof useProfile.getState>,
  'coins' | 'gems' | 'materials' | 'owned' | 'team' | 'wins' | 'losses' | 'packsOpened'>

const pick = (): SaveData => {
  const s = useProfile.getState()
  return { coins: s.coins, gems: s.gems, materials: s.materials, owned: s.owned, team: s.team, wins: s.wins, losses: s.losses, packsOpened: s.packsOpened }
}

let applyingRemote = false
let timer: ReturnType<typeof setTimeout> | undefined

async function pull(user: User) {
  if (!supabase) return
  const { data } = await supabase.from('profiles').select('data').eq('user_id', user.id).maybeSingle()
  if (data?.data) {
    applyingRemote = true
    useProfile.setState(data.data as SaveData)
    applyingRemote = false
  } else {
    await push(user) // first login: upload the local save
  }
}

async function push(user: User) {
  if (!supabase) return
  await supabase.from('profiles').upsert({ user_id: user.id, data: pick(), updated_at: new Date().toISOString() })
}

interface Auth {
  user: User | null
  ready: boolean
  error: string | null
  syncing: boolean
  init: () => void
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const useAuth = create<Auth>((set, get) => ({
  user: null, ready: !supabase, error: null, syncing: false,
  init: () => {
    if (!supabase) return
    supabase.auth.onAuthStateChange((_e, session) => {
      const user = session?.user ?? null
      set({ user, ready: true })
      if (user) { set({ syncing: true }); void pull(user).finally(() => set({ syncing: false })) }
    })
    useProfile.subscribe(() => {
      const user = get().user
      if (!user || applyingRemote) return
      clearTimeout(timer)
      timer = setTimeout(() => void push(user), 1200)
    })
  },
  signIn: async (email, password) => {
    const { error } = await supabase!.auth.signInWithPassword({ email, password })
    set({ error: error?.message ?? null })
  },
  signUp: async (email, password) => {
    const { data, error } = await supabase!.auth.signUp({ email, password })
    set({ error: error?.message ?? (data.session ? null : 'Check your email to confirm your account, then sign in.') })
  },
  signOut: async () => { await supabase!.auth.signOut(); set({ user: null }) },
}))
