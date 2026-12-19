const crypto = require('crypto')
const { promisify } = require('util')
const users = require('../Model/userModel')
const students = require('../Model/studentModel')

const scrypt = promisify(crypto.scrypt)
const tokenSecret = process.env.JWT_SECRET || crypto.randomBytes(32)

// Save passwords as a salt and hash so the original password is never stored.
async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex')
    const hash = await scrypt(password, salt, 64)
    return `${salt}:${hash.toString('hex')}`
}

async function checkPassword(password, savedPassword) {
    const [salt, savedHash] = savedPassword.split(':')
    const hash = await scrypt(password, salt, 64)
    const savedHashBuffer = Buffer.from(savedHash, 'hex')
    return savedHashBuffer.length === hash.length && crypto.timingSafeEqual(savedHashBuffer, hash)
}

// Create a signed token that expires after seven days.
function createToken(user) {
    const payload = Buffer.from(JSON.stringify({
        id: user._id.toString(),
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000
    })).toString('base64url')
    const signature = crypto.createHmac('sha256', tokenSecret).update(payload).digest('base64url')
    return `${payload}.${signature}`
}

async function connectExistingStudents(user) {
    await students.updateMany(
        { email: user.email, ownerId: { $exists: false } },
        { ownerId: user._id }
    )
}

exports.registerController = async (req, res) => {
    try {
        const { username, email, password } = req.body
        if (!username?.trim() || !email?.trim() || !password) {
            return res.status(400).json({ success: false, message: 'Name, email and password are required' })
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, message: 'Password must be at least 8 characters' })
        }

        const cleanEmail = email.trim().toLowerCase()
        const existingUser = await users.findOne({ email: cleanEmail })
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists' })
        }

        const user = await users.create({
            username: username.trim(),
            email: cleanEmail,
            passwordHash: await hashPassword(password)
        })
        await connectExistingStudents(user)
        const data = {
            token: createToken(user),
            user: { id: user._id, username: user.username, email: user.email }
        }
        return res.status(201).json({ success: true, message: 'Account created', data })
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists' })
        }
        return res.status(500).json({ success: false, message: 'Unable to create account' })
    }
}

exports.loginController = async (req, res) => {
    try {
        const { email, password } = req.body
        if (!email?.trim() || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' })
        }

        const user = await users.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
        if (!user || !(await checkPassword(password, user.passwordHash))) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' })
        }

        await connectExistingStudents(user)
        const data = {
            token: createToken(user),
            user: { id: user._id, username: user.username, email: user.email }
        }
        return res.status(200).json({ success: true, message: 'Login successful', data })
    } catch (error) {
        return res.status(500).json({ success: false, message: 'Unable to log in' })
    }
}

exports.verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '')
    if (!token) {
        return res.status(401).json({ success: false, message: 'Please log in to continue' })
    }

    try {
        const [payload, signature] = token.split('.')
        const expectedSignature = crypto.createHmac('sha256', tokenSecret).update(payload).digest()
        const suppliedSignature = Buffer.from(signature, 'base64url')

        if (suppliedSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(suppliedSignature, expectedSignature)) {
            return res.status(401).json({ success: false, message: 'Invalid or expired session' })
        }

        const tokenData = JSON.parse(Buffer.from(payload, 'base64url').toString())
        if (!tokenData.id || tokenData.exp < Date.now()) {
            return res.status(401).json({ success: false, message: 'Invalid or expired session' })
        }

        req.userId = tokenData.id
        return next()
    } catch (error) {
        return res.status(401).json({ success: false, message: 'Invalid or expired session' })
    }
}
