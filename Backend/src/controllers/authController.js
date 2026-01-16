import bcrypt from "bcryptjs";
import speakeasy from "speakeasy";
import qrcode from "qrcode";
import jwt from "jsonwebtoken";
import User from "../models/user.js";

export const register = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ message: "Username and password required" });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      username,
      password: hashedPassword,
      isMfaActive: false,
    });

    console.log("User registered:", newUser);
    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};

export const login = async (req, res) => {
  console.log("User logged in:", req.user);
  res.status(200).json({
    message: "User logged in successfully ",
    user: req.user.username,
    isMfaActive: req.user.isMfaActive,
  });
};

export const authStatus = async (req, res) => {
  if (req.user) {
    res.status(200).json({
      message: "User logged in successfully ",
      user: req.user.username,
      isMfaActive: req.user.isMfaActive,
    });
  } else {
    res.status(401).json({ message: "User not authenticated" });
  }
};

export const logout = async (req, res) => {
  if (!req.user)
    return res.status(401).json({ message: "User not authenticated" });

  req.logout((err) => {
    if (err) return res.status(400).json({ message: "User not authenticated" });
    res.status(200).json({ message: "User logged out successfully" });
  });
};
export const setup2FA = async (req, res) => {
  try {
    console.log("the req.user is : ", req.user);
    const user = req.user;
    var secret = speakeasy.generateSecret();
    console.log("the secret is : ", secret);
    user.twoFactorSecret = secret.base32;
    user.isMfaActive = true;
    await user.save();
    const url = speakeasy.otpauthURL({
      secret: secret.base32,
      label: `${user.username}`,
      issuer: "MFA",
      encoding: "base32",
    });
    const qrImageUrl = await qrcode.toDataURL(url);

    res.status(200).json({ qrcode: qrImageUrl });
  } catch (error) {
    res.status(500).json({ message: "Server Error Setting up 2FA" });
  }
};

export const verify2FA = async (req, res) => {
  try {
    const { token } = req.body;
    const user = req.user;
    const secret = user.twoFactorSecret;
    const verified = speakeasy.totp.verify({
      secret: secret,
      encoding: "base32",
      token: token,
      window: 2,
    });
    if (verified) {
      const jwtToken = jwt.sign(
        { username: user.username },
        process.env.JWT_SECRET,
        {
          expiresIn: "1h",
        }
      );
      res
        .status(200)
        .json({ message: "2FA verified successfully", token: jwtToken });
    } else {
      res.status(400).json({ message: "Invalid 2FA token" });
    }
  } catch (error) {
    res.status(500).json({ message: "Server Error Verifying 2FA" });
  }
};

export const reset2FA = async (req, res) => {
  try {
    const user = req.user;
    user.twoFactorSecret = null;
    user.isMfaActive = false;
    await user.save();
    res.status(200).json({ message: "2FA reset successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error Reseting 2FA" });
  }
};
