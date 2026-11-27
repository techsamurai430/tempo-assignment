import kotlin.test.*

// The task:
// 1. Read and understand the Hierarchy data structure described in this file.
// 2. Implement filter() function.
// 3. Implement more test cases.
//
// The task should take 30-90 minutes.
//
// When assessing the submission, we will pay attention to:
// - correctness, efficiency, and clarity of the code;
// - the test cases.

/**
 * A `Hierarchy` stores an arbitrary _forest_ (an ordered collection of ordered trees)
 * as an array of node IDs in the order of DFS traversal, combined with a parallel array of node depths.
 *
 * Parent-child relationships are identified by the position in the array and the associated depth.
 * Each tree root has depth 0, its children have depth 1 and follow it in the array, their children have depth 2 and follow them, etc.
 *
 * Example:
 * ```
 * nodeIds: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11
 * depths:  0, 1, 2, 3, 1, 0, 1, 0, 1, 1, 2
 * ```
 *
 * the forest can be visualized as follows:
 * ```
 * 1
 * - 2
 * - - 3
 * - - - 4
 * - 5
 * 6
 * - 7
 * 8
 * - 9
 * - 10
 * - - 11
 *```
 * 1 is a parent of 2 and 5, 2 is a parent of 3, etc. Note that depth is equal to the number of hyphens for each node.
 *
 * Invariants on the depths array:
 *  * Depth of the first element is 0.
 *  * If the depth of a node is `D`, the depth of the next node in the array can be:
 *      * `D + 1` if the next node is a child of this node;
 *      * `D` if the next node is a sibling of this node;
 *      * `d < D` - in this case the next node is not related to this node.
 */
interface Hierarchy {
  /** The number of nodes in the hierarchy. */
  val size: Int

  /**
   * Returns the unique ID of the node identified by the hierarchy index. The depth for this node will be `depth(index)`.
   * @param index must be non-negative and less than [size]
   * */
  fun nodeId(index: Int): Int

  /**
   * Returns the depth of the node identified by the hierarchy index. The unique ID for this node will be `nodeId(index)`.
   * @param index must be non-negative and less than [size]
   * */
  fun depth(index: Int): Int

  fun formatString(): String {
    return (0 until size).joinToString(
      separator = ", ",
      prefix = "[",
      postfix = "]"
    ) { i -> "${nodeId(i)}:${depth(i)}" }
  }
}

/**
 * A node is present in the filtered hierarchy iff its node ID passes the predicate and all of its ancestors pass it as well.
 */
fun Hierarchy.filter(nodeIdPredicate: (Int) -> Boolean): Hierarchy {
  val ids = IntArray(size)
  val depthsOut = IntArray(size)
  // keptAtDepth[d] is the keep/drop result of the node currently open at depth d.
  // A child is eligible only when that parent was kept. Surviving nodes keep their original depth.
  val keptAtDepth = BooleanArray(size)
  var written = 0

  for (i in 0 until size) {
    val d = depth(i)
    val keep = nodeIdPredicate(nodeId(i)) && (d == 0 || keptAtDepth[d - 1])
    keptAtDepth[d] = keep
    if (!keep) continue
    ids[written] = nodeId(i)
    depthsOut[written] = d
    written++
  }

  return ArrayBasedHierarchy(ids.copyOf(written), depthsOut.copyOf(written))
}

class ArrayBasedHierarchy(
  private val myNodeIds: IntArray,
  private val myDepths: IntArray,
) : Hierarchy {
  override val size: Int = myDepths.size

  override fun nodeId(index: Int): Int = myNodeIds[index]

  override fun depth(index: Int): Int = myDepths[index]
}

class FilterTest {
  @Test
  fun testFilter() {
    val unfiltered: Hierarchy = ArrayBasedHierarchy(
      intArrayOf(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11),
      intArrayOf(0, 1, 2, 3, 1, 0, 1, 0, 1, 1, 2))
    val filteredActual: Hierarchy = unfiltered.filter { nodeId -> nodeId % 3 != 0 }
    val filteredExpected: Hierarchy = ArrayBasedHierarchy(
      intArrayOf(1, 2, 5, 8, 10, 11),
      intArrayOf(0, 1, 1, 0, 1, 2))
    assertEquals(filteredExpected.formatString(), filteredActual.formatString())
  }

  @Test
  fun emptyHierarchyStaysEmpty() {
    val empty = hierarchy(intArrayOf(), intArrayOf())
    assertEquals("[]", empty.filter { true }.formatString())
  }

  @Test
  fun keepsEveryNodeWhenAllMatch() {
    val source = sample()
    assertEquals(source.formatString(), source.filter { true }.formatString())
  }

  @Test
  fun dropsEveryNodeWhenNoneMatch() {
    val source = sample()
    assertEquals("[]", source.filter { false }.formatString())
  }

  @Test
  fun singleNode() {
    val source = hierarchy(intArrayOf(4), intArrayOf(0))
    assertEquals("[4:0]", source.filter { it == 4 }.formatString())
    assertEquals("[]", source.filter { it != 4 }.formatString())
  }

  @Test
  fun droppingARootDropsThatTreeAndKeepsTheNextOne() {
    // 6 is a root. 7 is its only child, so both go. 8 and its children stay.
    val source = sample()
    val expected = hierarchy(
      intArrayOf(1, 2, 3, 4, 5, 8, 9, 10, 11),
      intArrayOf(0, 1, 2, 3, 1, 0, 1, 1, 2),
    )
    assertEquals(expected.formatString(), source.filter { it != 6 }.formatString())
  }

  @Test
  fun droppingAnInternalNodeDropsDescendantsButKeepsSiblings() {
    // 2 is removed, so 3 and 4 go with it. 5 is 2's sibling under 1 and stays.
    val source = sample()
    val expected = hierarchy(
      intArrayOf(1, 5, 6, 7, 8, 9, 10, 11),
      intArrayOf(0, 1, 0, 1, 0, 1, 1, 2),
    )
    assertEquals(expected.formatString(), source.filter { it != 2 }.formatString())
  }

  @Test
  fun droppingALeafKeepsTheRestOfTheChain() {
    val source = hierarchy(
      intArrayOf(1, 2, 3),
      intArrayOf(0, 1, 2),
    )
    val expected = hierarchy(
      intArrayOf(1, 2),
      intArrayOf(0, 1),
    )
    assertEquals(expected.formatString(), source.filter { it != 3 }.formatString())
  }

  private fun sample(): Hierarchy = hierarchy(
    intArrayOf(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11),
    intArrayOf(0, 1, 2, 3, 1, 0, 1, 0, 1, 1, 2),
  )

  private fun hierarchy(ids: IntArray, depths: IntArray): Hierarchy =
    ArrayBasedHierarchy(ids, depths)
}