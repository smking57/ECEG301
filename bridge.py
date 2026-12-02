# bridge.py - LeakWatch receiver (USB) -> ThingSpeak
# Run: python bridge.py   (close any serial monitor first)
# ThingSpeak fields: 1 flow L/min | 2 total L | 3 battery V | 4 RSSI dBm | 5 SNR dB | 6 packets lost
import json
import os
import time

import requests
import serial
from serial.tools import list_ports

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "keys.json")) as f:
    WRITE_KEY = json.load(f)["write_key"]

# The receiver is the only Seeed/Espressif board plugged in
PORT = next(p.device for p in list_ports.comports() if p.vid in (0x2886, 0x303A))

while True:
    try:
        with serial.Serial(PORT, 115200, timeout=1) as ser:
            print("Listening on", PORT)
            while True:
                line = ser.readline().decode("utf-8", "ignore").strip()
                if not line.startswith("DATA,"):      # receiver: DATA,node,seq,flow,total,vbat,rssi,snr,lost
                    continue
                _, node, seq, flow, total, vbat, rssi, snr, lost = line.split(",")
                r = requests.post("https://api.thingspeak.com/update", timeout=10, data={
                    "api_key": WRITE_KEY, "field1": flow, "field2": total, "field3": vbat,
                    "field4": rssi, "field5": snr, "field6": lost, "status": node})
                print(time.strftime("%H:%M:%S"), node, "#" + seq, "flow", flow, "batt", vbat,
                      "RSSI", rssi, "-> entry", r.text if r.text != "0" else "REJECTED")
    except (serial.SerialException, requests.RequestException, ValueError) as e:
        print("Error:", e, "- retrying in 5 s")
        time.sleep(5)
