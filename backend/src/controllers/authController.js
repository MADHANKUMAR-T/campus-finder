import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { env, isSmtpConfigured } from '../config/env.js';
import { generateRandomToken, hashToken, signAuthToken } from '../utils/crypto.js';
import { isAllowedCollegeEmail, sendEmail } from '../utils/email.js';
import { serializeUser } from '../utils/serializer.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, collegeId = '', department = '', phone = '' } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ message: 'Full name must be at least 2 characters.' });
    }
    if (!email || !isAllowedCollegeEmail(email)) {
      return res.status(400).json({
        message: `Please use a valid college email address (allowed domains: ${env.allowedEmailDomains.join(', ')}).`,
      });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this college email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const rawVerifyToken = generateRandomToken(24);
    const verifyTokenHash = hashToken(rawVerifyToken);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      collegeId: String(collegeId).trim(),
      department: String(department).trim(),
      phone: String(phone).trim(),
      passwordHash,
      role: 'user',
      isEmailVerified: false,
      emailVerificationTokenHash: verifyTokenHash,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = `${env.clientUrl}/verify-email?token=${rawVerifyToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Verify your Campus Finder college email',
      text: `Welcome to Campus Finder! Verify your college email by opening: ${verifyUrl}`,
      html: `<p>Welcome to <strong>Campus Finder</strong>!</p><p>Verify your college email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
    });

    const token = signAuthToken(user);

    return res.status(201).json({
      message: emailResult.delivered
        ? 'Account created! Please check your college email to verify your address.'
        : 'Account created in development mode! Use the verification link below to verify your college email.',
      token,
      user: serializeUser(user),
      devMode: emailResult.devMode,
      ...(emailResult.devMode && !env.isProd ? { devVerificationUrl: `/verify-email?token=${rawVerifyToken}` } : {}),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        message: 'Your account has been suspended by an administrator.',
        reason: user.suspensionReason || 'Policy violation',
      });
    }

    const token = signAuthToken(user);
    return res.json({
      message: 'Welcome back!',
      token,
      user: serializeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req, res) {
  return res.json({ message: 'Logged out successfully.' });
}

export async function verifyEmail(req, res, next) {
  try {
    const rawToken = req.body.token || req.query.token;
    if (!rawToken) {
      return res.status(400).json({ message: 'Verification token is required.' });
    }

    const tokenHash = hashToken(rawToken);
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationTokenHash +emailVerificationExpires');

    if (!user) {
      return res.status(400).json({ message: 'Verification link is invalid or has expired.' });
    }

    user.isEmailVerified = true;
    user.emailVerificationTokenHash = null;
    user.emailVerificationExpires = null;
    await user.save();

    return res.json({
      message: 'College email verified successfully!',
      user: serializeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function resendVerification(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (user.isEmailVerified) {
      return res.json({ message: 'Your college email is already verified.' });
    }

    const rawVerifyToken = generateRandomToken(24);
    user.emailVerificationTokenHash = hashToken(rawVerifyToken);
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    const verifyUrl = `${env.clientUrl}/verify-email?token=${rawVerifyToken}`;
    const emailResult = await sendEmail({
      to: user.email,
      subject: 'Campus Finder — Verify your college email',
      text: `Verify your college email by opening: ${verifyUrl}`,
      html: `<p>Verify your college email by clicking <a href="${verifyUrl}">Verify Email</a>.</p>`,
    });

    return res.json({
      message: emailResult.delivered
        ? 'Verification email sent.'
        : 'Verification link generated in development mode.',
      devMode: emailResult.devMode,
      ...(emailResult.devMode && !env.isProd ? { devVerificationUrl: `/verify-email?token=${rawVerifyToken}` } : {}),
    });
  } catch (err) {
    return next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Please enter your college email.' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    let devResetUrl;

    if (user) {
      const rawResetToken = generateRandomToken(24);
      user.resetPasswordTokenHash = hashToken(rawResetToken);
      user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      const resetUrl = `${env.clientUrl}/reset-password?token=${rawResetToken}`;
      const emailResult = await sendEmail({
        to: user.email,
        subject: 'Campus Finder — Password Reset',
        text: `Reset your Campus Finder password (valid for 30 minutes): ${resetUrl}`,
        html: `<p>Reset your password (valid for 30 minutes): <a href="${resetUrl}">Reset Password</a></p>`,
      });

      if (emailResult.devMode && !env.isProd) {
        devResetUrl = `/reset-password?token=${rawResetToken}`;
      }
    }

    return res.json({
      message:
        'If an account exists with that college email, password reset instructions have been issued.',
      smtpConfigured: isSmtpConfigured,
      ...(devResetUrl ? { devResetUrl } : {}),
    });
  } catch (err) {
    return next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    if (!token || !password || password.length < 8) {
      return res
        .status(400)
        .json({ message: 'A valid token and password (at least 8 characters) are required.' });
    }

    const tokenHash = hashToken(token);
    const user = await User.findOne({
      resetPasswordTokenHash: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordTokenHash +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'Password reset link is invalid or has expired.' });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordTokenHash = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res) {
  return res.json({ user: serializeUser(req.user) });
}

export async function updateProfile(req, res, next) {
  try {
    const { name, collegeId, department, phone } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters.' });
      }
      user.name = String(name).trim();
    }
    if (collegeId !== undefined) user.collegeId = String(collegeId).trim();
    if (department !== undefined) user.department = String(department).trim();
    if (phone !== undefined) user.phone = String(phone).trim();

    await user.save();
    return res.json({ message: 'Profile updated successfully.', user: serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}
