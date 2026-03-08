import cv2
import numpy as np
import os

dataset_path = r"D:\8 SEM PROJECT\photos"
faces = []
labels = []
label_dict = {}
current_label = 0

face_detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")

for file in os.listdir(dataset_path):
    if not file.lower().endswith((".jpg", ".jpeg", ".png")):
        continue  # skip non-image files like .csv

    img_path = os.path.join(dataset_path, file) 
    img = cv2.imread(img_path)
    if img is None:
        continue

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    faces_detected = face_detector.detectMultiScale(gray, 1.3, 5)

    if len(faces_detected) == 0:
        print(f"⚠️ No face found in {file}, skipping...")
        continue

    name = os.path.splitext(file)[0].split(" ")[0]

    print(f"✅ Loaded: {name} — faces found: {len(faces_detected)}")    

    # ✅ NEW
    # Assign same label to same person
    if name not in label_dict.values():
        label_dict[current_label] = name
        current_label += 1

    person_label = [k for k, v in label_dict.items() if v == name][0]

    for (x, y, w, h) in faces_detected:
        face = gray[y:y+h, x:x+w]
        face = cv2.resize(face, (200, 200))
        faces.append(face)
        labels.append(person_label)

    print(f"✅ Loaded: {name}")

model = cv2.face.LBPHFaceRecognizer_create()
model.train(faces, np.array(labels))
model.save("trained_model.yml")
np.save("labels.npy", label_dict)

print("\nTraining Complete ✅")
print("Registered:", label_dict)