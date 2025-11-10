/**
 * Authentication routes for Cloudflare Workers
 */

import { getDatabase } from '../utils/db.js';
import { hashPassword, comparePassword, generateToken } from '../utils/auth.js';
import { jsonResponse, errorResponse } from '../utils/response.js';
import { ObjectId } from 'mongodb';

/**
 * Register new user
 * POST /api/auth/register
 */
export async function register(request, env) {
  try {
    const { name, email, password, role, class: userClass } = await request.json();

    // Validation
    if (!name || !email || !password || !role) {
      return errorResponse('All fields are required');
    }

    if (password.length < 6) {
      return errorResponse('Password must be at least 6 characters');
    }

    if (!['student', 'teacher'].includes(role)) {
      return errorResponse('Role must be student or teacher');
    }

    if (role === 'student' && !userClass) {
      return errorResponse('Class is required for students');
    }

    const db = await getDatabase(env);

    // Check if user exists
    const existingUser = await db.collection('users').findOne({ email });
    if (existingUser) {
      return errorResponse('Email already registered');
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create user
    const user = {
      name,
      email,
      password: hashedPassword,
      role,
      class: role === 'student' ? userClass : undefined,
      createdAt: new Date(),
    };

    const result = await db.collection('users').insertOne(user);
    const userId = result.insertedId.toString();

    // Generate token
    const token = await generateToken(userId, env.JWT_SECRET);

    return jsonResponse({
      message: 'User registered successfully',
      token,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        role: user.role,
        class: user.class,
      },
    }, 201);
  } catch (error) {
    console.error('Register error:', error);
    return errorResponse('Registration failed: ' + error.message, 500);
  }
}

/**
 * Login user
 * POST /api/auth/login
 */
export async function login(request, env) {
  try {
    const { email, password } = await request.json();

    // Validation
    if (!email || !password) {
      return errorResponse('Email and password are required');
    }

    const db = await getDatabase(env);

    // Find user
    const user = await db.collection('users').findOne({ email });

    if (!user) {
      const defaultEmail = env.DEFAULT_ADMIN_EMAIL;
      const defaultPassword = env.DEFAULT_ADMIN_PASSWORD;
      const defaultPasswordHash = env.DEFAULT_ADMIN_PASSWORD_HASH;

      if (defaultEmail && email.toLowerCase() === defaultEmail.toLowerCase()) {
        let passwordMatch = false;

        if (defaultPassword) {
          passwordMatch = password === defaultPassword;
        }

        if (!passwordMatch && defaultPasswordHash) {
          passwordMatch = await comparePassword(password, defaultPasswordHash);
        }

        if (passwordMatch) {
          const defaultUser = {
            id: 'default-admin',
            name: env.DEFAULT_ADMIN_NAME || 'Administrator',
            email: defaultEmail,
            role: env.DEFAULT_ADMIN_ROLE || 'teacher',
            class: env.DEFAULT_ADMIN_CLASS,
          };

          const token = await generateToken(defaultUser.id, env.JWT_SECRET);

          return jsonResponse({
            message: 'Login successful',
            token,
            user: defaultUser,
            meta: { isDefaultAdmin: true },
          });
        }
      }

      return errorResponse('Invalid email or password', 401);
    }

    // Check password
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return errorResponse('Invalid email or password', 401);
    }

    // Generate token
    const token = await generateToken(user._id.toString(), env.JWT_SECRET);

    return jsonResponse({
      message: 'Login successful',
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        class: user.class,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    return errorResponse('Login failed: ' + error.message, 500);
  }
}
