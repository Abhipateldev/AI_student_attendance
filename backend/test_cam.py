import cv2
cap = cv2.VideoCapture("http://10.108.124.122:8080/video")
ret, frame = cap.read()
if ret:
    print("✅ Camera connected!")
    cv2.imshow("Test", frame)
    cv2.waitKey(0)
else:
    print("❌ Cannot connect to camera")
cap.release()