"""High-level NavigationService decoupling graph algorithms from HTTP/UI layers."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Iterable

from algorithms.alternative_routes import find_k_shortest_routes
from algorithms.bfs import bfs_reachable_locations, bfs_shortest_hops
from algorithms.dfs import dfs_explore
from algorithms.dijkstra import dijkstra_shortest_path
from algorithms.graph import WeightedGraph
from algorithms.route_reconstruction import DEFAULT_WALKING_SPEED_MPS
from models.edge import Edge
from models.location import Location
from models.route_result import RouteResult


class NavigationService:
    """Provides campus pathfinding, search, blocking, and algorithm comparison."""

    def __init__(
        self,
        graph: WeightedGraph,
        *,
        campus_name: str = "RAAHI Demonstration Campus",
        disclaimer: str = "",
    ) -> None:
        self.graph = graph
        self.campus_name = campus_name
        self.disclaimer = disclaimer

    @classmethod
    def from_json_file(cls, json_path: str | Path) -> NavigationService:
        """Load a campus graph from a structured JSON dataset."""
        path = Path(json_path)
        if not path.exists():
            raise FileNotFoundError(f"Campus dataset not found: {path}")

        with path.open("r", encoding="utf-8") as fh:
            payload = json.load(fh)

        graph = WeightedGraph(
            dataset_type=payload.get("dataset_type", "demonstration")
        )
        for loc_data in payload.get("locations", []):
            graph.add_node(Location.from_dict(loc_data))
        for edge_data in payload.get("edges", []):
            graph.add_edge(Edge.from_dict(edge_data))

        issues = graph.validate_integrity()
        if issues:
            raise ValueError(f"Campus dataset integrity check failed: {issues}")

        return cls(
            graph,
            campus_name=payload.get("campus_name", "RAAHI Demonstration Campus"),
            disclaimer=payload.get("disclaimer", ""),
        )

    def find_shortest_route(
        self,
        source: str,
        destination: str,
        *,
        accessible_only: bool = False,
        blocked_edges: Iterable[str] | None = None,
        walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
        trace: bool = False,
    ) -> RouteResult:
        """Calculate the shortest walking-distance route using Dijkstra."""
        return dijkstra_shortest_path(
            self.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_edges,
            walking_speed_mps=walking_speed_mps,
            trace=trace,
        )

    def find_minimum_hop_route(
        self,
        source: str,
        destination: str,
        *,
        accessible_only: bool = False,
        blocked_edges: Iterable[str] | None = None,
        walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
        trace: bool = False,
    ) -> RouteResult:
        """Calculate the minimum-edge (fewest hops) route using BFS."""
        return bfs_shortest_hops(
            self.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_edges,
            walking_speed_mps=walking_speed_mps,
            trace=trace,
        )

    def explore_reachable_locations(
        self,
        source: str,
        destination: str | None = None,
        *,
        method: str = "dfs",
        accessible_only: bool = False,
        blocked_edges: Iterable[str] | None = None,
        walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
        trace: bool = False,
    ) -> dict[str, Any]:
        """Explore reachable campus locations via DFS or BFS."""
        method_lower = method.lower()
        if method_lower == "dfs":
            result = dfs_explore(
                self.graph,
                source,
                destination,
                accessible_only=accessible_only,
                blocked_edges=blocked_edges,
                walking_speed_mps=walking_speed_mps,
                trace=trace,
            )
            return result.to_dict()
        if method_lower == "bfs":
            reachable = bfs_reachable_locations(
                self.graph,
                source,
                accessible_only=accessible_only,
                blocked_edges=blocked_edges,
            )
            return {
                "success": len(reachable) > 0,
                "algorithm": "BFS-Reachability",
                "source": source,
                "reachable_locations": reachable,
                "reachable_count": len(reachable),
            }
        raise ValueError(f"Unsupported exploration method: {method!r}")

    def find_alternative_routes(
        self,
        source: str,
        destination: str,
        *,
        k: int = 3,
        accessible_only: bool = False,
        blocked_edges: Iterable[str] | None = None,
        walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
    ) -> list[RouteResult]:
        """Discover up to k distinct loopless routes ranked by distance."""
        return find_k_shortest_routes(
            self.graph,
            source,
            destination,
            k=k,
            accessible_only=accessible_only,
            blocked_edges=blocked_edges,
            walking_speed_mps=walking_speed_mps,
        )

    def block_pathway(self, edge_id: str) -> Edge:
        """Temporarily mark a pathway edge as blocked."""
        self.graph.block_pathway(edge_id)
        return self.graph.get_edge(edge_id)

    def unblock_pathway(self, edge_id: str) -> Edge:
        """Unblock a previously blocked pathway edge."""
        self.graph.unblock_pathway(edge_id)
        return self.graph.get_edge(edge_id)

    def get_location(self, location_id: str) -> dict[str, Any]:
        """Retrieve a single location dictionary by ID."""
        return self.graph.get_location(location_id).to_dict()

    def search_locations(
        self,
        query: str = "",
        *,
        category: str | None = None,
        accessible_only: bool = False,
        include_intersections: bool = False,
    ) -> list[dict[str, Any]]:
        """Search campus locations by name, category, ID, or description."""
        q = query.strip().lower()
        matches: list[dict[str, Any]] = []
        for loc in self.graph.get_all_nodes():
            if not loc.active:
                continue
            if not include_intersections and loc.node_type == "intersection":
                continue
            if category and loc.category.lower() != category.lower():
                continue
            if accessible_only and not loc.accessible:
                continue
            if q:
                haystack = " ".join(
                    [loc.id, loc.name, loc.category, loc.description, loc.building_id or ""]
                ).lower()
                if q not in haystack:
                    continue
            matches.append(loc.to_dict())
        return matches

    def get_graph_data(self) -> dict[str, Any]:
        """Return full serializable campus graph snapshot for visualization/API."""
        nodes = [loc.to_dict() for loc in self.graph.get_all_nodes()]
        edges = [edge.to_dict() for edge in self.graph.get_all_edges()]
        return {
            "campus_name": self.campus_name,
            "dataset_type": self.graph.dataset_type,
            "disclaimer": self.disclaimer,
            "node_count": len(nodes),
            "edge_count": len(edges),
            "nodes": nodes,
            "edges": edges,
        }

    def compare_algorithms(
        self,
        source: str,
        destination: str,
        *,
        accessible_only: bool = False,
        blocked_edges: Iterable[str] | None = None,
        walking_speed_mps: float = DEFAULT_WALKING_SPEED_MPS,
        trace: bool = False,
    ) -> dict[str, Any]:
        """Run Dijkstra, BFS, and DFS on the same query and compare outcomes."""
        blocked_list = list(blocked_edges) if blocked_edges else []

        dijkstra_res = dijkstra_shortest_path(
            self.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_list,
            walking_speed_mps=walking_speed_mps,
            trace=trace,
        )
        bfs_res = bfs_shortest_hops(
            self.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_list,
            walking_speed_mps=walking_speed_mps,
            trace=trace,
        )
        dfs_res = dfs_explore(
            self.graph,
            source,
            destination,
            accessible_only=accessible_only,
            blocked_edges=blocked_list,
            walking_speed_mps=walking_speed_mps,
            trace=trace,
        )

        return {
            "source": source,
            "destination": destination,
            "accessible_only": accessible_only,
            "blocked_edges": blocked_list,
            "algorithm_purposes": {
                "Dijkstra": (
                    "Guarantees the minimum walking distance (weighted shortest path) "
                    "using a min-heap priority queue."
                ),
                "BFS": (
                    "Guarantees the minimum number of pathway segments (edges/hops) "
                    "using a FIFO queue; ignores edge weights during discovery."
                ),
                "DFS": (
                    "Explores graph connectivity deeply using a LIFO stack; finds a valid "
                    "path if one exists but does not guarantee shortest distance or fewest hops."
                ),
            },
            "note": (
                "Execution time alone does not determine navigation quality; "
                "Dijkstra is the default for shortest walking distance."
            ),
            "results": {
                "dijkstra": dijkstra_res.to_dict(),
                "bfs": bfs_res.to_dict(),
                "dfs": dfs_res.to_dict(),
            },
        }
