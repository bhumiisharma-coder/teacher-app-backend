




const User = require("../models/user") ;
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")

// ✅ Debug JWT_SECRET on startup
console.log("🔍 Auth Controller - JWT_SECRET exists:", !!process.env.JWT_SECRET)  ;
console.log("🔍 Auth Controller - JWT_SECRET length:", process.env.JWT_SECRET?.length) ; 

// ✅ Register function
const register = async (req, res) => {
  const { name, email, password } = req.body
  
  try {
    console.log("📝 Registration request:", { name, email })
    
    // Input validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: "Name, email, and password are required",
      })
    }
    
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Password must be at least 6 characters",
      })
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: "Email already exists",
      })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)
    
    // Create new user
    const newUser = new User({ 
      name, 
      email, 
      password: hashedPassword 
    })
    
    await newUser.save()
    console.log(`✅ User registered: ${newUser.name} (ID: ${newUser._id})`)

    // ✅ Check JWT_SECRET before generating token
    if (!process.env.JWT_SECRET) {
      console.error("❌ JWT_SECRET not found in environment variables")
      return res.status(500).json({
        success: false,
        error: "Server configuration error - JWT_SECRET missing",
      })
    }

    // ✅ Generate token immediately after registration
    const token = jwt.sign(
      { userId: newUser._id }, 
      process.env.JWT_SECRET, 
      { expiresIn: "7d" }
    )

    console.log("✅ Token generated for new user:", {
      userId: newUser._id.toString(),
      tokenLength: token.length
    })

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token, // ✅ Include token in registration response
      user: {
        id: newUser._id.toString(), // ✅ String format for React Native
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        profilePicture: newUser.profilePicture || "",
      },
    })
  } catch (error) {
    console.error("❌ Registration error:", error)
    res.status(500).json({
      success: false,
      error: "Something went wrong during registration",
    })
  }
}

// ✅ Login function
const login = async (req, res) => {
  const { email, password } = req.body
  
  try {
    console.log("🔐 Login request:", { email })
    
    // Input validation
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "Email and password are required",
      })
    }

    // Find user
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      })
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: "Invalid credentials",
      })
    }

    // ✅ Check JWT_SECRET before generating token
    if (!process.env.JWT_SECRET) {
      console.error("❌ JWT_SECRET not found in environment variables")
      return res.status(500).json({
        success: false,
        error: "Server configuration error - JWT_SECRET missing",
      })
    }

    // Generate token
    const token = jwt.sign(
      { userId: user._id }, 
      process.env.JWT_SECRET, 
      { expiresIn: "7d" }
    )

    console.log(`✅ User logged in: ${user.name} (ID: ${user._id})`)
    console.log(`🔑 Token generated:`, {
      userId: user._id.toString(),
      tokenLength: token.length
    })

    // ✅ Return user data exactly as React Native expects
    res.json({
      success: true,
      token,
      user: {
        id: user._id.toString(), // ✅ React Native के लिए string format
        _id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture || "",
      },
    })
  } catch (error) {
    console.error("❌ Login error:", error)
    res.status(500).json({
      success: false,
      error: "Login failed",
    })
  }
}

// ✅ Export functions properly
module.exports = {
  register,
  login,
}
