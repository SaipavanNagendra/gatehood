import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { apiGet, apiGetPage } from '../lib/api'
import type { Building, Flat, FlatMembership, Society } from '../lib/types'
import { useAuth } from './AuthContext'

interface SocietyState {
  society: Society | null
  buildings: Building[]
  flats: Flat[]
  myMemberships: FlatMembership[]
  loading: boolean
}

interface SocietyActions {
  refresh: () => Promise<void>
  refreshFlats: () => Promise<void>
  refreshMemberships: () => Promise<void>
  flatLabel: (flatId: string | Flat | undefined | null) => string
  myFlatIds: string[]
}

const SocietyContext = createContext<(SocietyState & SocietyActions) | null>(null)

export function SocietyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [society, setSociety] = useState<Society | null>(null)
  const [buildings, setBuildings] = useState<Building[]>([])
  const [flats, setFlats] = useState<Flat[]>([])
  const [myMemberships, setMyMemberships] = useState<FlatMembership[]>([])
  const [loading, setLoading] = useState(false)

  const refreshFlats = useCallback(async () => {
    if (!user?.societyId) return
    const [{ items: bld }, { items: flt }] = await Promise.all([
      apiGetPage<Building>('/societies/buildings').catch(() => ({ items: [] as Building[] })),
      apiGetPage<Flat>('/societies/flats', { params: { limit: 500 } }).catch(() => ({ items: [] as Flat[] })),
    ])
    setBuildings(bld)
    setFlats(flt)
  }, [user?.societyId])

  const refreshMemberships = useCallback(async () => {
    if (!user || user.role === 'SUPER_ADMIN' || user.role === 'SOCIETY_ADMIN' || user.role === 'WATCHMAN') {
      setMyMemberships([])
      return
    }
    const list = await apiGet<FlatMembership[]>('/flat-memberships', { params: { userId: user.id } }).catch(() => [])
    setMyMemberships(list)
  }, [user])

  const refresh = useCallback(async () => {
    if (!user?.societyId) return
    setLoading(true)
    try {
      const soc = await apiGet<Society>('/societies/me').catch(() => null)
      if (soc) setSociety(soc)
      await Promise.all([refreshFlats(), refreshMemberships()])
    } finally {
      setLoading(false)
    }
  }, [user?.societyId, refreshFlats, refreshMemberships])

  useEffect(() => {
    if (user?.societyId) refresh()
    else {
      setSociety(null)
      setBuildings([])
      setFlats([])
      setMyMemberships([])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.societyId, user?.id])

  const flatLabel = useCallback(
    (flatRef: string | Flat | undefined | null) => {
      if (!flatRef) return '—'
      const flat = typeof flatRef === 'string' ? flats.find((f) => f._id === flatRef) : flatRef
      if (!flat) return typeof flatRef === 'string' ? flatRef.slice(-6) : '—'
      const building = buildings.find((b) => b._id === (typeof flat.buildingId === 'string' ? flat.buildingId : ''))
      return building ? `${building.name} · ${flat.flatNumber}` : flat.flatNumber
    },
    [flats, buildings],
  )

  const myFlatIds = useMemo(
    () => myMemberships.filter((m) => m.status === 'ACTIVE').map((m) => (typeof m.flatId === 'string' ? m.flatId : m.flatId._id)),
    [myMemberships],
  )

  const value = useMemo<SocietyState & SocietyActions>(
    () => ({ society, buildings, flats, myMemberships, loading, refresh, refreshFlats, refreshMemberships, flatLabel, myFlatIds }),
    [society, buildings, flats, myMemberships, loading, refresh, refreshFlats, refreshMemberships, flatLabel, myFlatIds],
  )

  return <SocietyContext.Provider value={value}>{children}</SocietyContext.Provider>
}

export function useSociety() {
  const ctx = useContext(SocietyContext)
  if (!ctx) throw new Error('useSociety must be used inside SocietyProvider')
  return ctx
}
