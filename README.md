# ECEG 301 Team 2 - LeakWatch demo

Flow node (battery, LoRa) -> receiver board (USB) -> `bridge_thingspeak.py` -> ThingSpeak -> websites.

## Files
| File | What it is |
|---|---|
| `bridge_thingspeak.py` | Reads the receiver over USB, pushes to ThingSpeak (max 1 update / 15 s), logs every packet to `data.csv` |
| `keys_example.json` | Template. Copy to `keys.json` and fill in your channel. `keys.json` is git-ignored |
| `UserWebsite.html` | Resident portal (report a problem) |
| `UtiliyWebsite.html` | Operator dashboard (sensor data, reports, service status) |

## ThingSpeak channel fields
| Field | Data |
|---|---|
| 1 | Flow (L/min) |
| 2 | Total volume (L) |
| 3 | Battery (V) |
| 4 | RSSI (dBm) |
| 5 | SNR (dB) |
| 6 | Packets lost |
| status | Node ID |

Read data for the websites from the channel feed, e.g.
`https://api.thingspeak.com/channels/<CHANNEL_ID>/feeds.json?results=20`
(add `&api_key=<READ_KEY>` if the channel is private). Never put the write key in a website.

## Run the bridge
```
pip install pyserial requests
python bridge_thingspeak.py
```
Close any serial monitor first.
