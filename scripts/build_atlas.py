"""Build display layers from pinned public GeoJSON. Run with uv run scripts/build_atlas.py."""
# /// script
# dependencies = ["shapely==2.1.2"]
# ///
import json
import hashlib
import math
from pathlib import Path
from urllib.request import urlopen

from shapely import geometry, to_geojson

OUT = Path(__file__).resolve().parents[1] / "data"
BASE = "https://raw.githubusercontent.com/"
CORE = "core-stack-org/core-stack-backend/95c429d83d70a75f7021b2f930efead36ac65ca8/"
HP = "amitportal/india-open-delimitation/df1630262a3c62b01cfc8f81904ac0d09c3e6238/web/data/himachal/"


def features(path, blob_id):
    with urlopen(BASE + path, timeout=60) as response:
        data = response.read()
    digest = hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()
    if digest != blob_id:
        raise ValueError(f"Unexpected source revision at {path}")
    return json.loads(data)["features"]


def export(name, rows, count):
    assert len(rows) == count
    assert all(geometry.shape(f["geometry"]).is_valid for f in rows)
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(rows, separators=(",", ":"), allow_nan=False) + "\n")
    print(name, len(rows), "features")


def main():
    water = features(
        CORE + "docs/challenges/core_stack_innovation_2025/data/hydrology_Gujarat_Bhavnagar_Bhavnagar.geojson",
        "b40ee03e99f522977a2e4522f650d8f4573f31f4",
    )
    for row in water:
        p = row["properties"]
        periods = [json.loads(p[f"{y}_{y+1}"]) for y in range(2017, 2025)]
        series = {}
        for key in ("Precipitation", "RunOff", "ET"):
            assert all(math.isfinite(year[key]) and year[key] >= 0 for year in periods)
            series[key] = [round(year[key], 1) for year in periods]
        row["properties"] = dict(uid=p["uid"], hectares=round(p["area_in_ha"], 1), **series)
        # Simplify for display at regional scales. No values are recalculated from these shapes.
        shape = geometry.shape(row["geometry"]).simplify(0.0004, preserve_topology=True)
        row["geometry"] = json.loads(to_geojson(shape))
    assert len({f["properties"]["uid"] for f in water}) == len(water)
    export("bhavnagar", sorted(water, key=lambda f: f["properties"]["uid"]), 116)
    baseline = features(HP + "current_assembly.geojson", "57b48409c9197ab1ec6f986aa5e891d7fb15c9e4")
    proposal = features(HP + "assembly.geojson", "f7a3a0df8d61efcb6a8d29ea1b8cddecfd20d3ea")
    for row in proposal:
        row["properties"] = {key: row["properties"][key] for key in
                             ("id", "name", "pc_name", "district_name", "population", "is_esre")}
    assert sum(row["properties"]["population"] for row in proposal) == 6864602
    export("himachal", baseline + proposal, 104)


if __name__ == "__main__":
    main()
