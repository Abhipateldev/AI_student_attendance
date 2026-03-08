from flask import Flask, request, jsonify, session
from flask_cors import CORS
from datetime import datetime
import cv2
import numpy as np
import base64
import os
import sys

sys.path.append(r"D:\8 SEM PROJECT\backend")
from database import (
    get_connection,
    add_student, get_all_students, get_student_by_enrollment,
    get_student_by_face_folder, delete_student,
    add_teacher, get_all_teachers, delete_teacher,
    add_hod,
    login_user,
    add_class, get_all_classes,
    mark_attendance, get_todays_attendance,
    get_attendance_percentage, get_low_attendance_students,
    get_student_attendance,
    add_roaming_alert, get_roaming_alerts
)

app = Flask(__name__)
app.secret_key = "attendance_secret_key_2024"
CORS(app, supports_credentials=True)

# ─── Load Face Recognition Model ────────────────────────────
MODEL_PATH  = r"D:\8 SEM PROJECT\backend\trained_model.yml"
LABELS_PATH = r"D:\8 SEM PROJECT\backend\labels.npy"

model       = None
label_dict  = {}

def load_model():
    global model, label_dict
    if os.path.exists(MODEL_PATH) and os.path.exists(LABELS_PATH):
        model = cv2.face.LBPHFaceRecognizer_create()
        model.read(MODEL_PATH)
        label_dict = np.load(LABELS_PATH, allow_pickle=True).item()
        print("✅ Face model loaded.")
    else:
        print("⚠️  Model not found. Train first.")

face_detector = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

# ════════════════════════════════════════════════════════════
#   AUTH ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/login", methods=["POST"])
def login():
    data     = request.json
    email    = data.get("email")
    password = data.get("password")
    role     = data.get("role")  # teacher / hod / admin / student

    if role == "student":
        student = get_student_by_enrollment(email)  # email = enrollment_no
        if student and student["mobile_no"] == password:
            session["user_id"]   = student["id"]
            session["user_role"] = "student"
            session["user_name"] = student["full_name"]
            return jsonify({"success": True, "role": "student", "name": student["full_name"], "id": student["id"]})
        return jsonify({"success": False, "message": "Invalid credentials"}), 401

    user = login_user(email, password, role)
    if user:
        session["user_id"]   = user["id"]
        session["user_role"] = role
        session["user_name"] = user["full_name"]
        return jsonify({"success": True, "role": role, "name": user["full_name"], "id": user["id"]})

    return jsonify({"success": False, "message": "Invalid credentials"}), 401


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"success": True})


# ════════════════════════════════════════════════════════════
#   STUDENT ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/students", methods=["GET"])
def get_students():
    students = get_all_students()
    return jsonify([dict(s) for s in students])


@app.route("/api/students/<int:student_id>", methods=["GET"])
def get_student(student_id):
    conn = get_connection()
    cur  = conn.cursor()
    from psycopg2.extras import RealDictCursor
    cur  = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM students WHERE id = %s", (student_id,))
    student = cur.fetchone()
    cur.close()
    conn.close()
    if student:
        return jsonify(dict(student))
    return jsonify({"error": "Student not found"}), 404


@app.route("/api/students", methods=["POST"])
def create_student():
    data = request.json
    student_id = add_student(
        data["full_name"], data["enrollment_no"],
        data["semester"],  data["birth_date"],
        data["gender"],    data["mobile_no"],
        data["face_folder"]
    )
    if student_id:
        return jsonify({"success": True, "id": student_id})
    return jsonify({"success": False, "message": "Enrollment No already exists"}), 400


@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def remove_student(student_id):
    delete_student(student_id)
    return jsonify({"success": True})


# ════════════════════════════════════════════════════════════
#   TEACHER ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/teachers", methods=["GET"])
def get_teachers():
    teachers = get_all_teachers()
    return jsonify([dict(t) for t in teachers])


@app.route("/api/teachers", methods=["POST"])
def create_teacher():
    data = request.json
    teacher_id = add_teacher(
        data["full_name"], data["email"],
        data["mobile_no"], data["subject"],
        data["password"]
    )
    if teacher_id:
        return jsonify({"success": True, "id": teacher_id})
    return jsonify({"success": False, "message": "Email already exists"}), 400


@app.route("/api/teachers/<int:teacher_id>", methods=["DELETE"])
def remove_teacher(teacher_id):
    delete_teacher(teacher_id)
    return jsonify({"success": True})


# ════════════════════════════════════════════════════════════
#   HOD ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/hods", methods=["POST"])
def create_hod():
    data = request.json
    hod_id = add_hod(
        data["full_name"], data["email"],
        data["department"], data["password"]
    )
    if hod_id:
        return jsonify({"success": True, "id": hod_id})
    return jsonify({"success": False, "message": "Email already exists"}), 400


# ════════════════════════════════════════════════════════════
#   CLASS ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/classes", methods=["GET"])
def get_classes():
    classes = get_all_classes()
    return jsonify([dict(c) for c in classes])


@app.route("/api/classes", methods=["POST"])
def create_class():
    data = request.json
    class_id = add_class(data["subject"], data["semester"], data["teacher_id"])
    return jsonify({"success": True, "id": class_id})


