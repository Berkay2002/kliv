/** The few Redis commands that lib/subscribers.ts uses, in memory. */
export function createFakeRedis() {
  const values = new Map<string, string>()
  /** When a value ends, in milliseconds. */
  const ends = new Map<string, number>()
  const sets = new Map<string, Set<string>>()
  const hashes = new Map<string, Map<string, string>>()
  const set = (key: string) => sets.get(key) ?? sets.set(key, new Set()).get(key)!
  const hash = (key: string) => hashes.get(key) ?? hashes.set(key, new Map()).get(key)!

  const commands = {
    // It always ends: that is how the site uses it.
    set: async (key: string, value: string, { condition, expiration }: { condition?: 'NX'; expiration: { value: number } }) => {
      if (condition && values.has(key) && Date.now() < ends.get(key)!) return null
      ends.set(key, Date.now() + expiration.value * 1000)
      values.set(key, value)
      return 'OK'
    },
    get: async (key: string) => values.get(key) ?? null,
    incr: async (key: string) => { const next = Number(values.get(key) ?? 0) + 1; values.set(key, String(next)); return next },
    expire: async () => 1,
    del: async (key: string) => Number([values, sets, hashes].filter(map => map.delete(key)).length),
    sAdd: async (key: string, value: string | string[]) => [value].flat().filter(item => !set(key).has(item) && set(key).add(item)).length,
    sRem: async (key: string, value: string) => Number(set(key).delete(value)),
    sCard: async (key: string) => set(key).size,
    sMembers: async (key: string) => [...set(key)],
    sIsMember: async (key: string, value: string) => Number(set(key).has(value)),
    hGetAll: async (key: string) => Object.fromEntries(hash(key)),
    hGet: async (key: string, field: string) => hash(key).get(field) ?? null,
    hExists: async (key: string, field: string) => Number(hash(key).has(field)),
    hKeys: async (key: string) => [...hash(key).keys()],
    hLen: async (key: string) => hash(key).size,
    hDel: async (key: string, field: string | string[]) => [field].flat().filter(name => hash(key).delete(name)).length,
    hSetNX: async (key: string, field: string, value: string) => Number(!hash(key).has(field) && !!hash(key).set(field, value)),
    hSet: async (key: string, field: string | Record<string, string>, value = '') => {
      for (const [name, text] of Object.entries(typeof field === 'string' ? { [field]: value } : field)) hash(key).set(name, text)
      return 1
    },
  }
  type Name = keyof typeof commands
  const multi = () => {
    const queue: (() => Promise<unknown>)[] = []
    const run = async () => { const results = []; for (const step of queue) results.push(await step()); return results }
    const chain: Record<string, unknown> = { exec: run, execTyped: run }
    for (const name of Object.keys(commands) as Name[]) {
      chain[name] = (...args: unknown[]) => { queue.push(() => (commands[name] as (...a: unknown[]) => Promise<unknown>)(...args)); return chain }
    }
    return chain
  }
  return { ...commands, multi, on() {}, isReady: true, isOpen: true, destroy() {}, connect: async () => {}, reset: () => { values.clear(); sets.clear(); hashes.clear() } }
}
