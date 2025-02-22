import json
import os
from datetime import datetime, timedelta

def generate_samples():
    os.makedirs("d:/Resume Projects/MIRROR/sample_data", exist_ok=True)
    
    # 1. Screen Time Log (screentime_log.csv)
    # Generates 10 days of category-wise screen time in minutes
    screentime_lines = ["Date,Category,Minutes"]
    for i in range(10):
        date_str = (datetime(2026, 5, 18) + timedelta(days=i)).strftime("%Y-%m-%d")
        # Let's create some variations:
        # Days 0-4: High productivity, low entertainment, low social
        # Days 5-9: Low productivity, high entertainment, high social
        if i < 5:
            screentime_lines.append(f"{date_str},Productivity,280")
            screentime_lines.append(f"{date_str},Social,60")
            screentime_lines.append(f"{date_str},Entertainment,40")
            screentime_lines.append(f"{date_str},Health,30")
        else:
            screentime_lines.append(f"{date_str},Productivity,80")
            screentime_lines.append(f"{date_str},Social,220")
            screentime_lines.append(f"{date_str},Entertainment,180")
            screentime_lines.append(f"{date_str},Health,10")
            
    with open("d:/Resume Projects/MIRROR/sample_data/screentime_log.csv", "w") as f:
        f.write("\n".join(screentime_lines))

    # 2. Spotify History (spotify_history.json)
    # Generates streaming history.
    # We will correlate late-night sessions with higher WhatsApp usage or low productivity.
    spotify_data = []
    for i in range(10):
        base_date = datetime(2026, 5, 18, 0, 0, 0) + timedelta(days=i)
        
        # Morning session: 8:00 AM (all days)
        spotify_data.append({
            "ts": (base_date + timedelta(hours=8, minutes=15)).isoformat() + "Z",
            "msPlayed": 1800000 # 30 mins
        })
        
        # Evening session: 6:00 PM (all days)
        spotify_data.append({
            "ts": (base_date + timedelta(hours=18, minutes=30)).isoformat() + "Z",
            "msPlayed": 2400000 # 40 mins
        })

        # Late night sessions: 11:30 PM (only on high-social days 5-9)
        if i >= 5:
            spotify_data.append({
                "ts": (base_date + timedelta(hours=23, minutes=45)).isoformat() + "Z",
                "msPlayed": 3600000 # 60 mins (late night)
            })

    with open("d:/Resume Projects/MIRROR/sample_data/spotify_history.json", "w") as f:
        json.dump(spotify_data, f, indent=2)

    # 3. GitHub Commits (github_commits.json)
    # Generates a JSON array of events with created_at
    github_data = []
    for i in range(10):
        base_date = datetime(2026, 5, 18) + timedelta(days=i)
        # High commit counts on days 0-4 (productivity days), low commits on days 5-9
        commit_count = 8 if i < 5 else 1
        for c in range(commit_count):
            # Commits scattered during work hours: 10:00 AM, 2:00 PM, etc.
            commit_time = base_date + timedelta(hours=10 + c, minutes=15 * c)
            github_data.append({
                "created_at": commit_time.isoformat() + "Z"
            })

    with open("d:/Resume Projects/MIRROR/sample_data/github_commits.json", "w") as f:
        json.dump(github_data, f, indent=2)

    # 4. Google Calendar (google_calendar.ics)
    # Generates meetings.
    calendar_lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//MIRROR//Mock Calendar//EN"
    ]
    for i in range(10):
        base_date = datetime(2026, 5, 18) + timedelta(days=i)
        
        # Add a meeting on each day: e.g. 10:00 AM to 11:30 AM
        start_str = (base_date + timedelta(hours=10)).strftime("%Y%m%dT%H%M%SZ")
        end_str = (base_date + timedelta(hours=11, minutes=30)).strftime("%Y%m%dT%H%M%SZ")
        
        calendar_lines.extend([
            "BEGIN:VEVENT",
            f"UID:uid-meeting-{i}@mirror.com",
            f"DTSTART:{start_str}",
            f"DTEND:{end_str}",
            "SUMMARY:Standup & Sync",
            "ATTENDEE;CN=John Doe:mailto:john@example.com",
            "ATTENDEE;CN=Jane Smith:mailto:jane@example.com",
            "END:VEVENT"
        ])
    calendar_lines.append("END:VCALENDAR")
    
    with open("d:/Resume Projects/MIRROR/sample_data/google_calendar.ics", "w", newline="") as f:
        f.write("\r\n".join(calendar_lines))

    # 5. WhatsApp Export (whatsapp_chat.txt)
    # Generates messages to match: \d{1,4}[/-]\d{1,2}[/-]\d{1,4}.*? - 
    # Example format: 18/05/2026, 14:30 - User: Hello
    # Let's generate messages where we have high message counts on days 5-9 (social days)
    whatsapp_lines = []
    for i in range(10):
        base_date = datetime(2026, 5, 18) + timedelta(days=i)
        # High social activity on days 5-9 (e.g., 20 messages), low on days 0-4 (e.g., 2 messages)
        msg_count = 20 if i >= 5 else 2
        for m in range(msg_count):
            msg_time = base_date + timedelta(hours=12 + (m // 2), minutes=(m % 2) * 20)
            date_str = msg_time.strftime("%d/%m/%Y, %H:%M")
            author = "Me" if m % 2 == 0 else "John"
            message = "Hey there!" if m % 2 == 0 else "Hi, how are you doing?"
            whatsapp_lines.append(f"{date_str} - {author}: {message}")

    with open("d:/Resume Projects/MIRROR/sample_data/whatsapp_chat.txt", "w") as f:
        f.write("\n".join(whatsapp_lines))

    print("Sample files generated successfully in d:/Resume Projects/MIRROR/sample_data/")

if __name__ == "__main__":
    generate_samples()