# ════════════════════════════════════════════════════════════
#   ATTENDANCE ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/attendance/today", methods=["GET"])
def todays_attendance():
    records = get_todays_attendance()
    return jsonify([dict(r) for r in records])


@app.route("/api/attendance/percentage", methods=["GET"])
def attendance_percentage():
    records = get_attendance_percentage()
    return jsonify([dict(r) for r in records])


@app.route("/api/attendance/low", methods=["GET"])
def low_attendance():
    records = get_low_attendance_students()
    return jsonify([dict(r) for r in records])


@app.route("/api/attendance/student/<int:student_id>", methods=["GET"])
def student_attendance(student_id):
    records = get_student_attendance(student_id)
    return jsonify([dict(r) for r in records])


# ─── Face Recognition Attendance ────────────────────────────
@app.route("/api/attendance/recognize", methods=["POST"])
def recognize_face():
    if model is None:
        return jsonify({"success": False, "message": "Model not loaded. Run train.py first."}), 400

    data       = request.json
    image_data = data.get("image")
    class_id   = data.get("class_id", None)

    # Decode base64 image from frontend
    image_bytes = base64.b64decode(image_data.split(",")[1])
    np_arr      = np.frombuffer(image_bytes, np.uint8)
    frame       = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
    gray        = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    faces = face_detector.detectMultiScale(gray, 1.3, 5)

    results = []
    for (x, y, w, h) in faces:
        face       = gray[y:y+h, x:x+w]
        face       = cv2.resize(face, (200, 200))
        label, confidence = model.predict(face)

        if confidence < 100:
            name    = label_dict[label]
            student = get_student_by_face_folder(name)

            if student:
                marked = mark_attendance(student["id"], class_id)
                results.append({
                    "name":       student["full_name"],
                    "enrollment": student["enrollment_no"],
                    "marked":     marked,
                    "confidence": round(confidence, 2)
                })
        else:
            results.append({
                "name":       "Unknown",
                "enrollment": None,
                "marked":     False,
                "confidence": round(confidence, 2)
            })

    return jsonify({"success": True, "results": results, "faces_found": len(faces)})


# ════════════════════════════════════════════════════════════
#   STUDENT REGISTRATION WITH FACE CAPTURE
# ════════════════════════════════════════════════════════════

PHOTOS_DIR  = r"D:\8 SEM PROJECT\photos"
TRAIN_SCRIPT = r"D:\8 SEM PROJECT\backend\train.py"

@app.route("/api/register/save-photo", methods=["POST"])
def save_photo():
    data       = request.json
    image_data = data.get("image")
    name       = data.get("face_folder").strip().lower()
    photo_num  = data.get("photo_num")

    try:
        image_bytes = base64.b64decode(image_data.split(",")[1])
        np_arr      = np.frombuffer(image_bytes, np.uint8)
        frame       = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        gray  = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        faces = face_detector.detectMultiScale(gray, 1.3, 5)

        if len(faces) == 0:
            return jsonify({"success": False, "message": "No face detected"})

        x, y, w, h = faces[0]
        pad = 20
        x1  = max(0, x - pad)
        y1  = max(0, y - pad)
        x2  = min(frame.shape[1], x + w + pad)
        y2  = min(frame.shape[0], y + h + pad)
        face_img = frame[y1:y2, x1:x2]

        os.makedirs(PHOTOS_DIR, exist_ok=True)
        filename = f"{name} ({photo_num}).jpeg"
        filepath = os.path.join(PHOTOS_DIR, filename)
        cv2.imwrite(filepath, face_img)

        return jsonify({"success": True, "saved": filename})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


@app.route("/api/register/train", methods=["POST"])
def train_model():
    try:
        import subprocess
        result = subprocess.run(
            ["python", TRAIN_SCRIPT],
            capture_output=True, text=True, timeout=120
        )
        load_model()
        return jsonify({"success": True, "output": result.stdout})
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# ════════════════════════════════════════════════════════════
#   ROAMING ALERT ROUTES
# ════════════════════════════════════════════════════════════

@app.route("/api/alerts/roaming", methods=["GET"])
def roaming_alerts():
    alerts = get_roaming_alerts()
    return jsonify([dict(a) for a in alerts])


@app.route("/api/alerts/roaming", methods=["POST"])
def create_roaming_alert():
    data       = request.json
    student_id = data.get("student_id")
    location   = data.get("location", "Campus")
    add_roaming_alert(student_id, location)
    return jsonify({"success": True})


# ════════════════════════════════════════════════════════════
#   DASHBOARD STATS
# ════════════════════════════════════════════════════════════

@app.route("/api/stats", methods=["GET"])
def get_stats():
    conn = get_connection()
    cur  = conn.cursor()

    cur.execute("SELECT COUNT(*) FROM students")
    total_students = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM teachers")
    total_teachers = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM attendance WHERE date = CURRENT_DATE")
    today_present = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM roaming_alerts WHERE detected_at::date = CURRENT_DATE")
    today_alerts = cur.fetchone()[0]

    cur.close()
    conn.close()

    return jsonify({
        "total_students": total_students,
        "total_teachers": total_teachers,
        "today_present":  today_present,
        "today_alerts":   today_alerts
    })


# ════════════════════════════════════════════════════════════
#   RUN SERVER
# ════════════════════════════════════════════════════════════

if __name__ == "__main__":
    load_model()
    print("🚀 Flask server starting on http://localhost:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)