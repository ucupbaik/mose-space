import openpyxl
import sqlite3
import json
import os
import hashlib

DB_PATH = os.path.join(os.path.dirname(__file__), 'production.db')
EXCEL_PATH = os.path.join(os.path.dirname(__file__), '..', 'Master_Database_Perlengkapan_Produksi_Full.xlsx')

def get_hash(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

def init_db():
    if os.path.exists(DB_PATH):
        try:
            os.remove(DB_PATH)
            print("Removed old database.")
        except Exception as e:
            print("Notice:", e)

    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # Create tables
    cur.execute('''
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        full_name TEXT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT CHECK(role IN ('admin', 'user')) NOT NULL DEFAULT 'user',
        company TEXT DEFAULT 'Production Team',
        subscription_status TEXT DEFAULT 'active',
        plan_type TEXT DEFAULT 'free',
        referral_code TEXT,
        referral_discount_count INTEGER DEFAULT 0,
        active_until DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    cur.execute('''
    CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT,
        user_name TEXT,
        action TEXT NOT NULL,
        module TEXT NOT NULL,
        details TEXT,
        ip_address TEXT DEFAULT '127.0.0.1',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    cur.execute('''
    CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        user_name TEXT,
        order_id TEXT UNIQUE NOT NULL,
        amount NUMERIC NOT NULL,
        currency TEXT DEFAULT 'USD',
        channel TEXT NOT NULL,
        status TEXT CHECK(status IN ('pending', 'completed', 'failed', 'refunded')) NOT NULL,
        plan_type TEXT NOT NULL,
        payload TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    cur.execute('''
    CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        client_name TEXT,
        venue TEXT,
        is_important INTEGER DEFAULT 0,
        status TEXT CHECK(status IN ('planning', 'active', 'rehearsal', 'live', 'completed')) DEFAULT 'planning',
        data TEXT,
        created_by TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    cur.execute('''
    CREATE TABLE IF NOT EXISTS master_equipment (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        sub_category TEXT,
        merk_name TEXT NOT NULL,
        model_name TEXT NOT NULL,
        type_kategori TEXT,
        specifications TEXT,
        unit_rental_price NUMERIC DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    cur.execute('''
    CREATE TABLE IF NOT EXISTS otp_verifications (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        otp_code TEXT NOT NULL,
        registration_data TEXT,
        is_verified INTEGER DEFAULT 0,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    # Seed Admin & Standard User
    cur.execute('''
    INSERT OR REPLACE INTO users (id, name, full_name, email, password_hash, role, company, subscription_status, plan_type, referral_code, referral_discount_count, active_until)
    VALUES 
    ('usr_admin_01', 'Super Administrator', 'Super Administrator', 'admin@production.studio', ?, 'admin', 'Master Control Global', 'active', 'max_yearly', 'REF-ADMIN01', 0, '2035-01-01 00:00:00'),
    ('usr_admin_02', 'Mose Official Studio', 'Mose Official Studio', 'moseofficial.id@gmail.com', ?, 'admin', 'Mose Official Studio', 'active', 'enterprise_max', 'REF-MOSE01', 0, '2035-01-01 00:00:00'),
    ('usr_crew_01', 'Production Technical Crew', 'Production Technical Crew', 'crew@production.studio', ?, 'user', 'Skyline Broadcast Broadcast', 'active', 'event_pass_10d', 'REF-CREW01', 0, '2035-01-01 00:00:00')
    ''', (get_hash('admin123'), get_hash('mose12345'), get_hash('user123')))

    # Seed Audit Log initial records
    cur.execute('''
    INSERT INTO audit_logs (id, user_id, user_name, action, module, details)
    VALUES
    ('log_001', 'usr_admin_01', 'Super Administrator', 'SYSTEM_INITIALIZATION', 'SYSTEM', 'Database & Master Equipment Seeded from Master Excel File'),
    ('log_002', 'usr_admin_01', 'Super Administrator', 'PROJECT_CREATED', 'PROJECTS', 'Created global featured project: Global Tech Summit 2026 - Main Hall')
    ''')

    # Seed Payment demo records
    cur.execute('''
    INSERT INTO payments (id, user_id, user_name, order_id, amount, currency, channel, status, plan_type)
    VALUES
    ('pay_001', 'usr_crew_01', 'Production Technical Crew', 'ORD-2026-9812', 49.00, 'USD', 'Credit Card', 'completed', '10-Day Event Pass'),
    ('pay_002', 'usr_crew_01', 'Production Technical Crew', 'ORD-2026-9813', 299.00, 'USD', 'QRIS / Bank Transfer', 'completed', 'Annual Pro Broadcast Suite')
    ''')

    # Seed Featured Global Project
    initial_project_data = {
        "camplot": {
            "cameras": [
                {"id": "CAM1", "name": "Cam 1 - Center Jib", "body": "Sony FX6", "lens": "24-70mm GM II", "x": 500, "y": 650, "angle": -90, "fov": 64, "tally": "LIVE"},
                {"id": "CAM2", "name": "Cam 2 - Left Stage", "body": "Canon C70", "lens": "70-200mm f/2.8", "x": 250, "y": 450, "angle": -45, "fov": 34, "tally": "STANDBY"},
                {"id": "CAM3", "name": "Cam 3 - Right Stage", "body": "Canon C70", "lens": "70-200mm f/2.8", "x": 750, "y": 450, "angle": -135, "fov": 34, "tally": "OFF"}
            ]
        },
        "livesetup": {
            "routes": [
                {"source": "CAM1 (12G-SDI)", "target": "ATEM Constellation 4K Ch 1", "cable": "Belden 1694A SDI 30m", "status": "LOCKED"},
                {"source": "CAM2 (12G-SDI)", "target": "ATEM Constellation 4K Ch 2", "cable": "Belden 1694A SDI 45m", "status": "LOCKED"},
                {"source": "Dante Rack Stage Box", "target": "VMIX Production PC (Dante Virtual SC)", "cable": "Cat6 EtherCON 70m", "status": "LOCKED"}
            ]
        },
        "pcbuild": {
            "name": "Live Broadcast Workstation Alpha",
            "cpu": "Intel Core i9-14900K 24-Core",
            "gpu": "NVIDIA GeForce RTX 4090 24GB",
            "ram": "64GB DDR5-6000MHz Corsair Vengeance",
            "capture": "Blackmagic DeckLink Quad 2 (8x SDI In/Out)",
            "psu": "1000W 80+ Platinum Fully Modular",
            "thermal_score": "98% Stable @ 64C under 4K60 Multistream"
        },
        "rundown": {
            "sessions": [
                {"id": "S1", "time": "09:00 - 09:30", "title": "Opening Keynote & CEO Address", "speaker": "Alex Thorne", "duration": 1800, "cue": "AV Cue 01: Lower Third CEO", "status": "DONE"},
                {"id": "S2", "time": "09:30 - 10:15", "title": "AI Cloud Infrastructure Tech Talk", "speaker": "Dr. Sarah Lin", "duration": 2700, "cue": "AV Cue 02: Screen PIP Dual Feed", "status": "LIVE"},
                {"id": "S3", "time": "10:15 - 11:00", "title": "Live Interactive Q&A Session (Slido)", "speaker": "Moderator Panel", "duration": 2700, "cue": "AV Cue 03: Slido Feed to Prompter", "status": "UPCOMING"}
            ]
        },
        "stagetimer": {
            "activeSession": "AI Cloud Infrastructure Tech Talk",
            "speaker": "Dr. Sarah Lin",
            "remainingSeconds": 1420,
            "totalSeconds": 2700,
            "status": "RUNNING",
            "flashMessage": "Wrap up in 3 minutes, cue next speaker"
        },
        "studioplanner": {
            "universes": [
                {"universe": 1, "name": "Key Lights Front", "fixtures": 8, "protocol": "sACN / Art-Net"},
                {"universe": 2, "name": "Backlight & Moving Heads", "fixtures": 12, "protocol": "sACN / Art-Net"},
                {"universe": 3, "name": "Audience House & Wash", "fixtures": 16, "protocol": "DMX 512 Direct"}
            ]
        },
        "venueplanner": {
            "venueName": "Jakarta Convention Center - Main Plenary",
            "trussLengthMeters": 48,
            "totalFixtureWeightKg": 1450,
            "motorHoists": 8,
            "maxSafeLoadKg": 4000,
            "safetyFactor": "2.76x (PASSED SAFETY CERTIFICATION)"
        }
    }

    cur.execute('''
    INSERT INTO projects (id, title, client_name, venue, is_important, status, data, created_by)
    VALUES
    ('proj_global_summit', 'Global Tech Summit 2026 - Main Hall', 'Apex Enterprise Corp', 'JCC Main Plenary Hall', 1, 'live', ?, 'usr_admin_01'),
    ('proj_esports_championship', 'Pro Esports Arena Championship 2026', 'Cyber League Int', 'Britama Arena Stage A', 1, 'rehearsal', ?, 'usr_admin_01'),
    ('proj_hybrid_conference', 'Hybrid Annual Financial Congress', 'Bank Mandiri Syariah Group', 'Ritz-Carlton Grand Ballroom', 0, 'planning', ?, 'usr_crew_01')
    ''', (json.dumps(initial_project_data), json.dumps(initial_project_data), json.dumps(initial_project_data)))

    conn.commit()
    print("Base tables and initial records seeded successfully.")
    return conn

def parse_and_seed_excel(conn):
    wb = openpyxl.load_workbook(EXCEL_PATH, read_only=True)
    cur = conn.cursor()
    total_inserted = 0

    # 1. Parse C1-C7_Komponen_PC
    print("Parsing Sheet: C1-C7_Komponen_PC...")
    ws = wb['C1-C7_Komponen_PC']
    rows = list(ws.iter_rows(values_only=True))

    current_sub = "CPU"
    current_headers = []
    
    # Sub-sections mapping
    for i, r in enumerate(rows):
        first_val = str(r[0]).strip() if r[0] is not None else ""
        if 'C1 -' in first_val:
            current_sub = "CPU"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue
        elif 'C2 -' in first_val:
            current_sub = "Motherboard"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue
        elif 'C3 -' in first_val:
            current_sub = "RAM"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue
        elif 'C4 -' in first_val:
            current_sub = "GPU"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue
        elif 'C5 -' in first_val:
            current_sub = "Storage"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue
        elif 'C6 -' in first_val:
            current_sub = "PSU"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue
        elif 'C7 -' in first_val:
            current_sub = "Cooler"
            current_headers = [str(c).strip() for c in rows[i+1] if c is not None]
            continue

        # Check if this is a header row or empty
        if first_val.lower() == 'id' or not first_val or 'Unnamed' in first_val:
            continue

        item_id = first_val
        brand = str(r[1]).strip() if len(r) > 1 and r[1] is not None else "Generic"
        model = str(r[2]).strip() if len(r) > 2 and r[2] is not None else "Standard Model"
        
        specs = {}
        for h_idx, h_name in enumerate(current_headers):
            if h_idx < len(r) and r[h_idx] is not None:
                specs[h_name] = str(r[h_idx]).strip()

        cur.execute('''
        INSERT OR REPLACE INTO master_equipment (id, category, sub_category, merk_name, model_name, type_kategori, specifications, unit_rental_price)
        VALUES (?, 'PC Component', ?, ?, ?, ?, ?, ?)
        ''', (item_id, current_sub, brand, model, current_sub, json.dumps(specs), 25.0))
        total_inserted += 1

    # 2. Parse C8_Peralatan_Audio
    print("Parsing Sheet: C8_Peralatan_Audio...")
    ws = wb['C8_Peralatan_Audio']
    audio_rows = list(ws.iter_rows(values_only=True))
    headers = [str(c).strip() for c in audio_rows[0] if c is not None]
    for r in audio_rows[1:]:
        if not r[0] or str(r[0]).strip().lower() == 'id':
            continue
        item_id = str(r[0]).strip()
        brand = str(r[1]).strip() if len(r) > 1 and r[1] is not None else "Unknown"
        model = str(r[2]).strip() if len(r) > 2 and r[2] is not None else "Audio Model"
        type_kat = str(r[3]).strip() if len(r) > 3 and r[3] is not None else "Audio Gear"
        specs = {headers[idx]: str(r[idx]).strip() for idx in range(len(headers)) if idx < len(r) and r[idx] is not None}
        
        cur.execute('''
        INSERT OR REPLACE INTO master_equipment (id, category, sub_category, merk_name, model_name, type_kategori, specifications, unit_rental_price)
        VALUES (?, 'Audio', 'Microphone / Sound', ?, ?, ?, ?, ?)
        ''', (item_id, brand, model, type_kat, json.dumps(specs), 35.0))
        total_inserted += 1

    # 3. Parse C9_Visual_Kamera
    print("Parsing Sheet: C9_Visual_Kamera...")
    ws = wb['C9_Visual_Kamera']
    cam_rows = list(ws.iter_rows(values_only=True))
    headers = [str(c).strip() for c in cam_rows[0] if c is not None]
    for r in cam_rows[1:]:
        if not r[0] or str(r[0]).strip().lower() == 'id':
            continue
        item_id = str(r[0]).strip()
        brand = str(r[1]).strip() if len(r) > 1 and r[1] is not None else "Unknown"
        model = str(r[2]).strip() if len(r) > 2 and r[2] is not None else "Camera Model"
        type_kat = str(r[3]).strip() if len(r) > 3 and r[3] is not None else "Camera"
        specs = {headers[idx]: str(r[idx]).strip() for idx in range(len(headers)) if idx < len(r) and r[idx] is not None}

        cur.execute('''
        INSERT OR REPLACE INTO master_equipment (id, category, sub_category, merk_name, model_name, type_kategori, specifications, unit_rental_price)
        VALUES (?, 'Camera & Optics', 'Broadcast / Cinema Camera', ?, ?, ?, ?, ?)
        ''', (item_id, brand, model, type_kat, json.dumps(specs), 150.0))
        total_inserted += 1

    # 4. Parse C10_Capture_Switcher
    print("Parsing Sheet: C10_Capture_Switcher...")
    ws = wb['C10_Capture_Switcher']
    cap_rows = list(ws.iter_rows(values_only=True))
    headers = [str(c).strip() for c in cap_rows[0] if c is not None]
    for r in cap_rows[1:]:
        if not r[0] or str(r[0]).strip().lower() == 'id':
            continue
        item_id = str(r[0]).strip()
        brand = str(r[1]).strip() if len(r) > 1 and r[1] is not None else "Unknown"
        model = str(r[2]).strip() if len(r) > 2 and r[2] is not None else "Switcher Model"
        type_kat = str(r[3]).strip() if len(r) > 3 and r[3] is not None else "Video Switcher"
        specs = {headers[idx]: str(r[idx]).strip() for idx in range(len(headers)) if idx < len(r) and r[idx] is not None}

        cur.execute('''
        INSERT OR REPLACE INTO master_equipment (id, category, sub_category, merk_name, model_name, type_kategori, specifications, unit_rental_price)
        VALUES (?, 'Video & Switcher', 'Capture Card / Switcher', ?, ?, ?, ?, ?)
        ''', (item_id, brand, model, type_kat, json.dumps(specs), 95.0))
        total_inserted += 1

    # 5. Parse C11_Komputasi_Network
    print("Parsing Sheet: C11_Komputasi_Network...")
    ws = wb['C11_Komputasi_Network']
    net_rows = list(ws.iter_rows(values_only=True))
    headers = [str(c).strip() for c in net_rows[0] if c is not None]
    for r in net_rows[1:]:
        if not r[0] or str(r[0]).strip().lower() == 'id':
            continue
        item_id = str(r[0]).strip()
        brand = str(r[1]).strip() if len(r) > 1 and r[1] is not None else "Unknown"
        model = str(r[2]).strip() if len(r) > 2 and r[2] is not None else "Network Device"
        type_kat = str(r[3]).strip() if len(r) > 3 and r[3] is not None else "Networking"
        specs = {headers[idx]: str(r[idx]).strip() for idx in range(len(headers)) if idx < len(r) and r[idx] is not None}

        cur.execute('''
        INSERT OR REPLACE INTO master_equipment (id, category, sub_category, merk_name, model_name, type_kategori, specifications, unit_rental_price)
        VALUES (?, 'Compute & Network', 'Network / IT Infrastructure', ?, ?, ?, ?, ?)
        ''', (item_id, brand, model, type_kat, json.dumps(specs), 40.0))
        total_inserted += 1

    # 6. Parse C12_Pencahayaan
    print("Parsing Sheet: C12_Pencahayaan...")
    ws = wb['C12_Pencahayaan']
    light_rows = list(ws.iter_rows(values_only=True))
    headers = [str(c).strip() for c in light_rows[0] if c is not None]
    for r in light_rows[1:]:
        if not r[0] or str(r[0]).strip().lower() == 'id':
            continue
        item_id = str(r[0]).strip()
        brand = str(r[1]).strip() if len(r) > 1 and r[1] is not None else "Unknown"
        model = str(r[2]).strip() if len(r) > 2 and r[2] is not None else "Lighting Model"
        type_kat = str(r[3]).strip() if len(r) > 3 and r[3] is not None else "Studio Light"
        specs = {headers[idx]: str(r[idx]).strip() for idx in range(len(headers)) if idx < len(r) and r[idx] is not None}

        cur.execute('''
        INSERT OR REPLACE INTO master_equipment (id, category, sub_category, merk_name, model_name, type_kategori, specifications, unit_rental_price)
        VALUES (?, 'Lighting', 'Studio DMX Light', ?, ?, ?, ?, ?)
        ''', (item_id, brand, model, type_kat, json.dumps(specs), 60.0))
        total_inserted += 1

    conn.commit()
    print(f"\n[SUCCESS] Total equipment inserted into SQLite: {total_inserted} records!")

if __name__ == '__main__':
    conn = init_db()
    parse_and_seed_excel(conn)
    conn.close()
