# SimpleCache review

Read against the load in the prompt: thousands of reads a second, hundreds of writes, tens of threads. `ConcurrentHashMap` and the immutable entry are fine for the threading. I'd want these fixed before shipping.

## Expired entries never leave the map

`get` returns null once an entry is older than a minute, and leaves it in the map. It only goes away if that same key is written again. Quiet keys stay on the heap, so at this write rate the map grows without a ceiling, `size()` counts dead entries, and data that should be gone after a minute is still there in a heap dump.

If expiry starts deleting, delete the entry that was observed: `cache.remove(key, entry)`. `remove(key)` races with `put`. One thread can wipe a fresher value another thread just stored.

## No cap on live keys

Nothing evicts an entry that is still inside its minute. A burst of distinct keys runs the process out of memory. It needs a max size, most simply a max number of entries.

## The TTL follows the wall clock

Age is `currentTimeMillis() - timestamp`. That clock jumps when NTP steps it. A step forward expires a large part of the cache at once, and those reads all miss onto the backend. A step backward keeps stale values past the minute. `System.nanoTime()` doesn't jump. Nothing collapses concurrent misses either, so a hot key expiring sends every reader to the backend.

## A stored null looks like a miss

`get` returns `V?`, so a miss, an expired entry, and a cached null are all `null`. The map stores a `CacheEntry`, so a null value really can be cached, and the caller can't tell it from a miss. Reject null in `put`, or return a type that can represent both. A null key already throws from `ConcurrentHashMap`.
