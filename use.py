import requests
import thingspeak
import time
import csv
import json
import os


channel_id = "3607287"
readkey = "0ZUA4XNBP4MKNVJI"
csv_name = 'data.csv'

def read_data():
    """Fetch the latest data point from ThingSpeak and append to CSV"""
    channel = thingspeak.Channel(id=channel_id, api_key=readkey)
    data = json.loads(channel.get_field_last(field="field1"))
    created_at = data["created_at"]
    entry_id = data["entry_id"]
    value = data["field1"]
    print(f"[{created_at}] Entry {entry_id}: {value}")

    # Append to CSV
    new_file = not os.path.exists(csv_name)
    with open(csv_name, "a", newline="") as file:
        writer = csv.writer(file)
        if new_file:
            writer.writerow(["created_at", "entry_id", "field1"])
        writer.writerow([created_at, entry_id, value])


# Run continuously — pull latest reading from ThingSpeak every 15 seconds and log to CSV
while True:
    try:
        read_data()
    except Exception as e:
        print(f"Error reading data: {e}")
    time.sleep(15)