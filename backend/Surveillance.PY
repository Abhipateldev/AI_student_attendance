import cv2
import numpy as np
import mediapipe as mp
import time
import threading
import sys
import os
from datetime import datetime

sys.path.append(r"D:\8 SEM PROJECT\backend")
from database import get_connection

# ════════════════════════════════════════════════════════════
#   CAMERA CONFIG — Update IPs from IP Webcam app
# ════════════════════════════════════════════════════════════
CAMERAS = [
    {
        "id":       "http://10.251.56.116:8080/video",
        "location": "Entrance",
        "role":     "entrance",   # entry/exit + anti-spoof
    },
    {
        "id":       "http://PHONE_2_IP:8080/video",
        "location": "Front",
        "role":     "classroom",  # engagement monitoring
    },
    {
        "id":       "http://PHONE_3_IP:8080/video",
        "location": "Back",
        "role":     "classroom",  # engagement monitoring
    },
]

# ════════════════════════════════════════════════════════════
#   SETTINGS
# ════════════════════════════════════════════════════════════
CONFIDENCE_THRESHOLD = 100    # LBPH confidence (lower = stricter)
BLINK_EAR_THRESHOLD  = 0.22   # Eye aspect ratio for blink
SLEEP_EAR_THRESHOLD  = 0.18   # EAR below this = sleeping
SLEEP_FRAMES         = 20     # Consecutive frames to confirm sleep
PHONE_VERTICAL_RATIO = 0.80   # Head down threshold
SAVE_INTERVAL        = 30     # Save engagement to DB every 30s
EXIT_TIMEOUT         = 10     # Seconds before marking exit

# ════════════════════════════════════════════════════════════
#   MEDIAPIPE + OPENCV SETUP
# ════════════════════════════════════════════════════════════
mp_face_mesh   = mp.solutions.face_mesh
mp_drawing     = mp.solutions.drawing_utils

# Eye landmark indices
LEFT_EYE  = [362, 385, 387, 263, 373, 380]
RIGHT_EYE = [33,  160, 158, 133, 153, 144]

# Head pose landmarks
NOSE_TIP = 1
CHIN     = 152
L_EYE    = 263
R_EYE    = 33

# Load face recognition model
MODEL_PATH  = r"D:\8 SEM PROJECT\backend\trained_model.yml"
LABELS_PATH = r"D:\8 SEM PROJECT\backend\labels.npy"

recognizer   = cv2.face.LBPHFaceRecognizer_create()
recognizer.read(MODEL_PATH)
label_dict   = np.load(LABELS_PATH, allow_pickle=True).item()
haar         = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)
print("✅ Face model loaded.")

# ════════════════════════════════════════════════════════════
#   SHARED STATE
# ════════════════════════════════════════════════════════════
lock = threading.Lock()

# Entry/exit tracking
# { face_folder: { student_id, name, entry_time, last_seen, exited } }
entry_log = {}

# Engagement tracking
# { student_id: { name, engaged, distracted, sleeping, phone, total, score, state, sleep_streak } }
engagement = {}

# Blink tracking for anti-spoofing
# { face_folder: { blink_count, last_ear, verified } }
blink_log = {}


# ════════════════════════════════════════════════════════════
#   DATABASE HELPERS
# ════════════════════════════════════════════════════════════
def get_student_by_face_folder(face_folder):
    try:
        conn = get_connection()
        cur  = conn.cursor()
        cur.execute(
            "SELECT id, full_name, enrollment_no FROM students WHERE face_folder = %s",
            (face_folder,)
        )
        row = cur.fetchone()
        cur.close(); conn.close()
        return {"id": row[0], "full_name": row[1], "enrollment_no": row[2]} if row else None
    except:
        return None


def save_entry_exit(student_id, entry_time, exit_time=None):
    try:
        conn = get_connection()
        cur  = conn.cursor()
        cur.execute("""
            INSERT INTO entry_exit_log (student_id, entry_time, exit_time, date)
            VALUES (%s, %s, %s, CURRENT_DATE)
            ON CONFLICT (student_id, date)
            DO UPDATE SET
                exit_time = EXCLUDED.exit_time
        """, (student_id, entry_time, exit_time))
        conn.commit()
        cur.close(); conn.close()
        print(f"✅ Entry/Exit saved for student {student_id}")
    except Exception as e:
        print(f"⚠️  Entry/Exit DB error: {e}")


