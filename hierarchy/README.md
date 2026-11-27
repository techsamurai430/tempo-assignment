# Hierarchy filter

`filter` and the tests are in `Take Home Assessment - Hierarchy.kt`. The task text at the top is unchanged.

The forest is already a DFS list of ids and depths, so this is one pass. A boolean per depth records whether the node open at that depth was kept. The node at depth `d - 1` is the parent, so a node stays only when its id matches and that parent stayed. Roots only have to match. Kept nodes keep their depth, which is still correct because every ancestor was kept. Time and extra memory are linear in the number of nodes.

I used the depth rules in the file: first depth is 0, and the next depth grows by at most one. Ids are unique. The predicate runs once per node. An empty hierarchy stays empty.

No build file. Open the file in IntelliJ with the Kotlin plugin and run `FilterTest`. The sample `nodeId % 3 != 0` expects `[1:0, 2:1, 5:1, 8:0, 10:1, 11:2]`.
