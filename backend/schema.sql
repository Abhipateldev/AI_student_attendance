-- ============================================================
--   AI Attendance System — PostgreSQL Schema (Fresh)
--   8 SEM PROJECT
-- ============================================================

-- 1. Students
CREATE TABLE IF NOT EXISTS students (
    id               SERIAL PRIMARY KEY,
    full_name        VARCHAR(100) NOT NULL,
    enrollment_no    VARCHAR(50)  UNIQUE NOT NULL,
    semester         INTEGER      NOT NULL,
    birth_date       DATE         NOT NULL,
    gender           VARCHAR(10)  NOT NULL,
    mobile_no        VARCHAR(15)  NOT NULL,
    face_folder      VARCHAR(100),
    registered_at    TIMESTAMP DEFAULT NOW()
);

-- 2. Teachers
CREATE TABLE IF NOT EXISTS teachers (
    id           SERIAL PRIMARY KEY,
    full_name    VARCHAR(100) NOT NULL,
    email        VARCHAR(100) UNIQUE NOT NULL,
    mobile_no    VARCHAR(15),
    subject      VARCHAR(100),
    password     VARCHAR(255) NOT NULL,
    created_at   TIMESTAMP DEFAULT NOW()
);

-- 3. HOD
CREATE TABLE IF NOT EXISTS hods (
    id           SERIAL PRIMARY KEY,
    full_name    VARCHAR(100) NOT NULL,
    email        VARCHAR(100) UNIQUE NOT NULL,
    department   VARCHAR(100),
    password     VARCHAR(255) NOT NULL,
    created_at   TIMESTAMP DEFAULT NOW()
);

-- 4. Admin
CREATE TABLE IF NOT EXISTS admins (
    id           SERIAL PRIMARY KEY,
    full_name    VARCHAR(100) NOT NULL,
    email        VARCHAR(100) UNIQUE NOT NULL,
    password     VARCHAR(255) NOT NULL,
    created_at   TIMESTAMP DEFAULT NOW()
);

-- 5. Classes
CREATE TABLE IF NOT EXISTS classes (
    id           SERIAL PRIMARY KEY,
    subject      VARCHAR(100) NOT NULL,
    semester     INTEGER      NOT NULL,
    teacher_id   INTEGER REFERENCES teachers(id),
    created_at   TIMESTAMP DEFAULT NOW()
);

-- 6. Attendance
CREATE TABLE IF NOT EXISTS attendance (
    id            SERIAL PRIMARY KEY,
    student_id    INTEGER REFERENCES students(id),
    class_id      INTEGER REFERENCES classes(id),
    date          DATE        NOT NULL,
    time_in       TIME        NOT NULL,
    status        VARCHAR(10) DEFAULT 'Present',
    marked_at     TIMESTAMP DEFAULT NOW()
);

-- 7. Roaming Alerts
CREATE TABLE IF NOT EXISTS roaming_alerts (
    id            SERIAL PRIMARY KEY,
    student_id    INTEGER REFERENCES students(id),
    location      VARCHAR(100),
    detected_at   TIMESTAMP DEFAULT NOW(),
    alert_sent    BOOLEAN DEFAULT FALSE
);

-- 8. Low Attendance Alerts
CREATE TABLE IF NOT EXISTS low_attendance_alerts (
    id            SERIAL PRIMARY KEY,
    student_id    INTEGER REFERENCES students(id),
    percentage    FLOAT,
    alerted_at    TIMESTAMP DEFAULT NOW()
);

-- ── Useful Views ─────────────────────────────────────────────

-- Attendance percentage per student
CREATE OR REPLACE VIEW attendance_percentage AS
SELECT
    s.id,
    s.full_name,
    s.enrollment_no,
    s.semester,
    COUNT(a.id) AS total_present,
    ROUND(COUNT(a.id) * 100.0 / NULLIF(
        (SELECT COUNT(DISTINCT date) FROM attendance), 0
    ), 2) AS percentage
FROM students s
LEFT JOIN attendance a ON s.id = a.student_id AND a.status = 'Present'
GROUP BY s.id, s.full_name, s.enrollment_no, s.semester;

-- Today's attendance
CREATE OR REPLACE VIEW todays_attendance AS
SELECT
    s.full_name,
    s.enrollment_no,
    s.semester,
    a.time_in,
    a.status
FROM attendance a
JOIN students s ON a.student_id = s.id
WHERE a.date = CURRENT_DATE
ORDER BY a.time_in;

-- Low attendance students (below 75%)
CREATE OR REPLACE VIEW low_attendance_students AS
SELECT
    s.full_name,
    s.enrollment_no,
    s.semester,
    s.mobile_no,
    ap.total_present,
    ap.percentage
FROM attendance_percentage ap
JOIN students s ON s.id = ap.id
WHERE ap.percentage < 75
ORDER BY ap.percentage ASC;

-- ── Default Admin Account ────────────────────────────────────
INSERT INTO admins (full_name, email, password)
VALUES ('Admin', 'admin@college.com', 'admin123')
ON CONFLICT (email) DO NOTHING;