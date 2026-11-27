# SimpleCache review

The review is in `SimpleCache-review.md`. The prompt file is unchanged.

The minute starts at `put` and does not slide on `get`. `get` returns `V?`, so a stored null is a real value. Keys are non-null. Nothing outside this class expires entries or caps the map.

Nothing to build or run.