def save_engagement_score(student_id, class_id, score, counts):
    try:
        conn = get_connection()
        cur  = conn.cursor()
        cur.execute("""
            INSERT INTO engagement_scores
                (student_id, class_id, score, engaged_time,
                 distracted_time, sleeping_time, phone_time, recorded_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, NOW())
        """, (
            student_id, class_id, score,
            counts.get('engaged',    0),
            counts.get('distracted', 0),
            counts.get('sleeping',   0),
            counts.get('phone',      0),
        ))
        conn.commit()
        cur.close(); conn.close()
    except Exception as e:
        print(f"⚠️  Engagement DB error: {e}")


def save_alert(student_id, alert_type, location):
    try:
        conn = get_connection()
        cur  = conn.cursor()
        cur.execute("""
            INSERT INTO surveillance_alerts
                (student_id, alert_type, location, detected_at)
            VALUES (%s, %s, %s, NOW())
        """, (student_id, alert_type, location))
        conn.commit()
        cur.close(); conn.close()
        print(f"🚨 Alert saved: {alert_type} — Student {student_id}")
    except Exception as e:
        print(f"⚠️  Alert DB error: {e}")


def get_active_class():
    try:
        conn = get_connection()
        cur  = conn.cursor()
        cur.execute("SELECT id FROM classes ORDER BY id DESC LIMIT 1")
        row = cur.fetchone()
        cur.close(); conn.close()
        return row[0] if row else None
    except:
        return None


# ════════════════════════════════════════════════════════════
#   HELPER FUNCTIONS
# ════════════════════════════════════════════════════════════
def get_ear(landmarks, eye_indices, w, h):
    """Eye Aspect Ratio for blink/sleep detection."""
    pts = [(landmarks[i].x * w, landmarks[i].y * h) for i in eye_indices]
    A = np.linalg.norm(np.array(pts[1]) - np.array(pts[5]))
    B = np.linalg.norm(np.array(pts[2]) - np.array(pts[4]))
    C = np.linalg.norm(np.array(pts[0]) - np.array(pts[3]))
    return (A + B) / (2.0 * C + 1e-6)


def get_head_pose(landmarks, w, h):
    """Detect head direction: forward / down / side."""
    nose  = landmarks[NOSE_TIP]
    chin  = landmarks[CHIN]
    l_eye = landmarks[L_EYE]
    r_eye = landmarks[R_EYE]

    nose_y   = nose.y * h
    chin_y   = chin.y * h
    nose_x   = nose.x * w
    l_eye_x  = l_eye.x * w
    r_eye_x  = r_eye.x * w

    eye_mid_x       = (l_eye_x + r_eye_x) / 2
    face_width      = abs(l_eye_x - r_eye_x) + 1e-6
    vertical_ratio  = nose_y / (chin_y + 1e-6)
    horizontal_diff = abs(nose_x - eye_mid_x) / face_width

    if vertical_ratio < PHONE_VERTICAL_RATIO:
        return 'down'
    elif horizontal_diff > 0.25:
        return 'side'
    else:
        return 'forward'


def classify_state(ear, head_pose, sleep_streak):
    """Classify student engagement state."""
    if ear < SLEEP_EAR_THRESHOLD and sleep_streak >= SLEEP_FRAMES:
        return 'sleeping'
    elif head_pose == 'down':
        return 'phone'
    elif head_pose == 'side':
        return 'distracted'
    else:
        return 'engaged'


def calc_score(counts):
    """Calculate 0-100 engagement score."""
    total = sum(counts.values()) or 1
    return round(
        (counts.get('engaged',    0) / total) * 100 * 1.0 +
        (counts.get('distracted', 0) / total) * 100 * 0.3,
        1
    )


