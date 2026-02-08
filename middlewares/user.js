const User = require('../models/user')
const { check, validationResult } = require('express-validator/check')

exports.userRegisterValidator = [
    check("username", "Username is required").not().isEmpty(),
    check("username", "Username must be between 4 and 25 characters")
        .isLength({ min: 4, max: 25 }),
    check("email", "Email is required").not().isEmpty(),
    check("email", "Invalid email").isEmail(),
    check("password", "Password is required").not().isEmpty(),
    check("password")
        .isLength({ min: 6 })
        .withMessage("Password must contain more than 6 characters"),
    check("password", "Password must have at least 1 uppercase letter, 1 lowercase letter and 1 number")
        .matches(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{6,}$/),
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: errors.array()[0].msg
            })
        }
        next()
    }
]

exports.userById = async (req, res, next) => {
    try {
        const user = await User.findById(req._id);

        if (!user) {
            return res.status(400).json({
                error: "User not found"
            })
        }

        req.user = user
        next()
    } catch (err) {
        return res.status(400).json({
            error: "User not found"
        })
    }
}

exports.updateGames = async (req, res) => {
    try {
        let doc = await User.findById(req._id)
        doc.gamesPlayed.push({
            wpm: req.body.wpm,
            cpm: req.body.cpm,
            accuracy: req.body.accuracy,
            timestamp: req.body.timestamp
        })
        try {
            const missed = req.body.missed || []
            const combinations = req.body.combinations || []
            for (let item of missed) {
                if (item.key === " " || item.key === "") {continue}
                let index = doc.frequentlyMissed.findIndex(el => el.key === item.key)
                if (index === -1) {
                    doc.frequentlyMissed.push({key: item.key, instances: item.instances})
                } else {
                    doc.frequentlyMissed[index].instances += item.instances
                }
            }
            for (let item of combinations) {
                if (item.key1 === '' || item.key2 === '') {continue}
                let index = doc.missedCombinations.findIndex(el => el.key1 === item.key1 && el.key2 === item.key2)
                if (index === -1) {
                    doc.missedCombinations.push({key1: item.key1, key2: item.key2, instances: item.instances, impact: {average: item.impact.average, sum: item.impact.sum}})
                } else {
                    let total = doc.missedCombinations[index].impact.sum + item.impact.sum
                    let prev = doc.missedCombinations[index].impact.average
                    doc.missedCombinations[index].instances += item.instances
                    doc.missedCombinations[index].impact.average = (prev + item.impact.average) / total
                    doc.missedCombinations[index].impact.sum = total
                }
            }
        } catch (ex) {console.log(ex)}

        await doc.save()
    } catch (err) {
        console.log(err)
        return res.status(500).json({error: "Update failed"})
    }
    return res.status(200).json({message: "Update successful"})
}

exports.updateProfilePicture = async (req, res) => {
    try {
        let doc = await User.findById(req._id)
        doc.profilePicture = req.body.profilePicture
        await doc.save()
    } catch (err) {
        console.log(err)
        return res.status(500).json({error: "Update failed"})
    }
    return res.status(200).json({message: "Update successful"})
}

exports.resetProfilePicture = async (req, res) => {
    try {
        let doc = await User.findById(req._id)
        doc.profilePicture = "default"
        await doc.save()
    } catch (err) {
        console.log(err)
        return res.status(500).json({error: "Update failed"})
    }
    return res.status(200).json({message: "Update successful"})
}

exports.resetStats = async (req, res) => {
    try {
        let doc = await User.findById(req._id)
        doc.gamesPlayed = []
        doc.badges = []
        doc.frequentlyMissed = []
        doc.missedCombinations = []
        await doc.save()
    } catch (err) {
        console.log(err)
        return res.status(500).json({error: "Reset failed"})
    }
    return res.status(200).json({message: "Reset successful"})
}

exports.updateBadges = async (req, res) => {
    try {
        let doc = await User.findById(req._id)
        doc.badges = [...doc.badges, ...req.body.badges]
        await doc.save()
    } catch (err) {
        console.log(err)
        return res.status(500).json({error: "Update failed"})
    }
    return res.status(200).json({message: "Update successful"})
}

