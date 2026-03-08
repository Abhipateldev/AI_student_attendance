import cv2
import os
import time
import subprocess
from datetime import datetime
from database import add_student, get_student_by_enrollment

# ─── Settings ───────────────────────────────────────────────
PHOTOS_DIR = r"D:\8 SEM PROJECT\photos"
PHOTOS_PER_PERSON = 30
CAPTURE_INTERVAL = 0.5
# ────────────────────────────────────────────────────────────

face_detector = cv2.CascadeClassifier(
    cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
)

os.makedirs(PHOTOS_DIR, exist_ok=True)

print("=" * 50)
print("   🎓 Student Registration — Attendance System")
print("=" * 50)

# ─── Student Info Form ───────────────────────────────────────
print("\n📋 Enter Student Information:\n")

full_name     = input("  Full Name       : ").strip()
enrollment_no = input("  Enrollment No   : ").strip()
semester      = input("  Semester        : ").strip()
birth_date    = input("  Birth Date (YYYY-MM-DD) : ").strip()
gender        = input("  Gender (Male/Female/Other) : ").strip()
mobile_no     = input("  Mobile No       : ").strip()

# Basic validation
if not all([full_name, enrollment_no, semester, birth_date, gender, mobile_no]):
    print("\n❌ All fields are required.")
    exit()

# Validate birth date format
try:
    datetime.strptime(birth_date, "%Y-%m-%d")
except ValueError:
    print("\n❌ Invalid date format. Use YYYY-MM-DD (e.g. 2002-05-15)")
    exit()

# Validate semester
if not semester.isdigit() or not (1 <= int(semester) <= 8):
    print("\n❌ Semester must be a number between 1 and 8.")
    exit()

# face folder name = first name lowercase
face_folder = full_name.strip().split()[0].lower()

# ─── Check if already registered ────────────────────────────
existing_student = get_student_by_enrollment(enrollment_no)

if existing_student:
    print(f"\n⚠️  Enrollment No '{enrollment_no}' is already registered.")
    print(f"   Name: {existing_student['full_name']}")
    print(f"   Semester: {existing_student['semester']}")
    choice = input("\nDo you want to retake photos? (yes/no): ").strip().lower()
    if choice != "yes":
        print("✅ Skipping. Student already registered.")
        exit()
    face_folder = existing_student["face_folder"]

else:
    # Save to database
    student_id = add_student(full_name, enrollment_no, semester, birth_date, gender, mobile_no, face_folder)
    if not student_id:
        print("❌ Failed to register student.")
        exit()

# ─── Check existing photos ──────────────────────────────────
existing_photos = [
    f for f in os.listdir(PHOTOS_DIR)
    if f.lower().startswith(face_folder + " (") or f.lower().startswith(face_folder + "(")
]
existing_count = len(existing_photos)
start_num = 1

if existing_count > 0:
    print(f"\n⚠️  '{face_folder}' already has {existing_count} photos.")
    print("\nOptions:")
    print("  1. Skip photo capture (use existing)")
    print("  2. Add more photos")
    print("  3. Retake (delete old + capture fresh)")
    photo_choice = input("\nEnter choice (1/2/3): ").strip()

    if photo_choice == "1":
        print(f"\n✅ Using existing photos. Running training...\n")
        subprocess.run(["python", r"D:\8 SEM PROJECT\backend\train.py"], check=True)
        exit()
    elif photo_choice == "2":
        start_num = existing_count + 1
        print(f"\n📸 Adding more photos from {start_num}...")
    elif photo_choice == "3":
        for f in existing_photos:
            os.remove(os.path.join(PHOTOS_DIR, f))
        print(f"\n🗑️  Deleted {existing_count} old photos.")
        start_num = 1
    else:
        print("❌ Invalid choice.")
        exit()

print(f"\n📸 Starting face capture for '{full_name}'...")
print("👉 Look at the camera. Press 'Q' to quit early.\n")

# ─── Webcam Capture ──────────────────────────────────────────
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("❌ Cannot open webcam.")
    exit()

cv2.namedWindow("Face Capture", cv2.WINDOW_NORMAL)

captured = 0
last_capture_time = 0

while captured < PHOTOS_PER_PERSON:
    ret, frame = cap.read()
    if not ret:
        break

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    faces = face_detector.detectMultiScale(gray, 1.3, 5)

    for (x, y, w, h) in faces:
        cv2.rectangle(frame, (x, y), (x+w, y+h), (255, 0, 0), 2)

    cv2.imshow("Face Capture", frame)
    cv2.moveWindow("Face Capture", 0, 0)

    current_time = time.time()

    if len(faces) > 0 and (current_time - last_capture_time) >= CAPTURE_INTERVAL:
        photo_num = start_num + captured
        filename = f"{face_folder} ({photo_num}).jpeg"
        filepath = os.path.join(PHOTOS_DIR, filename)

        x, y, w, h = faces[0]
        pad = 20
        x1 = max(0, x - pad)
        y1 = max(0, y - pad)
        x2 = min(frame.shape[1], x + w + pad)
        y2 = min(frame.shape[0], y + h + pad)
        face_img = frame[y1:y2, x1:x2]

        cv2.imwrite(filepath, face_img)
        captured += 1
        last_capture_time = current_time
        print(f"  ✅ Captured {captured}/{PHOTOS_PER_PERSON}")

    if cv2.waitKey(1) & 0xFF == ord('q'):
        print("\n⚠️  Capture stopped early.")
        break

cap.release()
cv2.destroyAllWindows()

print(f"\n🎉 Done! {captured} photos captured for '{full_name}'.")

if captured > 0:
    print("\n🔄 Starting training automatically...\n")
    try:
        subprocess.run(["python", r"D:\8 SEM PROJECT\backend\train.py"], check=True)
        print("\n✅ Training complete! Student is now registered.")
    except FileNotFoundError:
        print("⚠️  train.py not found. Please run it manually.")
    except subprocess.CalledProcessError:
        print("⚠️  Training failed. Check your train.py for errors.")
else:
    print("⚠️  No photos captured. Please try again.")