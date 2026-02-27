-- Seed Data for Course Video Delivery System

-- 0. Insert Sample Categories
INSERT INTO categories (id, name, slug, description, icon)
VALUES (
    'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    'Philosophy',
    'philosophy',
    'Courses covering ancient Vedic philosophical systems.',
    '🕉️'
) ON CONFLICT (slug) DO NOTHING;

-- 1. Insert Sample Course
INSERT INTO courses (id, title, slug, description, course_type, unlock_mode, category_id, teacher, image_url, price, rating)
VALUES (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Introduction to Vedic Philosophy',
    'introduction-to-vedic-philosophy',
    'Explore the foundational concepts of the Vedas and their relevance in modern life.',
    'free',
    'progressive',
    'c1eebc99-9c0b-4ef8-bb6d-6bb9bd380a01',
    'Atmananda Das',
    'https://images.unsplash.com/photo-1545062990-4a95e8e4b787?auto=format&fit=crop&w=800&q=80',
    'Free',
    4.8
) ON CONFLICT (slug) DO NOTHING;

-- 2. Insert Lessons
INSERT INTO lessons (id, course_id, title, slug, description, youtube_url, order_index, is_free_preview, quiz_required)
VALUES 
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a21',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Lesson 1: What are the Vedas?',
    'what-are-the-vedas',
    'An overview of the origins and structure of Vedic knowledge.',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', -- Example link
    1,
    true,
    true
),
(
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    'Lesson 2: Core Vedic Pillars',
    'core-vedic-pillars',
    'Deep dive into the fundamental principles of Vedic thought.',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ', -- Example link
    2,
    false,
    true
) ON CONFLICT (course_id, order_index) DO NOTHING;

-- 3. Insert Quizzes
INSERT INTO quizzes (id, lesson_id, title, questions, passing_score)
VALUES 
(
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a31',
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a21',
    'Vedas Fundamentals Quiz',
    '[
        {
            "question": "What is the primary language of the Vedas?",
            "options": ["Sanskrit", "Hindi", "Pali", "Tamil"],
            "correct_index": 0,
            "explanation": "Sanskrit is the ancient language in which the Vedas were composed."
        },
        {
            "question": "How many main Vedas are there?",
            "options": ["1", "3", "4", "10"],
            "correct_index": 2,
            "explanation": "There are four main Vedas: Rigveda, Samaveda, Yajurveda, and Atharvaveda."
        }
    ]'::jsonb,
    60
),
(
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a32',
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a21',
    'Vedic Pillars Concept Check',
    '[
        {
            "question": "Where did the Vedic civilization primarily thrive?",
            "options": ["Gangetic Plains", "Indus Valley", "Southern India", "Himalayas"],
            "correct_index": 1,
            "explanation": "The early Vedic civilization was centered in the Indus Valley region."
        }
    ]'::jsonb,
    100
) ON CONFLICT (id) DO NOTHING;
