import { createBrowserClient } from '@supabase/ssr';

type BrowserClient = ReturnType<typeof createBrowserClient>;
type Step = { get: PropertyKey } | { args: unknown[] };

let cached: Promise<BrowserClient> | null = null;

function loadClient(): Promise<BrowserClient> {
  cached ??= fetch('/api/config', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) throw new Error('Gagal memuat konfigurasi Supabase.');
      const { url, anonKey } = await res.json();
      return createBrowserClient(url, anonKey);
    })
    .catch((err) => {
      cached = null;
      throw err;
    });
  return cached;
}

function replay(client: BrowserClient, steps: Step[]) {
  let target: any = client;
  let owner: any = client;
  for (const step of steps) {
    if ('get' in step) {
      owner = target;
      target = target[step.get];
    } else {
      target = Reflect.apply(target, owner, step.args);
    }
  }
  return target;
}

// Merekam rantai pemanggilan (mis. supabase.from('x').update().eq()) lalu menjalankannya
// setelah config dari /api/config siap, sehingga komponen client tidak perlu diubah.
function defer(steps: Step[]): any {
  return new Proxy(function () {}, {
    get(_, prop) {
      if (prop === 'then') {
        if (steps.length === 0) return undefined;
        return (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
          loadClient()
            .then((client) => replay(client, steps))
            .then(resolve, reject);
      }
      return defer([...steps, { get: prop }]);
    },
    apply(_, __, args) {
      return defer([...steps, { args }]);
    },
  });
}

export function createClient(): BrowserClient {
  return defer([]);
}
