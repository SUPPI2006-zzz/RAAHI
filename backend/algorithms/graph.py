"""Custom WeightedGraph implementation backed by an adjacency list."""

from __future__ import annotations

from typing import Any

from algorithms.queue_ds import Queue
from models.edge import Edge, validate_distance
from models.location import Location


class WeightedGraph:
    """Weighted campus graph using hash-map adjacency lists."""

    def __init__(self, dataset_type: str = "demonstration") -> None:
        self.dataset_type = dataset_type
        self._locations: dict[str, Location] = {}
        self._edges: dict[str, Edge] = {}
        # Maps node_id -> list of (neighbor_id, edge_id)
        self._adjacency: dict[str, list[tuple[str, str]]] = {}

    def add_node(self, location: Location) -> None:
        """Add a Location node to the graph. Rejects duplicate IDs."""
        if location.id in self._locations:
            raise ValueError(f"Duplicate location id: {location.id!r}")
        self._locations[location.id] = location
        self._adjacency[location.id] = []

    def remove_node(self, location_id: str) -> None:
        """Remove a node and all edges connected to it."""
        if location_id not in self._locations:
            raise KeyError(f"Location not found: {location_id!r}")

        edges_to_remove = [
            edge_id
            for edge_id, edge in self._edges.items()
            if edge.source == location_id or edge.destination == location_id
        ]
        for edge_id in edges_to_remove:
            self.remove_edge(edge_id)

        del self._adjacency[location_id]
        del self._locations[location_id]

    def update_node(self, location_id: str, **updates: Any) -> Location:
        """Update mutable fields of an existing Location node."""
        if location_id not in self._locations:
            raise KeyError(f"Location not found: {location_id!r}")
        if "id" in updates and updates["id"] != location_id:
            raise ValueError("Cannot change location id via update_node.")

        current = self._locations[location_id]
        data = current.to_dict()
        data.update(updates)
        updated = Location.from_dict(data)
        self._locations[location_id] = updated
        return updated

    def add_edge(self, edge: Edge) -> None:
        """Add a directed or bidirectional Edge to the graph."""
        if edge.id in self._edges:
            raise ValueError(f"Duplicate edge id: {edge.id!r}")
        if edge.source not in self._locations:
            raise KeyError(f"Source location not found: {edge.source!r}")
        if edge.destination not in self._locations:
            raise KeyError(f"Destination location not found: {edge.destination!r}")

        self._edges[edge.id] = edge
        self._adjacency[edge.source].append((edge.destination, edge.id))
        if edge.bidirectional and edge.source != edge.destination:
            self._adjacency[edge.destination].append((edge.source, edge.id))

    def remove_edge(self, edge_id: str) -> None:
        """Remove an edge from the graph and its adjacency lists."""
        if edge_id not in self._edges:
            raise KeyError(f"Edge not found: {edge_id!r}")
        edge = self._edges[edge_id]

        self._adjacency[edge.source] = [
            (nbr, eid)
            for nbr, eid in self._adjacency[edge.source]
            if eid != edge_id
        ]
        if edge.bidirectional and edge.source != edge.destination:
            self._adjacency[edge.destination] = [
                (nbr, eid)
                for nbr, eid in self._adjacency[edge.destination]
                if eid != edge_id
            ]
        del self._edges[edge_id]

    def update_edge_weight(self, edge_id: str, new_distance: float) -> Edge:
        """Update the distance weight of an existing edge after validation."""
        if edge_id not in self._edges:
            raise KeyError(f"Edge not found: {edge_id!r}")
        validated = validate_distance(new_distance)
        self._edges[edge_id].distance = validated
        return self._edges[edge_id]

    def get_location(self, location_id: str) -> Location:
        """Retrieve a Location by its ID."""
        if location_id not in self._locations:
            raise KeyError(f"Location not found: {location_id!r}")
        return self._locations[location_id]

    def has_location(self, location_id: str) -> bool:
        """Check whether a location ID exists in the graph."""
        return location_id in self._locations

    def get_edge(self, edge_id: str) -> Edge:
        """Retrieve an Edge by its ID."""
        if edge_id not in self._edges:
            raise KeyError(f"Edge not found: {edge_id!r}")
        return self._edges[edge_id]

    def block_pathway(self, edge_id: str) -> None:
        """Mark a pathway edge as blocked."""
        self.get_edge(edge_id).blocked = True

    def unblock_pathway(self, edge_id: str) -> None:
        """Mark a pathway edge as unblocked."""
        self.get_edge(edge_id).blocked = False

    def get_neighbors(
        self,
        node_id: str,
        *,
        include_blocked: bool = False,
        accessible_only: bool = False,
        blocked_edges: set[str] | None = None,
        blocked_nodes: set[str] | None = None,
    ) -> list[tuple[str, Edge]]:
        """Return traversable (neighbor_id, Edge) pairs from node_id."""
        if node_id not in self._locations:
            raise KeyError(f"Location not found: {node_id!r}")

        results: list[tuple[str, Edge]] = []
        for neighbor_id, edge_id in self._adjacency[node_id]:
            edge = self._edges[edge_id]
            neighbor_loc = self._locations[neighbor_id]

            if not neighbor_loc.active:
                continue
            if blocked_nodes and neighbor_id in blocked_nodes:
                continue
            if not include_blocked:
                if edge.blocked or (blocked_edges and edge_id in blocked_edges):
                    continue
            if accessible_only and (
                not edge.is_accessible() or not neighbor_loc.accessible
            ):
                continue

            results.append((neighbor_id, edge))
        return results

    def get_raw_adjacency(self, node_id: str) -> list[tuple[str, Edge]]:
        """Return all adjacent (neighbor_id, Edge) entries without filtering."""
        if node_id not in self._locations:
            raise KeyError(f"Location not found: {node_id!r}")
        return [
            (neighbor_id, self._edges[edge_id])
            for neighbor_id, edge_id in self._adjacency[node_id]
        ]

    def is_connected(
        self,
        source_id: str,
        destination_id: str,
        *,
        accessible_only: bool = False,
        blocked_edges: set[str] | None = None,
    ) -> bool:
        """Check whether destination_id is reachable from source_id via BFS."""
        if source_id not in self._locations or destination_id not in self._locations:
            return False
        if not self._locations[source_id].active or not self._locations[destination_id].active:
            return False
        if accessible_only and (
            not self._locations[source_id].accessible
            or not self._locations[destination_id].accessible
        ):
            return False
        if source_id == destination_id:
            return True

        queue: Queue[str] = Queue()
        visited: set[str] = {source_id}
        queue.enqueue(source_id)

        while not queue.is_empty():
            current = queue.dequeue()
            for neighbor_id, _ in self.get_neighbors(
                current,
                accessible_only=accessible_only,
                blocked_edges=blocked_edges,
            ):
                if neighbor_id == destination_id:
                    return True
                if neighbor_id not in visited:
                    visited.add(neighbor_id)
                    queue.enqueue(neighbor_id)
        return False

    def get_all_nodes(self) -> list[Location]:
        """Return all Location nodes in insertion order."""
        return list(self._locations.values())

    def get_all_edges(self) -> list[Edge]:
        """Return all Edge objects in insertion order."""
        return list(self._edges.values())

    def node_count(self) -> int:
        """Return number of nodes in the graph."""
        return len(self._locations)

    def edge_count(self) -> int:
        """Return number of edges in the graph."""
        return len(self._edges)

    def validate_integrity(self) -> list[str]:
        """Validate graph structure and return any detected inconsistencies."""
        issues: list[str] = []
        for edge_id, edge in self._edges.items():
            if edge.source not in self._locations:
                issues.append(f"Edge {edge_id} references missing source {edge.source}.")
            if edge.destination not in self._locations:
                issues.append(
                    f"Edge {edge_id} references missing destination {edge.destination}."
                )
        for node_id, adj_list in self._adjacency.items():
            if node_id not in self._locations:
                issues.append(f"Adjacency list contains unknown node {node_id}.")
            for neighbor_id, edge_id in adj_list:
                if neighbor_id not in self._locations:
                    issues.append(
                        f"Adjacency entry from {node_id} references missing node {neighbor_id}."
                    )
                if edge_id not in self._edges:
                    issues.append(
                        f"Adjacency entry from {node_id} references missing edge {edge_id}."
                    )
        return issues
