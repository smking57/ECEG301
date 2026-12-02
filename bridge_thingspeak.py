# bridge_thingspeak.py - LeakWatch receiver (USB serial) -> ThingSpeak + local CSV
#
# Run:    python bridge_thingspeak.py          (finds the receiver's port by itself)
#         python bridge_thingspeak.py COM24    (or name the port)
# Needs:  pip install pyserial requests
# Keys:   put your channel's Write API Key in keys.json (git-ignored, never commit it)
# Note:   close any serial monitor first - only one program can open the port.
#
# The receiver prints one line per packet:
#   DATA,<node>,<seq>,<flow_Lpm>,<total_L>,<battery_V>,<rssi_dBm>,<snr_dB>,<lost>
#
# ThingSpeak fields: 1 flow L/min | 2 total L | 3 battery V | 4 RSSI dBm | 5 SNR dB | 6 packets lost
#                    status = node ID
import csv
import json
import os
import sys
import time
from datetime import datetime, timezone

import requests
import serial
from serial.tools import list_ports

HERE = os.path.dirname(os.path.abspath(__file__))
CSV_FILE = os.path.join(HERE, "data.csv")
MIN_GAP_S = 15          # ThingSpeak free plan: one update per 15 s per channel

with open(os.path.join(HERE, "keys.json")) as f:
    WRITE_KEY = json.load(f)["write_key"]


def find_port():
    """The receiver is the only CircuitPython board (Seeed/Espressif USB IDs) plugged in."""
    ports = [p.device for p in list_ports.comports() if p.vid in (0x2886, 0x303A)]
    if not ports:
        sys.exit("Receiver not found. Plug it in, or run: python bridge_thingspeak.py COMxx")
    return ports[0]


def push(node, flow, total, vbat, rssi, snr, lost):
    """One ThingSpeak update. Returns the entry number (0 = rejected, e.g. too soon)."""
    r = requests.post("https://api.thingspeak.com/update", timeout=10, data={
        "api_key": WRITE_KEY, "field1": flow, "field2": total, "field3": vbat,
        "field4": rssi, "field5": snr, "field6": lost, "status": node})
    return int(r.text or 0)


def save_csv(row):
    new = not os.path.exists(CSV_FILE)
    with open(CSV_FILE, "a", newline="") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["time_utc", "node", "flow_Lpm", "total_L", "battery_V",
                        "rssi_dBm", "snr_dB", "lost"])
        w.writerow(row)


def run(port):
    last_push = 0.0
    with serial.Serial(port, 115200, timeout=1) as ser:
        print("Listening on", port, "- Ctrl+C to stop")
        while True:
            line = ser.readline().decode("utf-8", "ignore").strip()
            if not line.startswith("DATA,"):
                continue
            try:
                _, node, seq, flow, total, vbat, rssi, snr, lost = line.split(",")
            except ValueError:
                print("bad line:", line)
                continue

            now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            save_csv([now, node, flow, total, vbat, rssi, snr, lost])

            if time.monotonic() - last_push < MIN_GAP_S:
                print(now, node, "#" + seq, "saved to CSV only (too soon for ThingSpeak)")
                continue
            try:
                entry = push(node, flow, total, vbat, rssi, snr, lost)
                last_push = time.monotonic()
                print(now, node, "#" + seq, "flow", flow, "| batt", vbat, "| RSSI", rssi,
                      "-> ThingSpeak entry", entry if entry else "REJECTED")
            except requests.RequestException as e:
                print(now, node, "#" + seq, "upload failed (saved to CSV):", e)


port = sys.argv[1] if len(sys.argv) > 1 else find_port()
while True:                      # keep going if the board resets or the cable is bumped
    try:
        run(port)
    except serial.SerialException as e:
        print("Serial lost (", e, ") - retrying in 5 s")
        time.sleep(5)