STATE_COLOR = {
    'engaged':    (0, 200, 0),
    'distracted': (0, 165, 255),
    'sleeping':   (0, 0, 255),
    'phone':      (255, 0, 200),
}

STATE_LABEL = {
    'engaged':    '✅ ENGAGED',
    'distracted': '😐 DISTRACTED',
    'sleeping':   '😴 SLEEPING',
    'phone':      '📱 PHONE USE',
}


# ════════════════════════════════════════════════════════════
#   ENTRANCE CAMERA — Entry/Exit + Anti-Spoofing
# ════════════════════════════════════════════════════════════
def process_entrance(cam_config):
    cam_id   = cam_config["id"]
    location = cam_config["location"]
    cap      = cv2.VideoCapture(cam_id)

    if not cap.isOpened():
        print(f"⚠️  Cannot open entrance camera: {cam_id}")
        return

    print(f"✅ Entrance camera ready: {location}")

    face_mesh = mp_face_mesh.FaceMesh(
        max_num_faces=5,
        refine_landmarks=True,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )

    while True:
        ret, frame = cap.read()
        if not ret:
            print(f"⚠️  Entrance camera lost. Reconnecting...")
            time.sleep(2)
            cap = cv2.VideoCapture(cam_id)
            continue

        h, w   = frame.shape[:2]
        gray   = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        rgb    = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        faces  = haar.detectMultiScale(gray, 1.3, 5)
        result = face_mesh.process(rgb)

        now = datetime.now()

        # ── Check exits — students not seen for EXIT_TIMEOUT ──
        with lock:
            for ff, data in list(entry_log.items()):
                if not data['exited']:
                    elapsed = (now - data['last_seen']).total_seconds()
                    if elapsed > EXIT_TIMEOUT:
                        data['exited']    = True
                        data['exit_time'] = now
                        save_entry_exit(data['student_id'], data['entry_time'], now)
                        print(f"🚪 Exit: {data['name']} at {now.strftime('%H:%M:%S')}")

        # ── Process detected faces ────────────────────────────
        for i, (x, y, fw, fh) in enumerate(faces):
            face_roi = cv2.resize(gray[y:y+fh, x:x+fw], (200, 200))
            label, conf = recognizer.predict(face_roi)

            if conf > CONFIDENCE_THRESHOLD:
                cv2.rectangle(frame, (x, y), (x+fw, y+fh), (100, 100, 100), 1)
                cv2.putText(frame, "Unknown", (x, y-5),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (100,100,100), 1)
                continue

            face_folder = label_dict.get(label)
            if not face_folder:
                continue

            student = get_student_by_face_folder(face_folder)
            if not student:
                continue

            sid  = student['id']
            name = student['full_name']

            # ── Blink detection (anti-spoofing) ───────────────
            verified = False
            if result.multi_face_landmarks and i < len(result.multi_face_landmarks):
                lms      = result.multi_face_landmarks[i].landmark
                left_ear  = get_ear(lms, LEFT_EYE,  w, h)
                right_ear = get_ear(lms, RIGHT_EYE, w, h)
                ear       = (left_ear + right_ear) / 2.0

                with lock:
                    if face_folder not in blink_log:
                        blink_log[face_folder] = {
                            'blink_count': 0,
                            'last_ear':    ear,
                            'verified':    False,
                        }
                    bl = blink_log[face_folder]

                    # Detect blink: EAR drops then rises
                    if bl['last_ear'] >= BLINK_EAR_THRESHOLD and ear < BLINK_EAR_THRESHOLD:
                        bl['blink_count'] += 1
                        print(f"👁️  Blink detected: {name} (count: {bl['blink_count']})")

                    if bl['blink_count'] >= 2:
                        bl['verified'] = True

                    bl['last_ear'] = ear
                    verified = bl['verified']

            # ── Entry logging ──────────────────────────────────
            with lock:
                if face_folder not in entry_log:
                    if verified:
                        entry_log[face_folder] = {
                            'student_id': sid,
                            'name':       name,
                            'entry_time': now,
                            'last_seen':  now,
                            'exited':     False,
                            'exit_time':  None,
                        }
                        save_entry_exit(sid, now)
                        print(f"🚪 Entry: {name} at {now.strftime('%H:%M:%S')} ✅ Verified")
                    else:
                        print(f"⚠️  Waiting for blink verification: {name}")
                else:
                    entry_log[face_folder]['last_seen'] = now
                    if entry_log[face_folder]['exited']:
                        # Re-entry
                        entry_log[face_folder]['exited']     = False
                        entry_log[face_folder]['last_seen']  = now
                        print(f"🔄 Re-entry: {name}")

            # ── Draw on frame ──────────────────────────────────
            color = (0, 200, 0) if verified else (0, 165, 255)
            cv2.rectangle(frame, (x, y), (x+fw, y+fh), color, 2)
            status = "✅ VERIFIED" if verified else "⏳ BLINK TO VERIFY"
            cv2.putText(frame, f"{name}", (x, y-20),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)
            cv2.putText(frame, status, (x, y-5),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 1)

            entry_time = entry_log.get(face_folder, {}).get('entry_time')
            if entry_time:
                cv2.putText(frame, f"In: {entry_time.strftime('%H:%M:%S')}",
                            (x, y+fh+15),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 0), 1)

        # ── Info panel ────────────────────────────────────────
        present = sum(1 for d in entry_log.values() if not d['exited'])
        cv2.rectangle(frame, (0, 0), (w, 35), (0, 0, 0), -1)
        cv2.putText(frame,
                    f"📍 ENTRANCE | Present: {present} | {now.strftime('%H:%M:%S')}",
                    (10, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)

        cv2.imshow("📍 Entrance Camera", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()


# ════════════════════════════════════════════════════════════
#   CLASSROOM CAMERAS — Engagement Monitoring
# ════════════════════════════════════════════════════════════
def process_classroom(cam_config):
    cam_id    = cam_config["id"]
    location  = cam_config["location"]
    cap       = cv2.VideoCapture(cam_id)

    if not cap.isOpened():
        print(f"⚠️  Cannot open classroom camera: {cam_id}")
        return

    print(f"✅ Classroom camera ready: {location}")

    face_mesh = mp_face_mesh.FaceMesh(
        max_num_faces=15,
        refine_landmarks=True,
        min_detection_confidence=0.5,
        min_tracking_confidence=0.5,
    )

    class_id       = get_active_class()
    last_save_time = time.time()
    last_alert     = {}   # { student_id: { alert_type: last_time } }

    while True:
        ret, frame = cap.read()
        if not ret:
            print(f"⚠️  {location} camera lost. Reconnecting...")
            time.sleep(2)
            cap = cv2.VideoCapture(cam_id)
            continue

        h, w   = frame.shape[:2]
        gray   = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        rgb    = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        faces  = haar.detectMultiScale(gray, 1.3, 5)
        result = face_mesh.process(rgb)

        now = time.time()

        for i, (x, y, fw, fh) in enumerate(faces):
            face_roi    = cv2.resize(gray[y:y+fh, x:x+fw], (200, 200))
            label, conf = recognizer.predict(face_roi)

            if conf > CONFIDENCE_THRESHOLD:
                continue

            face_folder = label_dict.get(label)
            if not face_folder:
                continue

            student = get_student_by_face_folder(face_folder)
            if not student:
                continue

            sid  = student['id']
            name = student['full_name']

            # ── Face mesh engagement analysis ─────────────────
            state = 'engaged'
            ear   = 0.3

            if result.multi_face_landmarks and i < len(result.multi_face_landmarks):
                lms       = result.multi_face_landmarks[i].landmark
                left_ear  = get_ear(lms, LEFT_EYE,  w, h)
                right_ear = get_ear(lms, RIGHT_EYE, w, h)
                ear       = (left_ear + right_ear) / 2.0
                head_pose = get_head_pose(lms, w, h)

                with lock:
                    if sid not in engagement:
                        engagement[sid] = {
                            'name':        name,
                            'engaged':     0,
                            'distracted':  0,
                            'sleeping':    0,
                            'phone':       0,
                            'total':       0,
                            'score':       100,
                            'state':       'engaged',
                            'sleep_streak': 0,
                        }

                    eng = engagement[sid]

                    # Update sleep streak
                    if ear < SLEEP_EAR_THRESHOLD:
                        eng['sleep_streak'] += 1
                    else:
                        eng['sleep_streak'] = 0

                    state = classify_state(ear, head_pose, eng['sleep_streak'])
                    eng[state] += 1
                    eng['total'] += 1
                    eng['state'] = state
                    eng['score'] = calc_score({
                        k: eng[k] for k in ['engaged','distracted','sleeping','phone']
                    })

            # ── Alerts (max 1 per 5 min per type) ─────────────
            if sid not in last_alert:
                last_alert[sid] = {}

            alert_cooldown = 300  # 5 minutes
            if state in ('sleeping', 'phone'):
                last_t = last_alert[sid].get(state, 0)
                if now - last_t > alert_cooldown:
                    save_alert(sid, state, location)
                    last_alert[sid][state] = now

            # ── Out-of-seat check ─────────────────────────────
            # If student was seen before but face is very small = far from camera
            face_area = fw * fh
            if face_area < 2000:  # Too small = possibly leaving
                last_t = last_alert[sid].get('out_of_seat', 0)
                if now - last_t > alert_cooldown:
                    save_alert(sid, 'out_of_seat', location)
                    last_alert[sid]['out_of_seat'] = now

            # ── Draw on frame ──────────────────────────────────
            color = STATE_COLOR.get(state, (255, 255, 255))
            cv2.rectangle(frame, (x, y), (x+fw, y+fh), color, 2)

            score_val = engagement.get(sid, {}).get('score', 0)
            cv2.putText(frame, name,
                        (x, y-30), cv2.FONT_HERSHEY_SIMPLEX, 0.55, color, 2)
            cv2.putText(frame, STATE_LABEL.get(state, state),
                        (x, y-15), cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 1)
            cv2.putText(frame, f"Score: {score_val}% | EAR:{ear:.2f}",
                        (x, y+fh+15), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255,255,0), 1)

        # ── Save engagement to DB every SAVE_INTERVAL ─────────
        if now - last_save_time >= SAVE_INTERVAL and class_id:
            with lock:
                for sid, data in engagement.items():
                    counts = {k: data[k] for k in ['engaged','distracted','sleeping','phone']}
                    save_engagement_score(sid, class_id, data['score'], counts)
            last_save_time = now
            print(f"✅ [{location}] Engagement saved to DB.")

        # ── Engagement summary panel ───────────────────────────
        cv2.rectangle(frame, (0, 0), (w, 35), (0, 0, 0), -1)
        with lock:
            sleeping_count   = sum(1 for d in engagement.values() if d['state'] == 'sleeping')
            phone_count      = sum(1 for d in engagement.values() if d['state'] == 'phone')
            distracted_count = sum(1 for d in engagement.values() if d['state'] == 'distracted')

        cv2.putText(frame,
            f"📹 {location} | 😴{sleeping_count} 📱{phone_count} 😐{distracted_count} | {datetime.now().strftime('%H:%M:%S')}",
            (10, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)

        cv2.imshow(f"📹 Classroom — {location}", frame)
        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()


# ════════════════════════════════════════════════════════════
#   MAIN
# ════════════════════════════════════════════════════════════
if __name__ == "__main__":
    print("=" * 55)
    print("  🎓 AI Student Surveillance System")
    print("  📍 Entrance | 📹 Front | 📹 Back")
    print("=" * 55)
    print("Press 'Q' on any window to stop.\n")

    threads = []
    for cam in CAMERAS:
        if cam['role'] == 'entrance':
            t = threading.Thread(target=process_entrance, args=(cam,), daemon=True)
        else:
            t = threading.Thread(target=process_classroom, args=(cam,), daemon=True)
        t.start()
        threads.append(t)
        time.sleep(1)  # Stagger startup

    for t in threads:
        t.join()