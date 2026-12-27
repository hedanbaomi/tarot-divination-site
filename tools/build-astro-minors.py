"""Build the offline minor-body table. Uses only public HORIZONS geometric vectors.
Run manually with Python 3 from the repository root. No chart data is used.
"""
import base64
import json
import struct
import urllib.parse
import urllib.request
from pathlib import Path

BODIES = {"chiron": (2060, 120), "ceres": (1, 32), "pallas": (2, 32), "juno": (3, 32), "vesta": (4, 32)}
API = "https://ssd.jpl.nasa.gov/api/horizons.api"


def vectors(number, step):
    args = dict(COMMAND=str(number) + ";", MAKE_EPHEM="YES", OBJ_DATA="NO", EPHEM_TYPE="VECTORS",
                CENTER="500@10", START_TIME="1600-01-01", STOP_TIME="2500-01-01", STEP_SIZE=f"{step} d",
                VEC_TABLE="1", OUT_UNITS="AU-D", REF_PLANE="FRAME", REF_SYSTEM="ICRF", CSV_FORMAT="YES")
    query = urllib.parse.urlencode({k: "'" + v + "'" for k, v in args.items()})
    with urllib.request.urlopen(API + "?format=text&" + query, timeout=180) as response:
        result = response.read().decode("utf-8")
    if "$$SOE" not in result or "$$EOE" not in result:
        raise ValueError(result[:300])
    source = next(line.split(":", 1)[1].strip() for line in result.splitlines() if line.startswith("Target body name:"))
    rows = result.split("$$SOE")[1].split("$$EOE")[0].strip().splitlines()
    start = float(rows[0].split(",")[0])
    packed = bytearray()
    for i, row in enumerate(rows):
        jd, _date, x, y, z, *_ = row.split(",")
        if float(jd) != start + i * step:
            raise ValueError("Uneven time step")
        packed.extend(struct.pack("<fff", float(x), float(y), float(z)))
    print(source, len(rows), flush=True)
    return dict(source=source, start=start, step=step, data=base64.b64encode(packed).decode("ascii"))


if __name__ == "__main__":
    # One request at a time, per JPL's API fair-use guidance.
    table = {name: vectors(*spec) for name, spec in BODIES.items()}
    output = Path(__file__).resolve().parents[1] / "js" / "astro-minors.js"
    output.write_text("// NASA/JPL Horizons heliocentric ICRF samples. See tools/build-astro-minors.py\n"
                      "globalThis.AstroMinorData = " + json.dumps(table, indent=2) + ";\n"
                      "if (typeof module !== 'undefined') module.exports = globalThis.AstroMinorData;\n",
                      encoding="utf-8", newline="\n")
