import cv2
import numpy as np
import threading
import psycopg2
from datetime import datetime, time as dtime
from database import get_connection, add_roaming_alert, get_student_by_face_folder

# ─── Load Face Recognition Model ────────────────────────────
model = cv2.face.LBPHFaceRecognizer_create()
model.read(r"D:\8 SEM PROJECT\backend\trained_model.yml")
label_dict = np.load(r"D:\8 SEM PROJECT\backend\labels.npy", allow_pickle=True).item()

face_detector = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

# ─── Camera Locations ────────────────────────────────────────
# Add your phone IP addresses here
CAMERAS = [
    {"id": "http://10.108.124.122:8080/video",        "location": "Classroom"},
    {"id": "http://192.168.1.5:8080/video",        "location": "Entrance"},
    {"id": "http://192.168.1.6:8080/video",        "location": "Corridor"},
    {"id": "http://192.168.1.7:8080/video",        "location": "Canteen"},
]

# ─── Lecture Schedule ────────────────────────────────────────
# Define lecture hours — alerts only trigger during these times
LECTURE_HOURS = [
    (dtime(9,  0),  dtime(10, 0)),
    (dtime(10, 0),  dtime(11, 0)),
    (dtime(11, 0),  dtime(12, 0)),
    (dtime(14, 0),  dtime(15, 0)),
    (dtime(15, 0),  dtime(16, 0)),
]

# ─── Alert Cooldown ──────────────────────────────────────────
# Prevent spamming alerts for same student
alert_cooldown = {}   # {student_name: last_alert_datetime}
COOLDOWN_MINUTES = 10

# ─── Helper: Is it lecture time? ────────────────────────────
def is_lecture_time():
    now = datetime.now().time()
    for start, end in LECTURE_HOURS:
        if start <= now <= end:
            return True
    return False

# ─── Helper: Should alert? ───────────────────────────────────
def should_alert(name):
    if name not in alert_cooldown:
        return True
    last = alert_cooldown[name]
    diff = (datetime.now() - last).total_seconds() / 60
    return diff >= COOLDOWN_MINUTES

# ─── Save alert to database ──────────────────────────────────
def save_alert(name, location):
    try:
        conn = get_connection()
        cur = conn.cursor()

        # Get student id
        cur.execute("SELECT id FROM students WHERE LOWER(face_folder) = %s", (name.lower(),))
        row = cur.fetchone()
        if row:
            student_id = row[0]
            cur.execute("""
                INSERT INTO roaming_alerts (student_id, location, detected_at)
                VALUES (%s, %s, %s)
            """, (student_id, location, datetime.now()))
            conn.commit()
            print(f"🚨 ALERT saved: {name} detected at {location}")
        cur.close()
        conn.close()
    except Exception as e:
        print(f"⚠️  DB error: {e}")

# ─── Process single camera stream ────────────────────────────
def process_camera(cam_info):
    cam_id   = cam_info["id"]
    location = cam_info["location"]

    cap = cv2.VideoCapture(cam_id)

    if not cap.isOpened():
        print(f"❌ Cannot open camera: {location}")
        return

    print(f"✅ Camera started: {location}")

    while True:
        ret, frame = cap.read()
        if not ret:
            print(f"⚠️  Lost connection: {location}. Retrying...")
            cap.release()
            cap = cv2.VideoCapture(cam_id)
            continue

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_detector.detectMultiScale(gray, 1.3, 5)

        for (x, y, w, h) in faces:
            face = gray[y:y+h, x:x+w]
            face = cv2.resize(face, (200, 200))

            label, confidence = model.predict(face)

            if confidence < 100:
                name = label_dict[label]

                cv2.rectangle(frame, (x, y), (x+w, y+h), (255, 0, 0), 2)
                cv2.putText(frame, name, (x, y-10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 0), 2)

                # Only alert during lecture time
                if is_lecture_time() and location != "Classroom":
                    if should_alert(name):
                        save_alert(name, location)
                        alert_cooldown[name] = datetime.now()
                        print(f"🚨 {name} is roaming at {location} during lecture!")

            else:
                cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 0, 255), 2)
                cv2.putText(frame, "Unknown", (x, y-10),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 255), 2)

        cv2.imshow(f"Camera - {location}", frame)

        if cv2.waitKey(1) & 0xFF == ord('q'):
            break

    cap.release()

# ─── Main — run all cameras in parallel threads ──────────────
if __name__ == "__main__":
    print("=" * 50)
    print("   🎓 Roaming Surveillance — Attendance System")
    print("=" * 50)
    print(f"\n📷 Starting {len(CAMERAS)} cameras...\n")

    threads = []
    for cam in CAMERAS:
        t = threading.Thread(target=process_camera, args=(cam,), daemon=True)
        t.start()
        threads.append(t)

    for t in threads:
        t.join()

    cv2.destroyAllWindows()