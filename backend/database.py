import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import date, datetime

# ─── Database Config ─────────────────────────────────────────
DB_CONFIG = {
    "host":     "localhost",
    "port":     5432,
    "database": "attendance_db",
    "user":     "postgres",
    "password": "g=e9t+''t${vvrSE"   # ← change this
}

# ─── Connection ──────────────────────────────────────────────
def get_connection():
    return psycopg2.connect(**DB_CONFIG)

def init_db():
    """Create all tables from schema.sql"""
    conn = get_connection()
    cur = conn.cursor()
    schema_path = r"D:\8 SEM PROJECT\backend\schema.sql"
    with open(schema_path, "r") as f:
        cur.execute(f.read())
    conn.commit()
    cur.close()
    conn.close()
    print("✅ Database initialized successfully.")

# ─── Student Functions ───────────────────────────────────────
def add_student(full_name, enrollment_no, semester, birth_date, gender, mobile_no, face_folder):
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            INSERT INTO students (full_name, enrollment_no, semester, birth_date, gender, mobile_no, face_folder)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            RETURNING id
        """, (full_name, enrollment_no, int(semester), birth_date, gender, mobile_no, face_folder))
        student_id = cur.fetchone()[0]
        conn.commit()
        print(f"✅ Student '{full_name}' added with ID {student_id}.")
        return student_id
    except psycopg2.errors.UniqueViolation:
        conn.rollback()
        print(f"⚠️  Enrollment No '{enrollment_no}' already exists.")
        return None
    finally:
        cur.close()
        conn.close()

def get_student_by_enrollment(enrollment_no):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM students WHERE enrollment_no = %s", (enrollment_no,))
    student = cur.fetchone()
    cur.close()
    conn.close()
    return student

def get_student_by_face_folder(face_folder):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM students WHERE LOWER(face_folder) = %s", (face_folder.lower(),))
    student = cur.fetchone()
    cur.close()
    conn.close()
    return student

def get_all_students():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM students ORDER BY full_name")
    students = cur.fetchall()
    cur.close()
    conn.close()
    return students

def delete_student(student_id):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM students WHERE id = %s", (student_id,))
    conn.commit()
    cur.close()
    conn.close()

# ─── Teacher Functions ───────────────────────────────────────
def add_teacher(full_name, email, mobile_no, subject, password):
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            INSERT INTO teachers (full_name, email, mobile_no, subject, password)
            VALUES (%s, %s, %s, %s, %s) RETURNING id
        """, (full_name, email, mobile_no, subject, password))
        teacher_id = cur.fetchone()[0]
        conn.commit()
        return teacher_id
    except psycopg2.errors.UniqueViolation:
        conn.rollback()
        print(f"⚠️  Teacher email '{email}' already exists.")
        return None
    finally:
        cur.close()
        conn.close()

def get_all_teachers():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT id, full_name, email, mobile_no, subject, created_at FROM teachers ORDER BY full_name")
    teachers = cur.fetchall()
    cur.close()
    conn.close()
    return teachers

def delete_teacher(teacher_id):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("DELETE FROM teachers WHERE id = %s", (teacher_id,))
    conn.commit()
    cur.close()
    conn.close()

# ─── Login Functions ─────────────────────────────────────────
def login_user(email, password, role):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    table = {"teacher": "teachers", "hod": "hods", "admin": "admins"}.get(role)
    if not table:
        return None
    cur.execute(f"SELECT * FROM {table} WHERE email = %s AND password = %s", (email, password))
    user = cur.fetchone()
    cur.close()
    conn.close()
    return user

# ─── Class Functions ─────────────────────────────────────────
def add_class(subject, semester, teacher_id):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO classes (subject, semester, teacher_id)
        VALUES (%s, %s, %s) RETURNING id
    """, (subject, int(semester), teacher_id))
    class_id = cur.fetchone()[0]
    conn.commit()
    cur.close()
    conn.close()
    return class_id

def get_all_classes(teacher_id=None):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    if teacher_id:
        cur.execute("""
            SELECT c.*, t.full_name as teacher_name
            FROM classes c
            LEFT JOIN teachers t ON c.teacher_id = t.id
            WHERE c.teacher_id = %s
            ORDER BY c.semester
        """, (teacher_id,))
    else:
        cur.execute("""
            SELECT c.*, t.full_name as teacher_name
            FROM classes c
            LEFT JOIN teachers t ON c.teacher_id = t.id
            ORDER BY c.semester
        """)
    classes = cur.fetchall()
    cur.close()
    conn.close()
    return classes

# ─── Attendance Functions ────────────────────────────────────
def mark_attendance(student_id, class_id=None):
    conn = get_connection()
    cur = conn.cursor()
    today = date.today()
    time_now = datetime.now().time()
    try:
        cur.execute("""
            SELECT id FROM attendance
            WHERE student_id = %s AND date = %s
        """, (student_id, today))
        if cur.fetchone():
            return False  # already marked

        cur.execute("""
            INSERT INTO attendance (student_id, class_id, date, time_in, status)
            VALUES (%s, %s, %s, %s, 'Present')
        """, (student_id, class_id, today, time_now))
        conn.commit()
        return True
    finally:
        cur.close()
        conn.close()

def get_todays_attendance():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM todays_attendance")
    records = cur.fetchall()
    cur.close()
    conn.close()
    return records

def get_attendance_percentage():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM attendance_percentage ORDER BY percentage DESC")
    records = cur.fetchall()
    cur.close()
    conn.close()
    return records

def get_low_attendance_students():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("SELECT * FROM low_attendance_students")
    records = cur.fetchall()
    cur.close()
    conn.close()
    return records

def get_student_attendance(student_id):
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("""
        SELECT a.date, a.time_in, a.status, c.subject
        FROM attendance a
        LEFT JOIN classes c ON a.class_id = c.id
        WHERE a.student_id = %s
        ORDER BY a.date DESC
    """, (student_id,))
    records = cur.fetchall()
    cur.close()
    conn.close()
    return records

# ─── Roaming Alert Functions ─────────────────────────────────
def add_roaming_alert(student_id, location="Campus"):
    conn = get_connection()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO roaming_alerts (student_id, location)
        VALUES (%s, %s)
    """, (student_id, location))
    conn.commit()
    cur.close()
    conn.close()

def get_roaming_alerts():
    conn = get_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    cur.execute("""
        SELECT r.*, s.full_name, s.enrollment_no, s.semester
        FROM roaming_alerts r
        JOIN students s ON r.student_id = s.id
        ORDER BY r.detected_at DESC
        LIMIT 50
    """)
    alerts = cur.fetchall()
    cur.close()
    conn.close()
    return alerts

# ─── HOD Functions ───────────────────────────────────────────
def add_hod(full_name, email, department, password):
    conn = get_connection()
    cur = conn.cursor()
    try:
        cur.execute("""
            INSERT INTO hods (full_name, email, department, password)
            VALUES (%s, %s, %s, %s) RETURNING id
        """, (full_name, email, department, password))
        hod_id = cur.fetchone()[0]
        conn.commit()
        return hod_id
    except psycopg2.errors.UniqueViolation:
        conn.rollback()
        return None
    finally:
        cur.close()
        conn.close()

# ─── Run directly to init DB ─────────────────────────────────
if __name__ == "__main__":
    init_db()