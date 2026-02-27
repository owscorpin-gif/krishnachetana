export const courses = [
    {
        id: 1,
        title: "Introduction to Vedic Philosophy",
        slug: "intro-to-vedic-philosophy",
        teacher: "Swami Vidyananda",
        level: "Beginner",
        duration: "6 Weeks",
        price: "$49",
        image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=800&q=80",
        category: "Self-paced",
        rating: 4.8,
        students: 1250,
        unlock_mode: "progressive", // Options: open, progressive
        lessons: [
            {
                id: "l1",
                title: "Introduction to the Vedas",
                slug: "intro-vedas",
                video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", // Replace with real IDs
                youtube_id: "dQw4w9WgXcQ",
                duration: "10:30",
                is_free: true,
                quiz_required: true,
                quiz: {
                    questions: [
                        {
                            question: "What is the primary language of the Vedas?",
                            options: ["Sanskrit", "Hindi", "Pali", "Tamil"],
                            correctIndex: 0,
                            explanation: "Sanskrit is the ancient language in which the Vedas were composed."
                        },
                        {
                            question: "How many main Vedas are there?",
                            options: ["1", "3", "4", "10"],
                            correctIndex: 2,
                            explanation: "There are four main Vedas: Rigveda, Samaveda, Yajurveda, and Atharvaveda."
                        }
                    ],
                    passingScore: 60
                }
            },
            {
                id: "l2",
                title: "History and Origins",
                slug: "history-origins",
                video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                youtube_id: "dQw4w9WgXcQ",
                duration: "15:45",
                is_free: false,
                quiz_required: true,
                quiz: {
                    questions: [
                        {
                            question: "Where did the Vedic civilization primarily thrive?",
                            options: ["Gangetic Plains", "Indus Valley", "Southern India", "Himalayas"],
                            correctIndex: 1,
                            explanation: "The early Vedic civilization was centered in the Indus Valley region."
                        }
                    ],
                    passingScore: 100
                }
            },
            {
                id: "l3",
                title: "Core Philosophical Pillars",
                slug: "core-pillars",
                video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                youtube_id: "dQw4w9WgXcQ",
                duration: "12:15",
                is_free: false,
                quiz_required: false,
            }
        ]
    },
    {
        id: 2,
        title: "The Art of Conscious Meditation",
        slug: "art-of-conscious-meditation",
        teacher: "Acharya Devi",
        level: "Beginner",
        duration: "4 Weeks",
        price: "$29",
        image: "https://images.unsplash.com/photo-1528715471579-d1bcf0ba5e83?auto=format&fit=crop&w=800&q=80",
        category: "Live",
        rating: 4.9,
        students: 840,
    },
    {
        id: 3,
        title: "Bhagavad Gita: Complete Study",
        slug: "bhagavad-gita-complete-study",
        teacher: "Guru Paramatma",
        level: "Intermediate",
        duration: "12 Weeks",
        price: "$99",
        image: "https://images.unsplash.com/photo-1545062990-4a95e8e4b787?auto=format&fit=crop&w=800&q=80",
        category: "Certification",
        rating: 5.0,
        students: 2100,
    },
    {
        id: 4,
        title: "Ayurveda for Daily Wellness",
        slug: "ayurveda-for-daily-wellness",
        teacher: "Dr. Ananya Sharma",
        level: "Beginner",
        duration: "5 Weeks",
        price: "$39",
        image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80",
        category: "Self-paced",
        rating: 4.7,
        students: 620,
    },
    {
        id: 5,
        title: "Advanced Sanskrit Grammar",
        slug: "advanced-sanskrit-grammar",
        teacher: "Pandit Ravi Kumar",
        level: "Advanced",
        duration: "8 Weeks",
        price: "$79",
        image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80",
        category: "Certification",
        rating: 4.6,
        students: 310,
    },
    {
        id: 6,
        title: "Teaching Vedic Yoga",
        slug: "teaching-vedic-yoga",
        teacher: "Yogini Meera",
        level: "Advanced",
        duration: "10 Weeks",
        price: "$149",
        image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80",
        category: "Teacher Training",
        rating: 4.9,
        students: 150,
    }
];
