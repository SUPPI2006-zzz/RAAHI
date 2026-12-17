"""Interactive-style CLI demonstration of the RAAHI Phase 3 navigation engine."""

from __future__ import annotations

from pathlib import Path

from services.navigation_service import NavigationService

DEMO_DATASET = Path(__file__).resolve().parent / "data" / "demo_campus.json"


def _section(title: str) -> None:
    print("\n" + "=" * 72)
    print(f"  {title}")
    print("=" * 72)


def main() -> None:
    svc = NavigationService.from_json_file(DEMO_DATASET)
    graph_data = svc.get_graph_data()

    _section("1. CAMPUS GRAPH LOADED")
    print(f"Campus:       {graph_data['campus_name']}")
    print(f"Dataset Type: {graph_data['dataset_type']}")
    print(f"Disclaimer:   {graph_data['disclaimer']}")
    print(f"Total Nodes:  {graph_data['node_count']}")
    print(f"Total Edges:  {graph_data['edge_count']}")

    _section("2. SAMPLE CAMPUS LOCATIONS (BUILDING NODES)")
    buildings = svc.search_locations("")
    print(f"Named campus buildings/landmarks: {len(buildings)}")
    for loc in buildings[:12]:
        print(f"  - {loc['id']:<24} | {loc['name']:<30} | {loc['category']}")
    print(f"  ... and {len(buildings) - 12} more locations.")

    source = "main_gate"
    destination = "cse_dept"

    _section("3. BFS MINIMUM-EDGE ROUTE (Main Gate -> CSE Department)")
    bfs_res = svc.find_minimum_hop_route(source, destination, trace=True)
    print(f"Path:     {' -> '.join(bfs_res.path)}")
    print(f"Edges:    {bfs_res.segment_count}")
    print(f"Distance: {bfs_res.distance_meters:.1f} m")
    print(f"Note:     {bfs_res.metadata.get('note')}")

    _section("4. DFS TRAVERSAL (Main Gate -> CSE Department)")
    dfs_res = svc.explore_reachable_locations(source, destination, method="dfs")
    print(f"Path Found:    {' -> '.join(dfs_res['path'])}")
    print(f"Distance:      {dfs_res['distance_meters']:.1f} m")
    print(f"Visited Order: {' -> '.join(dfs_res['visited_nodes'][:8])} ...")
    print(f"Shortest Guarantee: {dfs_res['metadata']['guarantees_shortest_path']}")

    _section("5. DIJKSTRA SHORTEST ROUTE (Main Gate -> CSE Department)")
    dijk_res = svc.find_shortest_route(source, destination, trace=True)
    print(f"Path:         {' -> '.join(dijk_res.path)}")
    print(f"Edge IDs:     {dijk_res.edge_ids}")
    print(f"Distance:     {dijk_res.distance_meters:.1f} m ({dijk_res.distance_km:.3f} km)")
    print(
        f"Est. Time:    {dijk_res.estimated_time_seconds:.1f} s "
        f"(estimate @ {dijk_res.walking_speed_mps} m/s)"
    )
    print(f"Coordinates:  {len(dijk_res.route_coordinates)} polyline points")

    _section("6. ALTERNATIVE ROUTES (Yen's K-Shortest, k=3)")
    alts = svc.find_alternative_routes(source, destination, k=3)
    for route in alts:
        label = route.metadata.get("route_label", "Route")
        print(
            f"  [{route.metadata.get('route_rank')}] {label:<20} | "
            f"{route.distance_meters:>6.1f} m | {route.segment_count} edges | "
            f"{' -> '.join(route.path)}"
        )

    _section("7 & 8. DYNAMIC PATHWAY BLOCKING & AUTOMATIC RECALCULATION")
    blocked_edge = dijk_res.edge_ids[0]
    svc.block_pathway(blocked_edge)
    print(f"Blocked edge: {blocked_edge}")
    rerouted = svc.find_shortest_route(source, destination)
    print(f"New Shortest Path: {' -> '.join(rerouted.path)}")
    print(f"New Distance:      {rerouted.distance_meters:.1f} m")
    svc.unblock_pathway(blocked_edge)
    print(f"Unblocked edge: {blocked_edge}")

    _section("9. ACCESSIBLE ROUTE CALCULATION (Central Library -> CSE Department)")
    standard = svc.find_shortest_route("central_library", "cse_dept", accessible_only=False)
    accessible = svc.find_shortest_route("central_library", "cse_dept", accessible_only=True)
    print(
        f"Standard Route:   {' -> '.join(standard.path)} "
        f"({standard.distance_meters:.1f} m, edges={standard.edge_ids})"
    )
    print(
        f"Accessible Route: {' -> '.join(accessible.path)} "
        f"({accessible.distance_meters:.1f} m, edges={accessible.edge_ids})"
    )

    _section("10. ALGORITHM COMPARISON (Main Gate -> CSE Department)")
    comp = svc.compare_algorithms(source, destination)
    for algo_key in ("dijkstra", "bfs", "dfs"):
        r = comp["results"][algo_key]
        print(
            f"  {r['algorithm']:<10} | dist={r['distance_meters']:>6.1f} m | "
            f"edges={r['segment_count']:>2} | explored={r['nodes_explored']:>2} | "
            f"examined={r['edges_examined']:>2} | time={r['execution_time_ms']:.4f} ms"
        )

    _section("11. SAMPLE EXECUTION TRACE (First 6 Dijkstra Events)")
    for ev in dijk_res.execution_trace[:6]:
        print(
            f"  Step {ev['step']:>2}: {ev['event_type']:<18} | "
            f"curr={ev['current_node']} | nbr={ev['neighbor_node']} | "
            f"edge={ev['edge_id']} | dist={ev['updated_distance']}"
        )


if __name__ == "__main__":
    main()