exports.deleteAccount = async (req, res) => {
    try {
        await User.findOneAndDelete({_id: req._id})
        res.clearCookie("jwt")
    } catch (err) {
        console.log(err)
        return res.status(500).json({error: "Deletion failed"})
    }
    return res.status(200).json({message: "Deletion successful"})
}

exports.updateSettings = async (req, res) => {
    try {
        let doc = await User.findById(req._id)
        if (!doc) {
            return res.status(400).json({ error: "User not found" })
        }

        const { display, gameplay } = req.body;

        if (display) {
            if (display.displayType !== undefined) doc.settings.display.displayType = display.displayType;
            if (display.theme !== undefined) doc.settings.display.theme = display.theme;
            if (display.backgroundEffects !== undefined) doc.settings.display.backgroundEffects = display.backgroundEffects;
            if (display.showPressedKeys !== undefined) doc.settings.display.showPressedKeys = display.showPressedKeys;
        }

        if (gameplay) {
            if (gameplay.mode !== undefined) doc.settings.gameplay.mode = gameplay.mode;
            if (gameplay.acceptanceLeisure !== undefined) doc.settings.gameplay.acceptanceLeisure = gameplay.acceptanceLeisure;
            if (gameplay.wordCompletion !== undefined) doc.settings.gameplay.wordCompletion = gameplay.wordCompletion;
            if (gameplay.stopOnIncorrect !== undefined) doc.settings.gameplay.stopOnIncorrect = gameplay.stopOnIncorrect;
            if (gameplay.hideHeaderDuringGameplay !== undefined) doc.settings.gameplay.hideHeaderDuringGameplay = gameplay.hideHeaderDuringGameplay;
            if (gameplay.showCountersDuringGameplay !== undefined) doc.settings.gameplay.showCountersDuringGameplay = gameplay.showCountersDuringGameplay;
            if (gameplay.keyboardLayout !== undefined) doc.settings.gameplay.keyboardLayout = gameplay.keyboardLayout;
            if (gameplay.playSoundOnIncorrect !== undefined) doc.settings.gameplay.playSoundOnIncorrect = gameplay.playSoundOnIncorrect;
            if (gameplay.practiceMode !== undefined) doc.settings.gameplay.practiceMode = gameplay.practiceMode;
            if (gameplay.stopKey !== undefined) doc.settings.gameplay.stopKey = gameplay.stopKey;
        }

        await doc.save()
    } catch (err) {
        console.log(err)
        return res.status(500).json({ error: "Settings update failed" })
    }
    return res.status(200).json({ message: "Settings updated" })
}

exports.changeUsername = async (req, res) => {
    const { username } = req.body;

    if (!username || typeof username !== 'string') {
        return res.status(400).json({ error: "Username is required" })
    }

    const trimmed = username.trim();
    if (trimmed.length < 4 || trimmed.length > 25) {
        return res.status(400).json({ error: "Username must be between 4 and 25 characters" })
    }

    const usernameExists = await User.findOne({ username: trimmed })

    if (usernameExists) {
        return res.status(403).json({ 
            error: "Username is taken",
        })
    }

    try {
        let doc = await User.findById({_id: req._id})
        doc.username = trimmed
        await doc.save()
    } catch (err) {
        return res.status(500).json({error: "Server error"})
    }
    return res.status(200).json({message: "Change successful"})
}

exports.changeEmail = async (req, res) => {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
        return res.status(400).json({ error: "Email is required" })
    }

    const emailRegex = /^[\w+\-.]+@[a-z\d\-.]+\.[a-z]+$/i;
    if (!emailRegex.test(email.trim())) {
        return res.status(400).json({ error: "Please enter a valid email" })
    }

    const emailExists = await User.findOne({ email: email.trim().toLowerCase() })

    if (emailExists) {
        return res.status(403).json({
            error: "Email is taken"
        })
    }

    try {
        let doc = await User.findById({_id: req._id})
        doc.email = email.trim()
        await doc.save()
    } catch (err) {
        return res.status(500).json({error: "Server error"})
    }
    return res.status(200).json({message: "Change successful"})
}
