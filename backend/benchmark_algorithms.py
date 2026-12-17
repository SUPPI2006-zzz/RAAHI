"""Reproducible performance benchmark for BFS, DFS, and Dijkstra."""

from __future__ import annotations

import random
import statistics
import time

from algorithms.bfs import bfs_shortest_hops
from algorithms.dfs import dfs_explore
from algorithms.dijkstra import dijkstra_shortest_path
from algorithms.graph import WeightedGraph
from models.edge import Edge
from models.location import Location


def generate_synthetic_graph(num_nodes: int, seed: int = 42) -> WeightedGraph:
    """Generate a reproducible connected weighted graph with ~3*N edges."""
    rng = random.Random(seed)
    g = WeightedGraph(dataset_type="synthetic_benchmark")

    for i in range(num_nodes):
        g.add_node(
            Location(
                id=f"n_{i}",
                name=f"Node {i}",
                category="benchmark",
                coordinates=(float(i % 50) * 10.0, float(i // 50) * 10.0),
            )
        )

    edge_idx = 0
    # Spanning backbone ensures full connectivity
    for i in range(num_nodes - 1):
        g.add_edge(
            Edge(
                id=f"e_{edge_idx}",
                source=f"n_{i}",
                destination=f"n_{i + 1}",
                distance=round(rng.uniform(10.0, 120.0), 2),
            )
        )
        edge_idx += 1

    # Add deterministic sparse cross-edges (~2*N additional edges)
    for i in range(num_nodes):
        for _ in range(2):
            target = rng.randrange(0, num_nodes)
            if target != i:
                g.add_edge(
                    Edge(
                        id=f"e_{edge_idx}",
                        source=f"n_{i}",
                        destination=f"n_{target}",
                        distance=round(rng.uniform(15.0, 200.0), 2),
                    )
                )
                edge_idx += 1
    return g


def benchmark_suite(
    sizes: tuple[int, ...] = (100, 500, 1000), repeats: int = 7
) -> list[dict[str, object]]:
    """Run repeated perf_counter benchmarks with tracing disabled."""
    rows: list[dict[str, object]] = []
    for n in sizes:
        g = generate_synthetic_graph(n, seed=2026 + n)
        source = "n_0"
        destination = f"n_{n - 1}"

        for name, fn in (
            ("BFS", bfs_shortest_hops),
            ("DFS", dfs_explore),
            ("Dijkstra", dijkstra_shortest_path),
        ):
            timings_ms: list[float] = []
            last_res = None
            for _ in range(repeats):
                t0 = time.perf_counter()
                last_res = fn(g, source, destination, trace=False)
                timings_ms.append((time.perf_counter() - t0) * 1000.0)

            rows.append(
                {
                    "nodes": n,
                    "edges": g.edge_count(),
                    "algorithm": name,
                    "median_ms": round(statistics.median(timings_ms), 4),
                    "nodes_explored": last_res.nodes_explored if last_res else 0,
                    "edges_examined": last_res.edges_examined if last_res else 0,
                    "success": last_res.success if last_res else False,
                }
            )
    return rows


if __name__ == "__main__":
    print("RAAHI Algorithm Performance Benchmark (trace=False, median of 7 runs)")
    print("-" * 78)
    print(
        f"{'Nodes':>6} | {'Edges':>6} | {'Algorithm':<10} | {'Median (ms)':>11} | {'Explored':>8} | {'Examined':>8}"
    )
    print("-" * 78)
    for row in benchmark_suite():
        print(
            f"{row['nodes']:>6} | {row['edges']:>6} | {row['algorithm']:<10} | "
            f"{row['median_ms']:>11.4f} | {row['nodes_explored']:>8} | {row['edges_examined']:>8}"
        )
