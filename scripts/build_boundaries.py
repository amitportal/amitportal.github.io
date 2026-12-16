"""Export small, reproducible maps from the Himachal Pradesh research run at df163026.

Run with the India Open Delimitation environment (PyArrow and Shapely).
"""
from argparse import ArgumentParser
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path

import pyarrow.parquet as pq
from shapely import from_wkb, make_valid, union_all
from shapely.geometry import shape

ROOT = Path(__file__).resolve().parents[1]
# These two documented neighbouring villages provide a readable inset.
FOCUS = ("HP-561120", "HP-561119")


def read_json(path):
    return json.loads(path.read_bytes())


def coordinate(point):
    return [round(value, 5) for value in point]


def parts(geometry, kind):
    if geometry.is_empty:
        return []
    if geometry.geom_type == kind:
        return [geometry]
    return [part for child in getattr(geometry, "geoms", ()) for part in parts(child, kind)]


def rings(geometry, tolerance):
    polygons = parts(geometry.simplify(tolerance), "Polygon")
    return [
        [coordinate(point) for point in ring.coords]
        for polygon in polygons
        for ring in (polygon.exterior, *polygon.interiors)
    ]


def features(path):
    return read_json(path)["features"]


def seat(feature):
    props = feature["properties"]
    geom = shape(feature["geometry"])
    return {
        "id": props["id"],
        "name": props["name"],
        "population": props["population"],
        "pcId": props.get("pc_id"),
        "members": props.get("ac_ids"),
        "rings": rings(geom, 0.0028),
        "point": coordinate(geom.representative_point().coords[0]),
    }


def build(source):
    release = source / "runs" / "releases" / "himachal-v1"
    datapack = source / "runs" / "datapacks" / "himachal"
    manifest = read_json(datapack / "manifest.json")
    report = read_json(release / "report.json")
    hp = read_json(ROOT / "data/portfolio_benchmarks.json")["delimitation"]["himachal"]
    if not report["frozen_assignments_sha256"].startswith(hp["frozen_sha256"]):
        raise ValueError("Use the map release from the revision in README.md.")
    if manifest != report["datapack_manifest"]:
        raise ValueError("The datapack differs from the one used for this release.")
    for label in ("atoms", "edges"):
        path = datapack / f"{label}.parquet"
        if sha256(path.read_bytes()).hexdigest() != manifest[f"{label}_sha256"]:
            raise ValueError(f"Datapack checksum mismatch for {label}.")

    assignments_path = release / "assignments.json"
    assignments = read_json(assignments_path)
    canonical = json.dumps(assignments, sort_keys=True, separators=(",", ":"), allow_nan=False).encode()
    if sha256(canonical).hexdigest() != report["frozen_assignments_sha256"]:
        raise ValueError("The assignments do not match the map fingerprint.")
    atom_columns = [
        "atom_id", "name", "population", "level_2011", "centroid_lon",
        "centroid_lat", "wkb_wgs84",
    ]
    atoms = {
        row["atom_id"]: row for row in
        pq.read_table(datapack / "atoms.parquet", columns=atom_columns).to_pylist()
    }
    edge_columns = [
        "u", "v", "shared_m", "crosses_unbridged_river", "has_highway_bridge", "same_gp",
        "shared_apmc_catchment", "shared_health_catchment",
    ]
    edges = pq.read_table(datapack / "edges.parquet", columns=edge_columns).to_pylist()
    neighbours = defaultdict(set)
    for edge in edges:
        if edge["shared_m"] > 0:
            a, b = edge["u"], edge["v"]
            neighbours[a].add(b)
            neighbours[b].add(a)

    sample = []
    for seed in FOCUS:
        region = assignments[seed]["ac"]
        start = atoms[seed]
        group = [seed]
        frontier = set(neighbours[seed])
        while len(group) < 9:
            candidates = [
                key for key in frontier
                if assignments[key]["ac"] == region and atoms[key]["level_2011"] == "Village"
            ]
            pick = min(candidates, key=lambda key: (
                (atoms[key]["centroid_lat"] - start["centroid_lat"]) ** 2
                + 0.75 * (atoms[key]["centroid_lon"] - start["centroid_lon"]) ** 2, key,
            ))
            group.append(pick)
            frontier.remove(pick)
            frontier.update(neighbours[pick].difference(group))
        sample.extend(group)

    units = []
    geoms = []
    for key in sample:
        atom = atoms[key]
        geom = make_valid(from_wkb(atom["wkb_wgs84"]))
        geoms.append(geom)
        units.append({
            "name": atom["name"],
            "population": atom["population"],
            "seat": assignments[key]["ac"],
            "point": coordinate(geom.representative_point().coords[0]),
            "rings": rings(geom, 0.00005),
        })

    sample_index = {key: i for i, key in enumerate(sample)}
    links = []
    for edge in edges:
        u, v = edge["u"], edge["v"]
        if edge["shared_m"] <= 0 or u not in sample_index or v not in sample_index:
            continue
        if edge["crosses_unbridged_river"] and not edge["has_highway_bridge"]:
            kind = "river"
        elif edge["same_gp"]:
            kind = "panchayat"
        elif edge["shared_apmc_catchment"] or edge["shared_health_catchment"]:
            kind = "services"
        else:
            kind = "neighbour"
        links.append([sample_index[u], sample_index[v], kind])

    local_sides = [union_all(geoms[:9]), union_all(geoms[9:])]
    shared = local_sides[0].boundary.intersection(local_sides[1].boundary)
    boundary = [list(map(coordinate, part.coords)) for part in parts(shared.simplify(0.00003), "LineString")]
    if not boundary or not any({sample[i], sample[j]} == set(FOCUS) and kind == "river" for i, j, kind in links):
        raise ValueError("Expected the selected pair to share a boundary and have a river barrier.")

    districts = [make_valid(shape(f["geometry"])) for f in features(release / "districts.geojson")]
    statewide = union_all(districts)

    assembly = [seat(f) for f in features(release / "assembly.geojson")]
    parliament = [seat(f) for f in features(release / "parliament.geojson")]
    assert len(assembly) == report["assembly_seats"]
    assert len(parliament) == report["parliament_seats"]
    for group in parliament:
        members = [a for a in assembly if a["pcId"] == group["id"]]
        assert {a["id"] for a in members} == set(group["members"])
        assert sum(a["population"] for a in members) == group["population"]
    assert sum(a["population"] for a in assembly) == report["population"]

    return {
        "source": "India Open Delimitation · Himachal Pradesh · Census 2011",
        "revision": "df1630262a3c62b01cfc8f81904ac0d09c3e6238",
        "fingerprint": report["frozen_assignments_sha256"],
        "unitCount": manifest["atom_count"],
        "edgeCount": manifest["edge_count"],
        "population": report["population"],
        "local": {
            "bbox": coordinate(union_all(local_sides).bounds),
            "units": units,
            "links": links,
            "focus": [sample_index[key] for key in FOCUS],
            "boundary": boundary,
        },
        "state": {
            "bbox": coordinate(statewide.bounds),
            "outline": rings(statewide, 0.0035),
            "districts": [rings(g, 0.0035) for g in districts],
            "assembly": assembly,
            "parliament": parliament,
        },
    }


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Path to the India Open Delimitation checkout")
    parser.add_argument("--output", type=Path, default=ROOT / "data" / "boundaries.json")
    args = parser.parse_args()
    result = build(args.source)
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
