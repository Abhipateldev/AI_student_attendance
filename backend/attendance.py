import cv2
import numpy as np
import csv
from datetime import datetime

# Load trained model
model = cv2.face.LBPHFaceRecognizer_create()
model.read("trained_model.yml")

label_dict = np.load("labels.npy", allow_pickle=True).item()

face_detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")

# CSV setup
file_name = datetime.now().strftime("%Y-%m-%d") + ".csv"

with open(file_name, "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["Name", "Time"])

marked = set()

cap = cv2.VideoCapture(0)

while True:
    ret, frame = cap.read()
    if not ret:
        break

    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

    faces = face_detector.detectMultiScale(gray, 1.3, 5)

    for (x, y, w, h) in faces:
        face = gray[y:y+h, x:x+w]
        face = cv2.resize(face, (200, 200))

        label, confidence = model.predict(face)

        if confidence < 100:
            name = label_dict[label]

            if name not in marked:
                time_now = datetime.now().strftime("%H:%M:%S")
                with open(file_name, "a", newline="") as f:
                    writer = csv.writer(f)
                    writer.writerow([name, time_now])
                marked.add(name) 
                print(name, "Marked Present")

            cv2.putText(frame, name, (x, y-10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0,255,0), 2)
        else:
            cv2.putText(frame, "Unknown", (x, y-10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0,0,255), 2)

        cv2.rectangle(frame, (x,y), (x+w,y+h), (255,0,0), 2)

    cv2.imshow("Attendance System", frame)

    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

cap.release()
cv2.destroyAllWindows()