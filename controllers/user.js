const User = require('../models/user')
const jwt = require("jsonwebtoken")
require("dotenv").config()

exports.register = async (req, res) => {
    const usernameExists = await User.findOne({
        username: req.body.username
    })
    const emailExists = await User.findOne({
        email: req.body.email
    })

    if (usernameExists) {
        return res.status(403).json({ 
            error: "Username is taken",
            causedBy: ["username"]
        })
    }

    if (emailExists) {
        return res.status(403).json({
            error: "Email is taken",
            causedBy: ["email"]
        })
    }

    try {
        const pusher = req.body
        pusher.gamesPlayed = []

        const user = new User(pusher)
        await user.save()

        res.status(201).json({
            message: "Sign up successful! Login to proceed"
        })
    } catch (err) {
        return res.status(500).json({
            error: "Registration failed. Please try again."
        })
    }
}

exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                error: "Invalid Credentials",
                causedBy: ["email", "password"]
            })
        }

        if (!user.authenticate(password)) {
            return res.status(401).json({
                error: "Invalid email or password",
                causedBy: ["email", "password"]
            })
        }

        const token = jwt.sign({ _id: user._id }, process.env.JWT_SECRET, {
            expiresIn: "24h"
        })

        res.cookie("jwt", token, {
            expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax'
        });

        const { username } = user;
        return res.json({
            message: 'Login successful',
            username,
        })
    } catch (err) {
        return res.status(500).json({ error: "Server error" })
    }
}

exports.confirmPassword = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(200).json({
                confirmed: false
            })
        }

        if (!user.authenticate(password)) {
            return res.status(200).json({
                confirmed: false
            })
        }

        return res.json({
            confirmed: true
        })
    } catch (err) {
        return res.status(200).json({
            confirmed: false
        })
    }
}

exports.logout = (req, res) => {
    res.clearCookie("jwt")

    return res.json({
        message: "Logout successful"
    })
}

exports.getLoggedInUser = (req, res) => {
    const { username, gamesPlayed, profilePicture, badges, email, frequentlyMissed, missedCombinations, settings } = req.user;
    return res.status(200).json({
        message: "User is still logged in",
        username,
        gamesPlayed,
        profilePicture: req.user.profilePicture,
        badges,
        email,
        frequentlyMissed,
        missedCombinations,
        settings
    })
}
