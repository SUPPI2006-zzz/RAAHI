# RAAHI — REST API Documentation (Phase 4)

Base URL (local development): `http://127.0.0.1:5000`

All endpoints return a standardized JSON envelope:

```json
{
  "success": true,
  "data": {},
  "error": null,
  "meta": {}
}
```

Errors return:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable description."
  },
  "meta": {}
}
```

### HTTP Status Codes & Unreachable Destinations
- `200` — Successful request (also used when both endpoints are valid campus locations, but no path or no verified accessible path exists: `success: false`, `error.code: "NO_ROUTE_FOUND"` or `"NO_ACCESSIBLE_ROUTE"`, `meta.reachable: false`)
- `400` — Malformed JSON or syntax
- `404` — Unknown endpoint or unknown `location_id` (`LOCATION_NOT_FOUND`)
- `405` — Method not allowed
- `413` — Payload too large
- `415` — Unsupported `Content-Type` (expected `application/json`)
- `422` — Invalid field values (`walking_speed`, `k`, `blocked_edges`, etc.)
- `429` — Rate limit exceeded
- `500` — Internal server error
- `503` — Navigation engine unavailable

---

## 1. Health Check
- **Endpoint:** `GET /api/health`
- **Purpose:** Verify backend status, navigation engine readiness, and loaded dataset metadata.
- **Verified Response (`200`):**
```json
{
  "success": true,
  "service": "raahi-backend",
  "status": "ok",
  "version": "0.2.0",
  "timestamp": "2026-12-17T19:14:38.468774+00:00",
  "data": {
    "service": "raahi-backend",
    "status": "ok",
    "version": "0.2.0",
    "timestamp": "2026-12-17T19:14:38.468774+00:00",
    "navigation_engine_available": true,
    "dataset_type": "demonstration",
    "graph_loaded": true,
    "node_count": 28,
    "edge_count": 47
  },
  "error": null,
  "meta": {}
}
```

## 2. Campus Locations
- **`GET /api/locations`** — Returns all public campus locations (intersections excluded by default).
  - Optional query params: `category`, `accessible` (`true`/`false`), `available` (`true`/`false`), `include_intersections` (`true`/`false`).
- **`GET /api/locations/categories`** — Returns distinct categories with location counts.
- **`GET /api/locations/<location_id>`** — Returns full details and adjacent connections for one location, or `404 LOCATION_NOT_FOUND`.

## 3. Intelligent Search
- **`GET /api/search?q=library`**
  - Optional query params: `limit` (1–50, default 15), `include_intersections` (`true`/`false`).
  - Supports case-insensitive partial matching, whitespace normalization, category matching, and campus abbreviations (`CSE`, `ECE`, `AIDS`, `Canteen`, `Admin`, `Library`, `Parking`).

## 4. Graph Topology
- **`GET /api/graph`**
  - Returns `nodes`, `edges`, `waypoints`, `coordinate_system: "local_meters_2d"`, `dataset_type: "demonstration"`, and `disclaimer`.

## 5. Shortest Route (Dijkstra)
- **`POST /api/routes/shortest`**
- **Algorithm:** Dijkstra's Shortest Path (`PriorityQueue`)
- **Required:** `source`, `destination`
- **Optional:** `accessible_only` (bool, default `false`), `walking_speed` (0.2–5.0 m/s, default `1.4`), `trace` (bool, default `false`)
- **Example Request:**
```json
{
  "source": "main_gate",
  "destination": "cse_dept",
  "accessible_only": false,
  "walking_speed": 1.4,
  "trace": true
}
```
- **Verified Demonstration Result:** `334.0` meters (`main_gate -> jct_plaza -> garden -> central_library -> cse_dept`), `136` trace events.

## 6. Alternative Routes (Yen's K-Shortest)
- **`POST /api/routes/alternatives`**
- **Algorithm:** Yen's K-Shortest Loopless Paths with Dijkstra
- **Required:** `source`, `destination`
- **Optional:** `k` (1–3, default `3`), `accessible_only`, `walking_speed`
- **Verified Demonstration Results (`main_gate` -> `cse_dept`):**
  - Rank 1 (`Shortest Route`): `334.0 m` (`+0.0 m`)
  - Rank 2 (`First Alternative`): `360.0 m` (`+26.0 m`)
  - Rank 3 (`Second Alternative`): `370.0 m` (`+36.0 m`)

## 7. Accessible Route
- **`POST /api/routes/accessible`**
- **Algorithm:** Dijkstra with `accessible_only=true` enforced (excludes stairs, restricted/inaccessible shortcuts, and unverified `accessible: null` pathways).
- **Verified Demonstration Result (`central_library` -> `cse_dept`):** `168.0 m` via `central_library -> jct_academic -> cse_dept` (avoids stairs `e24`, vs `90.0 m` standard).

## 8. Route Recalculation (Per-Request Blocking)
- **`POST /api/routes/recalculate`**
- **Algorithm:** Dijkstra with isolated per-request `blocked_edges` exclusions (does not mutate shared graph).
- **Required:** `source`, `destination`, `blocked_edges` (array of edge IDs)
- **Verified Demonstration Result (`blocked_edges: ["e02"]`):** `420.0 m` (`main_gate -> auditorium -> admin_block -> central_library -> cse_dept`).

## 9. Algorithm Execution & Comparison
- **`POST /api/algorithms/bfs`** — Minimum-edge (fewest hops) via `Queue` (`370.0 m` for `main_gate -> cse_dept`, `guarantees_shortest_distance: false`).
- **`POST /api/algorithms/dfs`** — Connectivity exploration via `Stack` (`911.0 m` for `main_gate -> cse_dept`, `guarantees_shortest_distance: false`).
- **`POST /api/algorithms/dijkstra`** — Minimum walking distance via `PriorityQueue` (`334.0 m`, `guarantees_shortest_distance: true`).
- **`POST /api/algorithms/compare`** — Runs Dijkstra, BFS, and DFS under identical conditions and returns comparative metrics and purpose explanations.
