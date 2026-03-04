import { SignJWT, jwtVerify } from 'jose'

const SECRET = new TextEncoder().encode(
    process.env.LESSON_TOKEN_SECRET || 'default-secret-change-me'
)

/**
 * Generates a short-lived signed token for a specific lesson and user.
 * @param {string} userId - The Supabase Auth User ID
 * @param {string} lessonId - The Lesson UUID
 * @returns {Promise<string>} Signed JWT
 */
export async function generateLessonToken(userId, lessonId) {
    return await new SignJWT({ lessonId })
        .setProtectedHeader({ alg: 'HS256' })
        .setIssuedAt()
        .setSubject(userId)
        .setExpirationTime('15m') // 15 minutes expiry
        .sign(SECRET)
}

/**
 * Verifies a lesson token against a specific user and lesson.
 * @param {string} token - The JWT token to verify
 * @param {string} userId - The expected User ID
 * @param {string} lessonId - The expected Lesson ID
 * @returns {Promise<boolean>} True if valid, false otherwise
 */
export async function verifyLessonToken(token, userId, lessonId) {
    if (!token) return false
    try {
        const { payload } = await jwtVerify(token, SECRET)

        // Ensure the token is for this specific user and lesson
        return payload.sub === userId && payload.lessonId === lessonId
    } catch (err) {
        console.error('Token verification failed:', err.message)
        return false
    }
}
